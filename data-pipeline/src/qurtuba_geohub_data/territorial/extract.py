"""Extracción territorial por paquete: lectura, recorte, validación e informe."""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import tempfile
import time
import warnings
import zipfile
from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from importlib import metadata
from pathlib import Path
from typing import Any

import numpy as np
import pyogrio
import shapely

from .clip import (
    FID_COLUMN,
    RECORTADA_COLUMN,
    ClipError,
    ClipParams,
    clip_to_territory,
    coverage_ratio,
    geometry_dimension,
)
from .crosscheck import crosscheck, detect_fields
from .manifest import sha256_file
from .territory import Territory, TerritoryError, crs_matches, select_territory

REPORT_SCHEMA_VERSION = "1.0"
REPLACEMENT_CHARACTER = "\ufffd"
MEASURE_FIELD = re.compile(
    r"^(area|areas|cod_area|superf\w*|superficie\w*|perimetro|longitud|length|"
    r"long_(m|km)|shape_(area|leng\w*)|st_(area|length)\w*)$",
    re.IGNORECASE,
)
DIM_BY_NAME = {"Point": 0, "LineString": 1, "Polygon": 2}


class ExtractionError(RuntimeError):
    """La extracción no puede continuar."""


@dataclass(frozen=True)
class ExtractConfig:
    manifest: Path
    zips_dir: Path
    out_dir: Path
    work_dir: Path
    params: ClipParams = field(default_factory=ClipParams)


@dataclass
class LayerOutcome:
    report: dict[str, Any]
    features: Any | None
    blocking: list[str]


def pipeline_version() -> str:
    try:
        return metadata.version("qurtuba-geohub-data")
    except metadata.PackageNotFoundError:  # pragma: no cover
        return "0.0.0"


def _declared_dimension(geometry_type: str) -> int | None:
    base = geometry_type.replace("Multi", "").strip()
    base = base.removesuffix("Z").removesuffix("M").strip()
    return DIM_BY_NAME.get(base)


def measure_fields(columns: list[str], geometry_type: str) -> list[str]:
    """Campos de medida heredados (no se recalculan); vacío para puntos."""
    if _declared_dimension(geometry_type) in (None, 0):
        return []
    return [c for c in columns if MEASURE_FIELD.match(c)]


def content_hash(features: Any, layer: str) -> str:
    """SHA-256 del contenido de la capa (esquema, atributos y geometría WKB)."""
    digest = hashlib.sha256()
    digest.update(layer.encode("utf-8"))
    attrs = features.drop(columns=[features.geometry.name])
    schema = [[str(c), str(attrs[c].dtype)] for c in attrs.columns]
    digest.update(json.dumps(schema).encode("utf-8"))
    digest.update(attrs.to_csv(index=True, lineterminator="\n").encode("utf-8"))
    for geom in features.geometry.values:
        digest.update(shapely.to_wkb(geom))
    return digest.hexdigest()


def count_replacement_chars(features: Any) -> int:
    total = 0
    for column in features.columns:
        if column == features.geometry.name:
            continue
        series = features[column]
        if series.dtype == object or str(series.dtype) in ("string", "str"):
            total += int(
                series.dropna().astype(str).str.contains(REPLACEMENT_CHARACTER).sum()
            )
    return total


def _summarize_warnings(caught: list[warnings.WarningMessage]) -> list[dict[str, Any]]:
    counts = Counter(str(w.message) for w in caught)
    return [{"mensaje": m, "veces": n} for m, n in sorted(counts.items())]


def _validate_output(
    name: str,
    features: Any,
    territory: Territory,
    geometry_type: str,
    blocking: list[str],
) -> int:
    """Validaciones de la geometría de salida. Devuelve inválidas en salida."""
    geoms = np.array(list(features.geometry.values), dtype=object)
    declared = _declared_dimension(geometry_type)
    dims = {geometry_dimension(g) for g in geoms}
    if declared is not None and dims != {declared}:
        blocking.append(
            f"{name}: tipo de geometría de salida incoherente con el origen "
            f"({geometry_type})."
        )
    if not all(int(t) in (4, 5, 6) for t in shapely.get_type_id(geoms)):
        blocking.append(f"{name}: la salida no está normalizada a Multi*.")
    if not bool(shapely.intersects(geoms, territory.geometry).all()):
        blocking.append(f"{name}: hay entidades de salida fuera del término.")
    minx, miny, maxx, maxy = territory.geometry.bounds
    bounds = shapely.bounds(geoms)
    eps = 1e-6
    if (
        bounds[:, 0].min() < minx - eps
        or bounds[:, 1].min() < miny - eps
        or bounds[:, 2].max() > maxx + eps
        or bounds[:, 3].max() > maxy + eps
    ):
        blocking.append(f"{name}: hay entidades fuera de la envolvente del término.")
    invalid = int((~shapely.is_valid(geoms)).sum())
    if invalid:
        blocking.append(f"{name}: {invalid} geometrías inválidas en la salida.")
    return invalid


def process_layer(
    gpkg: Path,
    layer: dict[str, Any],
    territory: Territory,
    params: ClipParams,
    license_info: dict[str, Any],
) -> LayerOutcome:
    """Procesa una capa de un GeoPackage ya extraído."""
    name = layer["id"]
    blocking: list[str] = []
    info = pyogrio.read_info(gpkg, layer=name)
    columns = [str(f) for f in info["fields"]]
    geometry_type = str(info["geometry_type"])
    report: dict[str, Any] = {
        "id": name,
        "paquete": layer["package"],
        "n_total": int(info["features"]),
        "crs": str(info["crs"]) if info["crs"] else None,
        "tipo_geometria": geometry_type,
        "licencia": {
            "estado": license_info.get("status"),
            "atribucion": license_info.get("attribution"),
        },
    }
    if not crs_matches(info["crs"]):
        blocking.append(f"{name}: CRS {info['crs']} distinto de EPSG:25830.")
        report["resultado"] = "error"
        return LayerOutcome(report, None, blocking)

    id_column = "id_dera" if "id_dera" in columns else None
    code_fields, name_fields = detect_fields(columns, name)
    attribute_fields = code_fields + name_fields
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        gdf = pyogrio.read_dataframe(
            gpkg, layer=name, mask=territory.geometry, fid_as_index=True
        )
        attributes = None
        if attribute_fields:
            wanted = list(
                dict.fromkeys(attribute_fields + ([id_column] if id_column else []))
            )
            attributes = pyogrio.read_dataframe(
                gpkg,
                layer=name,
                columns=wanted,
                read_geometry=False,
                fid_as_index=True,
            )
    report["avisos_lectura"] = _summarize_warnings(caught)

    for reserved in (RECORTADA_COLUMN, FID_COLUMN):
        if reserved in gdf.columns:
            blocking.append(f"{name}: la capa ya contiene la columna '{reserved}'.")
    if blocking:
        report["resultado"] = "error"
        return LayerOutcome(report, None, blocking)

    result = clip_to_territory(gdf, territory.geometry, params, id_column)
    features = result.features
    report.update(result.stats.to_dict())
    n_out = len(features)
    report["n_invalidas_salida"] = (
        _validate_output(name, features, territory, geometry_type, blocking)
        if n_out
        else 0
    )

    fffd = count_replacement_chars(features) if n_out else 0
    report["n_u_fffd"] = fffd
    if fffd:
        blocking.append(f"{name}: {fffd} valores con el carácter U+FFFD.")
    duplicates = 0
    if id_column and n_out:
        duplicates = int(features[id_column].dropna().duplicated().sum())
    report["n_duplicados_id"] = duplicates
    if duplicates:
        blocking.append(f"{name}: {duplicates} identificadores {id_column} duplicados.")

    ratio = coverage_ratio(features, territory.geometry) if n_out else None
    report["cobertura_termino"] = None if ratio is None else round(ratio, 6)
    report["cubre_todo_el_termino"] = bool(
        ratio is not None and ratio >= params.coverage_threshold
    )
    report["campos_medida_heredados"] = measure_fields(columns, geometry_type)
    report["comprobacion_cruzada"] = (
        crosscheck(
            attributes,
            name,
            result.intersecting_fids,
            result.dropped_sliver_fids,
            id_column,
        )
        if attributes is not None
        else {"estado": "sin_campos", "campos_codigo": [], "campos_nombre": []}
    )
    if n_out:
        report["contenido_sha256"] = content_hash(features, name)
        report["resultado"] = "con_entidades"
    else:
        report["resultado"] = "sin_entidades"
    if not license_info.get("status") or not license_info.get("attribution"):
        blocking.append(f"{name}: falta estado de licencia o atribución.")
    return LayerOutcome(report, features if n_out else None, blocking)


def _extract_gpkg(zip_path: Path, inner: str, target_dir: Path) -> Path:
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / Path(inner).name
    with zipfile.ZipFile(zip_path) as archive, archive.open(inner) as src:
        with target.open("wb") as dst:
            shutil.copyfileobj(src, dst, 1024 * 1024)
    return target


def _canonical(value: Any) -> bytes:
    return json.dumps(value, sort_keys=True, ensure_ascii=False).encode("utf-8")


def report_content_hash(report: dict[str, Any]) -> str:
    """Hash del informe sin los campos volátiles (fecha, hashes de fichero)."""
    clone = json.loads(json.dumps(report))
    clone.pop("ejecucion", None)
    clone.pop("sha256_contenido_informe", None)
    for out in clone.get("salidas", []):
        out.pop("sha256_fichero", None)
    return hashlib.sha256(_canonical(clone)).hexdigest()


def _atomic_write_text(path: Path, text: str) -> None:
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(text)
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


def _load_territory(
    gpkg: Path, spec: dict[str, Any], params: ClipParams, work_dir: Path
) -> Territory:
    gdf = pyogrio.read_dataframe(gpkg, layer=spec["layer"], fid_as_index=True)
    territory = select_territory(gdf, spec["field"], spec["ine_code"], params)
    target = work_dir / "territorio"
    target.mkdir(parents=True, exist_ok=True)
    selected = gdf[gdf[spec["field"]].astype(str).str.strip() == spec["ine_code"]]
    selected.to_file(target / "cordoba.gpkg", layer="cordoba", driver="GPKG")
    return territory


def run_extraction(
    config: ExtractConfig,
    progress: Callable[[str], None] | None = None,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Ejecuta la extracción y devuelve el informe (``estado``: correcta/fallida).

    Un fallo no sustituye la última salida válida: los GeoPackage se escriben
    en un directorio temporal y solo se reemplazan los finales si toda la
    validación pasa.
    """
    say = progress or (lambda _m: None)
    started = time.monotonic()
    manifest = json.loads(config.manifest.read_text(encoding="utf-8"))
    params = config.params
    out_dir = config.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp_dir = Path(tempfile.mkdtemp(prefix=".extract-", dir=out_dir))
    errors: list[str] = []
    layer_reports: list[dict[str, Any]] = []
    outputs: list[dict[str, Any]] = []
    package_reports: list[dict[str, Any]] = []
    territory_report: dict[str, Any] = {}
    pending: list[tuple[Path, str]] = []
    try:
        spec = manifest["territory"]
        attribution = manifest["license"]["attribution"]
        packages = sorted(
            manifest["source"]["packages"],
            key=lambda p: (p["id"] != spec["package"], p["id"]),
        )
        layers_by_package: dict[str, list[dict[str, Any]]] = {}
        for layer in manifest["layers"]:
            if layer.get("inclusion") == "included":
                layers_by_package.setdefault(layer["package"], []).append(layer)

        territory: Territory | None = None
        for package in packages:
            zip_path = config.zips_dir / package["zip"]
            if not zip_path.is_file():
                errors.append(f"No existe el ZIP {package['zip']}.")
                continue
            say(f"[{package['id']}] SHA-256 de {package['zip']}")
            digest = sha256_file(zip_path)
            package_reports.append(
                {
                    "id": package["id"],
                    "zip": package["zip"],
                    "bytes": zip_path.stat().st_size,
                    "sha256": digest,
                }
            )
            if digest != package["sha256"]:
                errors.append(
                    f"El SHA-256 de {package['zip']} no coincide con el manifiesto."
                )
                continue
            work = config.work_dir / "paquetes" / package["id"]
            say(f"[{package['id']}] extrayendo {package['gpkg']}")
            gpkg = _extract_gpkg(zip_path, package["gpkg"], work)
            try:
                if package["id"] == spec["package"]:
                    territory = _load_territory(gpkg, spec, params, config.work_dir)
                    territory_report = {
                        "nombre": spec["name"],
                        "codigo_ine": spec["ine_code"],
                        "capa": spec["layer"],
                        "campo": spec["field"],
                        "paquete": package["id"],
                        "area_km2": territory.area_km2,
                        "crs": territory.crs,
                        "n_entidades": territory.feature_count,
                        "sha256_geometria": territory.sha256,
                        "sha256_zip": digest,
                        "nota": spec.get("note"),
                    }
                if territory is None:
                    raise ExtractionError("El territorio no se ha cargado.")
                target = tmp_dir / package["gpkg"]
                written = 0
                for layer in sorted(
                    layers_by_package.get(package["id"], []), key=lambda e: e["id"]
                ):
                    say(f"[{package['id']}] {layer['id']}")
                    lic = {**layer["license"], "attribution": attribution}
                    try:
                        outcome = process_layer(gpkg, layer, territory, params, lic)
                    except ClipError as exc:
                        errors.append(f"{layer['id']}: {exc}")
                        layer_reports.append(
                            {
                                "id": layer["id"],
                                "paquete": package["id"],
                                "resultado": "error",
                                "error": str(exc),
                            }
                        )
                        continue
                    errors.extend(outcome.blocking)
                    layer_reports.append(outcome.report)
                    if outcome.features is not None:
                        outcome.features.to_file(
                            target,
                            layer=layer["id"],
                            driver="GPKG",
                            engine="pyogrio",
                            mode="w" if written == 0 else "a",
                        )
                        written += 1
                if written:
                    pending.append((target, package["gpkg"]))
                    outputs.append(
                        {
                            "paquete": package["id"],
                            "fichero": package["gpkg"],
                            "n_capas": written,
                            "sha256_fichero": sha256_file(target),
                        }
                    )
            finally:
                shutil.rmtree(work, ignore_errors=True)
        if territory is None and not errors:
            errors.append("No se ha podido cargar el territorio.")
    except TerritoryError as exc:
        errors.append(f"Territorio: {exc}")
    except Exception as exc:  # fallo inesperado: no se sustituye nada
        errors.append(f"Fallo inesperado: {type(exc).__name__}: {exc}")

    layer_reports.sort(key=lambda r: r["id"])
    outputs.sort(key=lambda o: o["fichero"])
    for out in outputs:
        parts = [
            (r["id"], r["contenido_sha256"])
            for r in layer_reports
            if r.get("paquete") == out["paquete"] and r.get("contenido_sha256")
        ]
        out["contenido_sha256"] = hashlib.sha256(_canonical(parts)).hexdigest()
    ok = not errors
    now = now or datetime.now(UTC)
    report: dict[str, Any] = {
        "schema_version": REPORT_SCHEMA_VERSION,
        "ejecucion": {
            "fecha": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "duracion_s": round(time.monotonic() - started, 1),
        },
        "estado": "correcta" if ok else "fallida",
        "pipeline_version": pipeline_version(),
        "parametros": params.to_dict(),
        "fuente": {
            "id": manifest["source"]["id"],
            "manifiesto": config.manifest.name,
            "manifiesto_sha256": sha256_file(config.manifest),
            "actualizacion_fuente": manifest["source"].get("source_updated"),
            "paquetes": sorted(package_reports, key=lambda p: p["id"]),
        },
        "licencia": {
            "spdx": manifest["license"]["spdx"],
            "atribucion": attribution,
            "evidencia": manifest["license"]["evidence_url"],
            "comprobada": manifest["license"]["checked_at"],
        },
        "territorio": territory_report,
        "resumen": _summary(layer_reports, manifest),
        "capas": layer_reports,
        "salidas": outputs,
        "errores_bloqueantes": errors,
    }
    report["sha256_contenido_informe"] = report_content_hash(report)

    try:
        if ok:
            for target, final_name in pending:
                os.replace(target, out_dir / final_name)
            produced = {o["fichero"] for o in outputs}
            for package in manifest["source"]["packages"]:
                if package["gpkg"] not in produced:
                    (out_dir / package["gpkg"]).unlink(missing_ok=True)
            _atomic_write_text(
                out_dir / "informe.json",
                json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            )
            _atomic_write_text(out_dir / "informe.md", render_markdown(report))
        else:
            _atomic_write_text(
                out_dir / "informe-fallido.json",
                json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            )
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
    return report


def _summary(
    layer_reports: list[dict[str, Any]], manifest: dict[str, Any]
) -> dict[str, Any]:
    done = [r for r in layer_reports if r.get("resultado") != "error"]

    def total(key: str) -> int:
        return sum(int(r.get(key, 0)) for r in done)

    checked = [r for r in done if r["comprobacion_cruzada"]["estado"] != "sin_campos"]
    return {
        "capas_manifiesto": len(manifest["layers"]),
        "capas_procesadas": len(done),
        "capas_con_entidades": sum(r["resultado"] == "con_entidades" for r in done),
        "capas_sin_entidades": sum(r["resultado"] == "sin_entidades" for r in done),
        "capas_con_error": len(layer_reports) - len(done),
        "n_candidatos": total("n_candidatos"),
        "n_intersecta_predicado": total("n_intersecta_predicado"),
        "n_degeneradas": total("n_degeneradas"),
        "n_intersecta": total("n_intersecta"),
        "n_dentro": total("n_dentro"),
        "n_cruzan": total("n_cruzan"),
        "n_astillas": total("n_astillas"),
        "n_astillas_entidades_descartadas": total("n_astillas_entidades_descartadas"),
        "n_salida": total("n_salida"),
        "n_recortadas": total("n_recortadas"),
        "n_invalidas_reparadas": total("n_invalidas_reparadas"),
        "n_vacias": total("n_vacias"),
        "n_u_fffd": total("n_u_fffd"),
        "n_duplicados_id": total("n_duplicados_id"),
        "capas_cubren_todo_el_termino": sum(
            bool(r.get("cubre_todo_el_termino")) for r in done
        ),
        "capas_con_campo_municipio": len(checked),
        "capas_con_discrepancia_cruzada": sum(
            r["comprobacion_cruzada"]["estado"] == "con_discrepancia" for r in checked
        ),
    }


def render_markdown(report: dict[str, Any]) -> str:
    """Resumen legible del informe."""
    territory = report["territorio"]
    lines = [
        "# Informe de extracción territorial",
        "",
        f"- Estado: **{report['estado']}**",
        f"- Fuente: {report['fuente']['id']} (actualización "
        f"{report['fuente']['actualizacion_fuente']})",
        f"- Territorio: {territory.get('nombre')} ({territory.get('codigo_ine')}), "
        f"{territory.get('area_km2')} km²",
        f"- Versión del pipeline: {report['pipeline_version']}",
        f"- Parámetros: `{json.dumps(report['parametros'])}`",
        f"- Licencia: {report['licencia']['spdx']}; {report['licencia']['atribucion']}",
        f"- Huella del contenido del informe: `{report['sha256_contenido_informe']}`",
        "",
        "## Resumen",
        "",
        "| Medida | Valor |",
        "|---|---:|",
    ]
    lines += [f"| {k} | {v} |" for k, v in report["resumen"].items()]
    lines += [
        "",
        "## Paquetes de origen",
        "",
        "| Paquete | ZIP | SHA-256 |",
        "|---|---|---|",
    ]
    lines += [
        f"| {p['id']} | {p['zip']} | `{p['sha256']}` |"
        for p in report["fuente"]["paquetes"]
    ]
    lines += [
        "",
        "## Salidas",
        "",
        "| Fichero | Capas | SHA-256 del fichero |",
        "|---|---:|---|",
    ]
    lines += [
        f"| {o['fichero']} | {o['n_capas']} | `{o['sha256_fichero']}` |"
        for o in report["salidas"]
    ]
    if report["errores_bloqueantes"]:
        lines += ["", "## Errores bloqueantes", ""]
        lines += [f"- {e}" for e in report["errores_bloqueantes"]]
    lines += [
        "",
        "## Capas",
        "",
        "| Capa | Total | Intersecta | Dentro | Cruzan | Degeneradas | Astillas |"
        " Salida | Cobertura | Cruzada |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---|---|",
    ]
    for r in report["capas"]:
        if r.get("resultado") == "error":
            lines.append(f"| {r['id']} | error | | | | | | | | |")
            continue
        cov = "cubre todo el término" if r["cubre_todo_el_termino"] else ""
        lines.append(
            f"| {r['id']} | {r['n_total']} | {r['n_intersecta']} | {r['n_dentro']} | "
            f"{r['n_cruzan']} | {r['n_degeneradas']} | {r['n_astillas']} | "
            f"{r['n_salida']} | {cov} | {r['comprobacion_cruzada']['estado']} |"
        )
    warned = [r for r in report["capas"] if r.get("avisos_lectura")]
    if warned:
        lines += ["", "## Avisos de lectura", ""]
        lines += [
            f"- {r['id']}: {w['mensaje']} (x{w['veces']})"
            for r in warned
            for w in r["avisos_lectura"]
        ]
    measures = [r for r in report["capas"] if r.get("campos_medida_heredados")]
    if measures:
        lines += ["", "## Campos de medida heredados (no recalculados)", ""]
        lines += [
            f"- {r['id']}: {', '.join(r['campos_medida_heredados'])}" for r in measures
        ]
    lines.append("")
    return "\n".join(lines)
