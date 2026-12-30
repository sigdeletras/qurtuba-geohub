"""Publicación de las capas DERA recortadas como GeoJSON WGS84 en el catálogo.

Lee la salida de la extracción (GeoPackage EPSG:25830 e ``informe.json``), valida
recuentos, CRS, validez y contención, reproyecta a EPSG:4326 y fusiona de forma
idempotente los datasets DERA en ``public/data/catalogo/index.json`` sin tocar los
datasets municipales. Toda la validación y la conversión se hacen en memoria antes
de escribir: si algo falla no se escribe ningún fichero ni se toca el índice.

El territorio para comprobar la contención se lee de la capa
``T13_01_TerminoMunicipal`` de la propia salida de la extracción (paquete
``13_limites_administrativos``); no se leen los ZIP originales.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import re
import tempfile
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd
import pyogrio
import shapely
from shapely.geometry import mapping, shape
from shapely.geometry.base import BaseGeometry
from shapely.geometry.polygon import orient

from .extract import pipeline_version

SOURCE_CRS = "EPSG:25830"
TARGET_CRS = "EPSG:4326"
DECIMALS = 6
# 0,001 m en el CRS de origen (metros) para la contención previa al redondeo.
SOURCE_TOLERANCE_M = 0.001
# Comprobación de cordura tras reproyectar y redondear (~0,5 m): cubre el redondeo a
# 6 decimales (~0,1 m) y que los lados rectos del término, transformados vértice a
# vértice, se separan unos decímetros de las líneas recortadas sobre ellos. La
# contención estricta (0,001 m) se comprueba antes, en el CRS de origen.
ROUNDED_TOLERANCE_DEG = 5e-6
REQUIRED_LICENSE_STATUS = "verified_by_general_terms"
# Capas con datos de terceros (OSM) cuyo origen nombra DERA: se publican con el
# ``source_note`` literal del manifiesto como ``nota_origen`` del recurso.
THIRD_PARTY_LICENSE_STATUS = "general_terms_with_third_party_notice"
ALLOWED_GEOMETRIES = {
    "Point",
    "MultiPoint",
    "LineString",
    "MultiLineString",
    "Polygon",
    "MultiPolygon",
}
DERA_PREFIX = "dera-"
FID_COLUMN = "dera_fid"
LICENSE_ID = "CC-BY-4.0"
LICENSE_NAME = "Creative Commons Atribución 4.0"
INDEX_SCHEMA_VERSION = "1.0"
# Reparación de geometrías que dejan de ser válidas al redondear (decisión del
# mantenedor, 2026-12-26): umbrales de seguridad sobre el cambio respecto al origen,
# medidos en EPSG:25830.
REPAIR_MAX_AREA_CHANGE = 0.001  # 0,1 %
REPAIR_MAX_LENGTH_CHANGE_M = 1.0
REVIEW_REQUIRED_STATUS = "review_required"


class PublishError(Exception):
    """Error de validación o de entrada; la publicación no escribe nada."""


@dataclass
class PublishConfig:
    out_dir: Path
    manifest: Path
    catalog: Path
    public_dir: Path

    @property
    def index_path(self) -> Path:
        return self.public_dir / "index.json"


@dataclass
class Repair:
    """Geometría reparada con ``make_valid`` tras el redondeo."""

    layer_id: str
    dera_fid: int
    area_change: float | None  # fracción respecto al origen (polígonos)
    length_change_m: float | None  # metros respecto al origen (líneas)


@dataclass
class LayerResult:
    dataset_id: str
    resource: dict[str, Any]
    relative_path: str
    content: bytes
    repairs: list[Repair] = field(default_factory=list)
    discarded: list[int] = field(default_factory=list)


@dataclass
class PublishResult:
    layers: list[LayerResult] = field(default_factory=list)
    index: dict[str, Any] = field(default_factory=dict)

    @property
    def repairs(self) -> list[Repair]:
        return [r for layer in self.layers for r in layer.repairs]

    @property
    def discarded(self) -> list[tuple[str, int]]:
        return [
            (layer.resource["id"], fid)
            for layer in self.layers
            for fid in layer.discarded
        ]

    @property
    def total_bytes(self) -> int:
        return sum(len(layer.content) for layer in self.layers)


def resource_id(layer_id: str) -> str:
    """``T03_01_Rio`` -> ``t03-01-rio``."""
    return layer_id.lower().replace("_", "-")


def _read_json(path: Path, what: str) -> dict[str, Any]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except OSError as exc:
        raise PublishError(f"No se puede leer {what} ({path}): {exc}") from exc
    except json.JSONDecodeError as exc:
        raise PublishError(f"{what} ({path}) no es JSON válido: {exc}") from exc
    if not isinstance(data, dict):
        raise PublishError(f"{what} ({path}) debe ser un objeto JSON.")
    return data


def _read_layer(gpkg: Path, layer: str) -> Any:
    try:
        return gpd.read_file(gpkg, layer=layer, engine="pyogrio")
    except Exception as exc:  # fichero truncado, capa ausente, etc.
        raise PublishError(f"No se puede leer {layer} de {gpkg.name}: {exc}") from exc


def _list_layers(gpkg: Path) -> set[str]:
    try:
        return {str(name[0]) for name in pyogrio.list_layers(gpkg)}
    except Exception as exc:
        raise PublishError(f"No se puede abrir {gpkg.name}: {exc}") from exc


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise PublishError(message)


# --------------------------------------------------------------------------- #
# Conversión de una capa
# --------------------------------------------------------------------------- #


def _json_value(value: Any) -> Any:
    """Valor de atributo serializable en JSON estricto (sin NaN ni Infinity)."""
    if value is None or value is pd.NaT:
        return None
    if isinstance(value, (bool, np.bool_)):
        return bool(value)
    if isinstance(value, (int, np.integer)):
        return int(value)
    if isinstance(value, (float, np.floating)):
        number = float(value)
        if math.isnan(number):
            return None
        if math.isinf(number):
            raise PublishError("Atributo numérico infinito: no es JSON válido.")
        return int(number) if number.is_integer() and abs(number) < 2**53 else number
    if isinstance(value, (pd.Timestamp, datetime, date)):
        return value.isoformat()
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    if pd.isna(value):
        return None
    return str(value)


def _orient_polygons(geom: BaseGeometry) -> BaseGeometry:
    if geom.geom_type == "Polygon":
        return orient(geom, sign=1.0)
    if geom.geom_type == "MultiPolygon":
        return shapely.MultiPolygon([orient(p, sign=1.0) for p in geom.geoms])
    return geom


def _round_geometry(geom: BaseGeometry) -> BaseGeometry:
    rounded = shapely.transform(geom, lambda c: np.round(c, DECIMALS))
    return _orient_polygons(rounded)


def _dimension(geom: BaseGeometry) -> int:
    if geom.geom_type in ("Polygon", "MultiPolygon"):
        return 2
    if geom.geom_type in ("LineString", "MultiLineString"):
        return 1
    return 0


def _repair_geometry(geom: BaseGeometry) -> BaseGeometry | None:
    """``make_valid`` conservando solo las partes de la misma dimensión.

    Devuelve la geometría Multi* válida o ``None`` si no quedan partes utilizables
    (vacía, colapsada a un punto o de otra dimensión).
    """
    dimension = _dimension(geom)
    parts: list[BaseGeometry] = []
    stack = [shapely.make_valid(geom)]
    while stack:
        part = stack.pop()
        if part.geom_type in (
            "GeometryCollection",
            "MultiPolygon",
            "MultiLineString",
            "MultiPoint",
        ):
            stack.extend(part.geoms)
        elif _dimension(part) == dimension and not part.is_empty:
            usable = part.area > 0 if dimension == 2 else part.length > 0
            if usable:
                parts.append(part)
    if not parts:
        return None
    if dimension == 2:
        merged = shapely.unary_union(parts)
        polygons = [merged] if merged.geom_type == "Polygon" else list(merged.geoms)
        result: BaseGeometry = _orient_polygons(shapely.MultiPolygon(polygons))
    else:
        result = shapely.MultiLineString(parts)
    return result if result.is_valid and not result.is_empty else None


def _bounds(geoms: list[BaseGeometry]) -> list[float]:
    minx, miny, maxx, maxy = shapely.total_bounds(np.array(geoms, dtype=object))
    return [round(float(v), DECIMALS) for v in (minx, miny, maxx, maxy)]


def convert_layer(
    layer_id: str,
    frame: Any,
    territory_source: BaseGeometry,
    expected_count: int,
) -> tuple[bytes, dict[str, Any]]:
    """Valida y convierte una capa a GeoJSON WGS84.

    Devuelve los bytes del GeoJSON y las estadísticas (entidades, geometria, bbox).
    """
    crs = frame.crs
    _require(
        crs is not None and crs.to_epsg() == 25830,
        f"{layer_id}: CRS de origen {crs} distinto de {SOURCE_CRS}.",
    )
    _require(
        len(frame) == expected_count,
        f"{layer_id}: {len(frame)} entidades en el GeoPackage; el informe declara "
        f"{expected_count}.",
    )
    _require(len(frame) > 0, f"{layer_id}: la capa no tiene entidades.")
    _require(FID_COLUMN in frame.columns, f"{layer_id}: falta la columna {FID_COLUMN}.")
    geoms = frame.geometry
    _require(
        not bool(geoms.isna().any()) and not bool(geoms.is_empty.any()),
        f"{layer_id}: hay geometrías nulas o vacías.",
    )
    invalid = int((~geoms.is_valid).sum())
    _require(invalid == 0, f"{layer_id}: {invalid} geometrías inválidas en el origen.")
    types = set(geoms.geom_type)
    _require(
        types <= ALLOWED_GEOMETRIES,
        f"{layer_id}: tipos no admitidos {sorted(types - ALLOWED_GEOMETRIES)}.",
    )
    _require(
        not bool(geoms.has_z.any()),
        f"{layer_id}: la capa tiene coordenada Z; la publicación es 2D.",
    )
    _require(
        not bool(frame[FID_COLUMN].duplicated().any()),
        f"{layer_id}: valores duplicados en {FID_COLUMN}.",
    )

    allowed = shapely.buffer(territory_source, SOURCE_TOLERANCE_M)
    shapely.prepare(allowed)
    outside = int((~geoms.within(allowed)).sum())
    _require(
        outside == 0,
        f"{layer_id}: {outside} entidades fuera del término municipal "
        f"(tolerancia {SOURCE_TOLERANCE_M} m).",
    )

    frame = frame.sort_values(FID_COLUMN, kind="stable")
    projected = frame.geometry.to_crs(TARGET_CRS)  # pyproj, siempre lon/lat
    rounded: list[BaseGeometry] = []
    kept: list[int] = []  # posiciones de ``frame`` que se publican
    repairs: list[Repair] = []
    discarded: list[int] = []
    for position, (geom, fid) in enumerate(
        zip(projected, frame[FID_COLUMN], strict=True)
    ):
        candidate = _round_geometry(geom)
        if not candidate.is_empty and candidate.is_valid:
            rounded.append(candidate)
            kept.append(position)
            continue
        repaired = _repair_geometry(candidate)
        if repaired is None:
            discarded.append(int(fid))
            continue
        original = frame.geometry.iloc[position]
        back = gpd.GeoSeries([repaired], crs=TARGET_CRS).to_crs(SOURCE_CRS).iloc[0]
        area_change: float | None = None
        length_change: float | None = None
        if _dimension(repaired) == 2:
            area_change = (back.area - original.area) / original.area
            _require(
                abs(area_change) <= REPAIR_MAX_AREA_CHANGE,
                f"{layer_id}: reparar {FID_COLUMN}={fid} cambia el área "
                f"{area_change:.4%} (máximo {REPAIR_MAX_AREA_CHANGE:.1%}).",
            )
        else:
            length_change = back.length - original.length
            _require(
                abs(length_change) <= REPAIR_MAX_LENGTH_CHANGE_M,
                f"{layer_id}: reparar {FID_COLUMN}={fid} cambia la longitud "
                f"{length_change:.3f} m (máximo {REPAIR_MAX_LENGTH_CHANGE_M} m).",
            )
        repairs.append(Repair(layer_id, int(fid), area_change, length_change))
        rounded.append(repaired)
        kept.append(position)
    _require(
        len(rounded) + len(discarded) == expected_count,
        f"{layer_id}: el recuento publicado más los descartados no cuadra con "
        f"{expected_count}.",
    )
    _require(len(rounded) > 0, f"{layer_id}: todas las entidades se han descartado.")
    frame = frame.iloc[kept]

    territory_wgs = gpd.GeoSeries([territory_source], crs=SOURCE_CRS).to_crs(TARGET_CRS)
    allowed_wgs = shapely.buffer(territory_wgs.iloc[0], ROUNDED_TOLERANCE_DEG)
    shapely.prepare(allowed_wgs)
    out_wgs = sum(1 for g in rounded if not allowed_wgs.covers(g))
    _require(
        out_wgs == 0,
        f"{layer_id}: {out_wgs} entidades fuera del término tras la reproyección.",
    )

    attributes = frame.drop(columns=[frame.geometry.name])
    columns = [str(c) for c in attributes.columns]
    lines: list[str] = []
    for position, geom in enumerate(rounded):
        row = attributes.iloc[position]
        properties = {name: _json_value(row.iloc[i]) for i, name in enumerate(columns)}
        feature = {
            "geometry": mapping(geom),
            "properties": properties,
            "type": "Feature",
        }
        lines.append(
            json.dumps(
                feature, ensure_ascii=False, sort_keys=True, separators=(",", ":")
            )
        )
    text = '{"features":[\n' + ",\n".join(lines) + '\n],"type":"FeatureCollection"}\n'
    content = text.encode("utf-8")
    # Comprobación de ida y vuelta: el JSON es estricto y recupera las geometrías.
    parsed = json.loads(text, parse_constant=_reject_constant)
    _require(
        len(parsed["features"]) == len(rounded),
        f"{layer_id}: recuento del GeoJSON distinto del esperado.",
    )
    for feature in parsed["features"]:
        _require(shape(feature["geometry"]).is_valid, f"{layer_id}: GeoJSON inválido.")
    stats: dict[str, Any] = {
        "reparadas": repairs,
        "descartadas": discarded,
        "entidades": len(rounded),
        "geometria": sorted({g.geom_type for g in rounded}),
        "bbox": _bounds(rounded),
    }
    return content, stats


def _reject_constant(name: str) -> Any:
    raise PublishError(f"El GeoJSON contiene un valor no válido: {name}.")


# --------------------------------------------------------------------------- #
# Índice
# --------------------------------------------------------------------------- #


def _split_block(
    items: list[dict[str, Any]], is_dera: Callable[[dict[str, Any]], bool]
) -> tuple[list[dict[str, Any]], int]:
    """Elementos que no son de DERA y posición, entre ellos, del primero de DERA
    (el final si no hay ninguno)."""
    others: list[dict[str, Any]] = []
    position: int | None = None
    for item in items:
        if not is_dera(item):
            others.append(item)
        elif position is None:
            position = len(others)
    return others, len(others) if position is None else position


def merge_index(
    index: dict[str, Any],
    dera_themes: list[dict[str, Any]],
    dera_datasets: list[dict[str, Any]],
) -> dict[str, Any]:
    """Fusiona temas y datasets DERA en el índice de forma idempotente.

    Conserva sin cambios los demás elementos (cualquier dataset sin prefijo
    ``dera-`` y cualquier tema que no sea de DERA) y su orden; los de DERA
    sustituyen en bloque a los de una ejecución anterior, en la posición del
    primero, o se añaden al final si no había ninguno.
    """
    _require(
        isinstance(index.get("temas"), list)
        and isinstance(index.get("datasets"), list),
        "index.json no tiene la estructura esperada (temas y datasets).",
    )
    for dataset in dera_datasets:
        _require(
            str(dataset["id"]).startswith(DERA_PREFIX),
            f"El dataset {dataset['id']} no tiene el prefijo {DERA_PREFIX}.",
        )
    dera_theme_ids = {theme["id"] for theme in dera_themes}
    municipal_datasets, datasets_at = _split_block(
        index["datasets"], lambda d: str(d["id"]).startswith(DERA_PREFIX)
    )
    municipal_themes, themes_at = _split_block(
        index["temas"], lambda t: t["id"] in dera_theme_ids
    )
    clash = {d["id"] for d in municipal_datasets} & {d["id"] for d in dera_datasets}
    _require(not clash, f"Identificadores de dataset duplicados: {sorted(clash)}.")
    merged = dict(index)
    merged["temas"] = (
        municipal_themes[:themes_at] + dera_themes + municipal_themes[themes_at:]
    )
    merged["datasets"] = (
        municipal_datasets[:datasets_at]
        + dera_datasets
        + municipal_datasets[datasets_at:]
    )
    return merged


def _index_bytes(index: dict[str, Any], crlf: bool) -> bytes:
    """Serializa el índice con sangría de 2 y salto final, conservando el estilo
    de fin de línea del fichero existente (CRLF o LF)."""
    text = json.dumps(index, ensure_ascii=False, indent=2) + "\n"
    if crlf:
        text = text.replace("\n", "\r\n")
    return text.encode("utf-8")


# --------------------------------------------------------------------------- #
# Orquestación
# --------------------------------------------------------------------------- #


def _atomic_write_bytes(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.")
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(content)
        os.replace(tmp_name, path)
    except BaseException:
        Path(tmp_name).unlink(missing_ok=True)
        raise


def _validate_catalog(catalog: dict[str, Any]) -> None:
    for key in ("comun", "temas", "datasets"):
        _require(key in catalog, f"catalogo.json: falta la clave «{key}».")
    seen: set[str] = set()
    for dataset in catalog["datasets"]:
        dataset_id = str(dataset.get("id", ""))
        _require(
            re.fullmatch(r"dera-[a-z0-9-]+", dataset_id) is not None,
            f"catalogo.json: id de dataset no válido «{dataset_id}» (prefijo dera-).",
        )
        _require(
            dataset_id not in seen, f"catalogo.json: dataset duplicado {dataset_id}."
        )
        seen.add(dataset_id)
        _require(bool(dataset.get("capas")), f"{dataset_id}: sin capas.")
    layer_ids = [c["id"] for d in catalog["datasets"] for c in d["capas"]]
    _require(len(layer_ids) == len(set(layer_ids)), "catalogo.json: capas repetidas.")


def run_publication(config: PublishConfig) -> PublishResult:
    report = _read_json(config.out_dir / "informe.json", "el informe de extracción")
    manifest = _read_json(config.manifest, "el manifiesto")
    catalog = _read_json(config.catalog, "la lista curada del catálogo")
    index = _read_json(config.index_path, "index.json")
    index_crlf = b"\r\n" in config.index_path.read_bytes()

    _require(
        report.get("estado") == "correcta",
        f"El informe tiene estado «{report.get('estado')}»; se exige «correcta».",
    )
    _validate_catalog(catalog)

    license_info = manifest["license"]
    attribution = license_info["attribution"]
    _require(
        license_info.get("spdx") == LICENSE_ID
        and report.get("licencia", {}).get("spdx") == LICENSE_ID,
        f"La licencia del manifiesto y del informe debe ser {LICENSE_ID}.",
    )
    _require(
        report["licencia"].get("atribucion") == attribution,
        "La atribución del informe no coincide con la del manifiesto.",
    )
    source = manifest["source"]
    packages = {p["id"]: p for p in source["packages"]}
    manifest_layers = {layer["id"]: layer for layer in manifest["layers"]}
    report_layers = {layer["id"]: layer for layer in report["capas"]}
    output_files = {o["paquete"]: o for o in report["salidas"]}

    # Territorio: capa del término en la salida de la propia extracción.
    territory_spec = manifest["territory"]
    territory_package = packages[territory_spec["package"]]["gpkg"]
    territory_gpkg = config.out_dir / territory_package
    _require(territory_gpkg.is_file(), f"Falta el GeoPackage {territory_gpkg}.")
    territory_frame = _read_layer(territory_gpkg, territory_spec["layer"])
    territory_frame = territory_frame[
        territory_frame[territory_spec["field"]].astype(str)
        == territory_spec["ine_code"]
    ]
    _require(
        len(territory_frame) == 1,
        f"El término municipal {territory_spec['ine_code']} debe tener 1 entidad "
        f"en {territory_spec['layer']}; hay {len(territory_frame)}.",
    )
    _require(
        territory_frame.crs is not None and territory_frame.crs.to_epsg() == 25830,
        f"El término municipal no está en {SOURCE_CRS}.",
    )
    territory_geom = territory_frame.geometry.iloc[0]
    area_km2 = territory_geom.area / 1e6
    _require(
        abs(area_km2 - float(report["territorio"]["area_km2"])) < 0.05,
        f"El área del término ({area_km2:.2f} km²) no coincide con el informe "
        f"({report['territorio']['area_km2']} km²).",
    )

    version = pipeline_version()
    transformations = [
        "Recorte por intersección con el término municipal de Córdoba "
        f"({territory_spec['layer']}, {territory_spec['field']} "
        f"{territory_spec['ine_code']}, "
        "de DERA); las entidades que cruzan el límite se recortan y se marcan "
        "con dera_recortada.",
        "Reproyección de EPSG:25830 (ETRS89 / UTM 30N) a EPSG:4326 (WGS84), con "
        f"{DECIMALS} decimales y polígonos con orientación RFC 7946.",
        f"Versión del pipeline: qurtuba-geohub-data {version} "
        f"(extracción del {report['ejecucion']['fecha'][:10]}).",
    ]

    common = catalog["comun"]
    result = PublishResult()
    datasets: list[dict[str, Any]] = []
    frames_by_gpkg: dict[Path, set[str]] = {}
    for spec in catalog["datasets"]:
        package_id = spec["paquete"]
        _require(
            package_id in packages, f"{spec['id']}: paquete {package_id} desconocido."
        )
        gpkg = config.out_dir / packages[package_id]["gpkg"]
        _require(gpkg.is_file(), f"{spec['id']}: falta el GeoPackage {gpkg.name}.")
        if gpkg not in frames_by_gpkg:
            frames_by_gpkg[gpkg] = _list_layers(gpkg)
        listed = output_files.get(package_id)
        _require(
            listed is not None,
            f"{spec['id']}: el informe no lista salida de {package_id}.",
        )
        resources: list[dict[str, Any]] = []
        for layer_spec in spec["capas"]:
            layer_id = layer_spec["id"]
            meta = manifest_layers.get(layer_id)
            _require(
                meta is not None, f"{layer_id}: capa no incluida en el manifiesto."
            )
            assert meta is not None
            _require(
                meta["package"] == package_id,
                f"{layer_id}: pertenece a {meta['package']}, no a {package_id}.",
            )
            _require(
                meta.get("inclusion") == "included",
                f"{layer_id}: no está «included» en el manifiesto "
                f"({meta.get('inclusion')}).",
            )
            status = meta.get("license", {}).get("status")
            source_note = meta.get("source_note")
            has_note = isinstance(source_note, str) and source_note.strip() != ""
            review = layer_spec.get("revision_mantenedor")
            approved = (
                isinstance(review, dict)
                and bool(str(review.get("fecha", "")).strip())
                and bool(str(review.get("motivo", "")).strip())
            )
            if status == REVIEW_REQUIRED_STATUS:
                _require(
                    approved,
                    f"{layer_id}: licencia {REVIEW_REQUIRED_STATUS} sin aprobación "
                    "explícita del mantenedor (revision_mantenedor con fecha y "
                    "motivo) en la lista curada.",
                )
                if review.get("con_nota_origen"):
                    _require(
                        has_note,
                        f"{layer_id}: la aprobación exige source_note no vacío "
                        "en el manifiesto.",
                    )
            else:
                _require(
                    status == REQUIRED_LICENSE_STATUS
                    or (status == THIRD_PARTY_LICENSE_STATUS and has_note),
                    f"{layer_id}: licencia no {REQUIRED_LICENSE_STATUS} (ni "
                    f"{THIRD_PARTY_LICENSE_STATUS} con source_note).",
                )
            info = report_layers.get(layer_id)
            _require(info is not None, f"{layer_id}: capa ausente en el informe.")
            assert info is not None
            _require(
                info.get("resultado") == "con_entidades"
                and info.get("n_salida", 0) > 0,
                f"{layer_id}: sin entidades de salida en el informe.",
            )
            _require(
                info.get("crs") == SOURCE_CRS,
                f"{layer_id}: el informe declara CRS {info.get('crs')}, "
                f"no {SOURCE_CRS}.",
            )
            _require(
                info.get("licencia", {}).get("estado") == status,
                f"{layer_id}: el informe no declara la licencia {status} del "
                "manifiesto.",
            )
            _require(
                layer_id in frames_by_gpkg[gpkg],
                f"{layer_id}: no existe en {gpkg.name}.",
            )
            frame = _read_layer(gpkg, layer_id)
            content, stats = convert_layer(
                layer_id, frame, territory_geom, int(info["n_salida"])
            )
            rid = resource_id(layer_id)
            relative = f"dera/{spec['id']}/{rid}.geojson"
            resource = {
                "id": rid,
                "nombre": layer_spec["nombre"],
                "descripcion": meta["description"],
                "formato": "GeoJSON",
                "archivo": f"data/catalogo/{relative}",
                "url_origen": source["urls"]["descarga"],
                "bytes": len(content),
                "sha256": hashlib.sha256(content).hexdigest(),
                "entidades": stats["entidades"],
                "geometria": stats["geometria"],
                "bbox": stats["bbox"],
                "transformaciones": list(transformations),
            }
            if status == THIRD_PARTY_LICENSE_STATUS or (
                status == REVIEW_REQUIRED_STATUS and review.get("con_nota_origen")
            ):
                resource["nota_origen"] = str(source_note)
            layer_repairs: list[Repair] = stats["reparadas"]
            layer_discarded: list[int] = stats["descartadas"]
            notes = []
            if layer_repairs:
                notes.append(
                    f"{len(layer_repairs)} geometrías reparadas con make_valid "
                    f"tras el redondeo a {DECIMALS} decimales (dera_fid "
                    f"{', '.join(str(r.dera_fid) for r in layer_repairs)})."
                )
            if layer_discarded:
                notes.append(
                    f"{len(layer_discarded)} entidades descartadas por quedar sin "
                    "partes utilizables tras el redondeo o la reparación "
                    f"(dera_fid {', '.join(str(f) for f in layer_discarded)})."
                )
            resource["transformaciones"][2:2] = notes
            resources.append(resource)
            result.layers.append(
                LayerResult(
                    spec["id"],
                    resource,
                    relative,
                    content,
                    layer_repairs,
                    layer_discarded,
                )
            )
        datasets.append(
            {
                "id": spec["id"],
                "titulo": spec["titulo"],
                "descripcion": spec["descripcion"],
                "temas": list(spec["temas"]),
                "productor": common["productor"],
                "ambito": list(common["ambito"]),
                "actualizado": source["source_updated"],
                "licencia": {
                    "id": LICENSE_ID,
                    "nombre": LICENSE_NAME,
                    "url": license_info["evidence_url"],
                },
                "atribucion": attribution,
                "fuente_url": source["urls"]["pagina"],
                "formato": "GeoJSON",
                "color": spec["color"],
                "recursos": resources,
            }
        )

    used = {t for d in datasets for t in d["temas"]}
    known = {t["id"] for t in catalog["temas"]}
    municipal = {t["id"] for t in index["temas"]} - known
    _require(
        used <= known | municipal,
        f"Temas sin definir: {sorted(used - known - municipal)}.",
    )
    result.index = merge_index(index, list(catalog["temas"]), datasets)

    # Escritura: solo tras validar todo. El índice se sustituye el último.
    for layer in result.layers:
        _atomic_write_bytes(config.public_dir / layer.relative_path, layer.content)
    _atomic_write_bytes(config.index_path, _index_bytes(result.index, index_crlf))
    return result
