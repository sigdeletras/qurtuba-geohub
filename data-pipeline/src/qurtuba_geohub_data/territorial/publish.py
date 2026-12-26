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
class LayerResult:
    dataset_id: str
    resource: dict[str, Any]
    relative_path: str
    content: bytes


@dataclass
class PublishResult:
    layers: list[LayerResult] = field(default_factory=list)
    index: dict[str, Any] = field(default_factory=dict)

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
    rounded = [_round_geometry(g) for g in projected]
    for geom, fid in zip(rounded, frame[FID_COLUMN], strict=True):
        _require(
            not geom.is_empty and geom.is_valid,
            f"{layer_id}: la geometría {FID_COLUMN}={fid} deja de ser válida al "
            f"reproyectar y redondear a {DECIMALS} decimales.",
        )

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
        len(parsed["features"]) == expected_count,
        f"{layer_id}: recuento del GeoJSON distinto del esperado.",
    )
    for feature in parsed["features"]:
        _require(shape(feature["geometry"]).is_valid, f"{layer_id}: GeoJSON inválido.")
    stats = {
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


def merge_index(
    index: dict[str, Any],
    dera_themes: list[dict[str, Any]],
    dera_datasets: list[dict[str, Any]],
) -> dict[str, Any]:
    """Fusiona temas y datasets DERA en el índice de forma idempotente.

    Conserva sin cambios los elementos municipales (cualquier dataset sin prefijo
    ``dera-`` y cualquier tema que no sea de DERA) y su orden; los de DERA se
    añaden al final y sustituyen a los de una ejecución anterior.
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
    municipal_datasets = [
        d for d in index["datasets"] if not str(d["id"]).startswith(DERA_PREFIX)
    ]
    municipal_themes = [t for t in index["temas"] if t["id"] not in dera_theme_ids]
    clash = {d["id"] for d in municipal_datasets} & {d["id"] for d in dera_datasets}
    _require(not clash, f"Identificadores de dataset duplicados: {sorted(clash)}.")
    merged = dict(index)
    merged["temas"] = municipal_themes + dera_themes
    merged["datasets"] = municipal_datasets + dera_datasets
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
            _require(
                meta.get("license", {}).get("status") == REQUIRED_LICENSE_STATUS,
                f"{layer_id}: licencia no {REQUIRED_LICENSE_STATUS}.",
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
                info.get("licencia", {}).get("estado") == REQUIRED_LICENSE_STATUS,
                f"{layer_id}: el informe no declara {REQUIRED_LICENSE_STATUS}.",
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
            resources.append(resource)
            result.layers.append(LayerResult(spec["id"], resource, relative, content))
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
