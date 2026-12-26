"""Publicación de las capas del CDAU como GeoJSON WGS84 en el catálogo.

Lee shapefiles locales (EPSG:4258, fuera del repositorio) declarados en una lista
curada con el SHA-256 de cada ``.shp`` y ``.dbf``, valida CRS, recuentos, municipio,
unicidad de clave y geometrías, reproyecta a EPSG:4326 y fusiona de forma idempotente
el tema y el dataset ``cdau-*`` en ``public/data/catalogo/index.json`` sin tocar el
resto. Toda la validación y la conversión se hacen en memoria antes de escribir: si
algo falla no se escribe ningún fichero ni se toca el índice.

Los shapefiles son datos no confiables: solo se leen con pyogrio, nunca se ejecuta
nada procedente de ellos.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely
from shapely.geometry import mapping, shape
from shapely.geometry.base import BaseGeometry

from .extract import pipeline_version
from .publish import (
    DECIMALS,
    LICENSE_ID,
    LICENSE_NAME,
    PublishError,
    _atomic_write_bytes,
    _bounds,
    _index_bytes,
    _json_value,
    _read_json,
    _reject_constant,
    _require,
    _round_geometry,
)

CDAU_PREFIX = "cdau-"
SOURCE_EPSG = 4258
SOURCE_CRS = "EPSG:4258"
TARGET_CRS = "EPSG:4326"
VERIFIED_STATUS = "verified"
DATE_COLUMN = "fecha_real"
# Ida y vuelta 4326 -> 4258 tras redondear a 6 decimales: el redondeo introduce
# como máximo 5e-7 grados por eje (~0,05 m); la transformación ETRS89 -> WGS84 es
# de desplazamiento nulo. 1e-6 grados (~0,1 m) cubre ambos con holgura.
ROUNDTRIP_TOLERANCE_DEG = 1e-6
ALLOWED_GEOMETRIES = {"Point", "LineString", "MultiLineString"}


@dataclass
class CdauConfig:
    source_dir: Path
    catalog: Path
    public_dir: Path

    @property
    def index_path(self) -> Path:
        return self.public_dir / "index.json"


@dataclass
class CdauLayer:
    resource: dict[str, Any]
    relative_path: str
    content: bytes
    excluded: list[Any] = field(default_factory=list)  # claves sin geometría
    source_count: int = 0


@dataclass
class CdauResult:
    layers: list[CdauLayer] = field(default_factory=list)
    index: dict[str, Any] = field(default_factory=dict)
    actualizado: str = ""

    @property
    def total_bytes(self) -> int:
        return sum(len(layer.content) for layer in self.layers)


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    try:
        with path.open("rb") as handle:
            for chunk in iter(lambda: handle.read(1 << 20), b""):
                digest.update(chunk)
    except OSError as exc:
        raise PublishError(f"No se puede leer {path.name}: {exc}") from exc
    return digest.hexdigest()


def _cdau_value(value: Any) -> Any:
    """Como ``_json_value`` pero las fechas del DBF se serializan solo como fecha."""
    if isinstance(value, pd.Timestamp):
        return value.date().isoformat()
    return _json_value(value)


def _validate_catalog(catalog: dict[str, Any]) -> None:
    for key in ("fuente", "tema", "dataset", "capas"):
        _require(key in catalog, f"catalogo.json: falta la clave «{key}».")
    source = catalog["fuente"]
    license_info = source.get("licencia", {})
    _require(
        license_info.get("estado") == VERIFIED_STATUS,
        f"La licencia de la lista curada es «{license_info.get('estado')}»; "
        f"se exige «{VERIFIED_STATUS}».",
    )
    _require(
        license_info.get("id") == LICENSE_ID and bool(license_info.get("url")),
        f"La licencia de la lista curada debe ser {LICENSE_ID} con URL.",
    )
    _require(bool(source.get("atribucion")), "catalogo.json: falta la atribución.")
    dataset_id = str(catalog["dataset"].get("id", ""))
    _require(
        dataset_id.startswith(CDAU_PREFIX),
        f"catalogo.json: el dataset «{dataset_id}» no tiene el prefijo {CDAU_PREFIX}.",
    )
    _require(
        catalog["dataset"].get("temas") == [catalog["tema"].get("id")],
        "catalogo.json: el dataset debe usar el tema declarado.",
    )
    ids = [str(c.get("id", "")) for c in catalog["capas"]]
    _require(
        bool(ids) and len(ids) == len(set(ids)),
        "catalogo.json: capas vacías o repetidas.",
    )


def convert_layer(
    spec: dict[str, Any], frame: Any, ine_mun: str
) -> tuple[bytes, dict[str, Any]]:
    """Valida y convierte una capa a GeoJSON WGS84.

    Devuelve los bytes y las estadísticas (entidades, geometria, bbox, excluidas,
    fecha más reciente de ``fecha_real``).
    """
    layer_id = spec["id"]
    key = spec["clave"]
    crs = frame.crs
    _require(
        crs is not None and crs.to_epsg() == SOURCE_EPSG,
        f"{layer_id}: CRS de origen {crs} distinto de {SOURCE_CRS}.",
    )
    _require(
        len(frame) == int(spec["entidades_origen"]),
        f"{layer_id}: {len(frame)} entidades en el shapefile; la lista curada "
        f"declara {spec['entidades_origen']}.",
    )
    _require(len(frame) > 0, f"{layer_id}: la capa no tiene entidades.")
    _require(key in frame.columns, f"{layer_id}: falta la columna clave {key}.")
    _require(
        not bool(frame[key].isna().any()) and not bool(frame[key].duplicated().any()),
        f"{layer_id}: la clave {key} tiene nulos o valores duplicados.",
    )
    _require("ine_mun" in frame.columns, f"{layer_id}: falta la columna ine_mun.")
    others = sorted({str(v) for v in frame["ine_mun"].dropna()} - {ine_mun})
    _require(
        not bool(frame["ine_mun"].isna().any()) and not others,
        f"{layer_id}: ine_mun distinto de {ine_mun} ({others or 'nulos'}).",
    )

    geoms = frame.geometry
    null_mask = geoms.isna()
    _require(
        not bool(geoms[~null_mask].is_empty.any()),
        f"{layer_id}: hay geometrías vacías.",
    )
    invalid = int((~geoms[~null_mask].is_valid).sum())
    _require(invalid == 0, f"{layer_id}: {invalid} geometrías inválidas en el origen.")
    types = set(geoms[~null_mask].geom_type)
    _require(
        types <= ALLOWED_GEOMETRIES,
        f"{layer_id}: tipos no admitidos {sorted(types - ALLOWED_GEOMETRIES)}.",
    )
    _require(
        not bool(geoms[~null_mask].has_z.any()),
        f"{layer_id}: la capa tiene coordenada Z; la publicación es 2D.",
    )

    excluded = [_json_value(v) for v in frame.loc[null_mask, key].sort_values()]
    frame = frame.loc[~null_mask].sort_values(key, kind="stable")
    _require(len(frame) > 0, f"{layer_id}: todas las entidades carecen de geometría.")
    projected = frame.geometry.to_crs(TARGET_CRS)  # pyproj, siempre lon/lat
    rounded: list[BaseGeometry] = [_round_geometry(g) for g in projected]
    bad = sum(1 for g in rounded if g.is_empty or not g.is_valid)
    _require(
        bad == 0,
        f"{layer_id}: {bad} geometrías inválidas o vacías tras reproyectar y "
        f"redondear a {DECIMALS} decimales.",
    )

    # Ida y vuelta de CRS frente al origen (vértice a vértice, lon/lat en grados).
    back = gpd.GeoSeries(rounded, crs=TARGET_CRS).to_crs(SOURCE_CRS)
    original_xy = shapely.get_coordinates(frame.geometry.to_numpy())
    back_xy = shapely.get_coordinates(back.to_numpy())
    _require(
        original_xy.shape == back_xy.shape,
        f"{layer_id}: el número de vértices cambia al reproyectar.",
    )
    deviation = float(np.abs(original_xy - back_xy).max())
    _require(
        deviation <= ROUNDTRIP_TOLERANCE_DEG,
        f"{layer_id}: la ida y vuelta de CRS se desvía {deviation:.2e} grados "
        f"(máximo {ROUNDTRIP_TOLERANCE_DEG:.0e}).",
    )

    attributes = frame.drop(columns=[frame.geometry.name])
    columns = [str(c) for c in attributes.columns]
    values = {
        name: [_cdau_value(v) for v in attributes.iloc[:, i].tolist()]
        for i, name in enumerate(columns)
    }
    lines: list[str] = []
    for position, geom in enumerate(rounded):
        properties = {name: values[name][position] for name in columns}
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
    parsed = json.loads(text, parse_constant=_reject_constant)
    _require(
        len(parsed["features"]) == len(rounded),
        f"{layer_id}: recuento del GeoJSON distinto del esperado.",
    )
    for feature in parsed["features"]:
        _require(shape(feature["geometry"]).is_valid, f"{layer_id}: GeoJSON inválido.")
    latest = ""
    if DATE_COLUMN in values:
        dates = [v for v in values[DATE_COLUMN] if v is not None]
        latest = max(dates) if dates else ""
    stats: dict[str, Any] = {
        "entidades": len(rounded),
        "geometria": sorted({g.geom_type for g in rounded}),
        "bbox": _bounds(rounded),
        "excluidas": excluded,
        "fecha_real_max": latest,
    }
    return text.encode("utf-8"), stats


def _read_shapefile(source_dir: Path, spec: dict[str, Any]) -> Any:
    shp = source_dir / spec["origen"]
    dbf = shp.with_suffix(".dbf")
    cpg = shp.with_suffix(".cpg")
    for path in (shp, dbf):
        _require(path.is_file(), f"{spec['id']}: falta {path.name} en {source_dir}.")
    for path, expected in ((shp, spec["sha256_shp"]), (dbf, spec["sha256_dbf"])):
        actual = _sha256_file(path)
        _require(
            actual == expected,
            f"{spec['id']}: SHA-256 de {path.name} distinto del registrado "
            f"({actual} != {expected}).",
        )
    _require(
        cpg.is_file()
        and cpg.read_text(encoding="ascii", errors="replace").strip().upper()
        in {"UTF-8", "UTF8"},
        f"{spec['id']}: {cpg.name} ausente o no declara UTF-8.",
    )
    try:
        return gpd.read_file(shp, engine="pyogrio")
    except Exception as exc:  # fichero truncado, etc.
        raise PublishError(f"No se puede leer {shp.name}: {exc}") from exc


def merge_index_cdau(
    index: dict[str, Any], theme: dict[str, Any], dataset: dict[str, Any]
) -> dict[str, Any]:
    """Fusiona el tema y el dataset CDAU en el índice de forma idempotente.

    Sustituye en su posición los elementos ``cdau-*`` de una ejecución anterior o,
    si no existen, los añade al final. El resto del índice no cambia.
    """
    _require(
        isinstance(index.get("temas"), list)
        and isinstance(index.get("datasets"), list),
        "index.json no tiene la estructura esperada (temas y datasets).",
    )
    _require(
        str(dataset["id"]).startswith(CDAU_PREFIX),
        f"El dataset {dataset['id']} no tiene el prefijo {CDAU_PREFIX}.",
    )
    merged = dict(index)
    merged["temas"] = _replace_or_append(index["temas"], theme)
    merged["datasets"] = _replace_or_append(index["datasets"], dataset)
    return merged


def _replace_or_append(items: list[dict[str, Any]], new: dict[str, Any]) -> list[Any]:
    result = list(items)
    for position, item in enumerate(result):
        if item["id"] == new["id"]:
            result[position] = new
            return result
    result.append(new)
    return result


def run_cdau_publication(config: CdauConfig) -> CdauResult:
    catalog = _read_json(config.catalog, "la lista curada de CDAU")
    index = _read_json(config.index_path, "index.json")
    index_crlf = b"\r\n" in config.index_path.read_bytes()
    _validate_catalog(catalog)

    source = catalog["fuente"]
    spec_ds = catalog["dataset"]
    dataset_id = spec_ds["id"]
    version = pipeline_version()
    result = CdauResult()
    resources: list[dict[str, Any]] = []
    latest_dates: list[str] = []
    for spec in catalog["capas"]:
        frame = _read_shapefile(config.source_dir, spec)
        content, stats = convert_layer(spec, frame, str(source["ine_mun"]))
        rid = spec["id"]
        relative = f"cdau/{dataset_id}/{rid}.geojson"
        transformations = [
            "Reproyección de EPSG:4258 (ETRS89 geográfico) a EPSG:4326 (WGS84), "
            f"con {DECIMALS} decimales; diferencia submétrica, no apta para "
            "mediciones.",
        ]
        excluded = stats["excluidas"]
        if excluded:
            transformations.append(
                f"Exclusión de {len(excluded)} "
                f"{'entidad' if len(excluded) == 1 else 'entidades'} sin geometría "
                f"en el origen ({spec['clave']} "
                f"{', '.join(str(k) for k in excluded)})."
            )
        transformations.append(
            "Atributos del origen conservados sin cambios; fechas como texto ISO "
            "y valores nulos como null. "
            f"Versión del pipeline: qurtuba-geohub-data {version}."
        )
        resource = {
            "id": rid,
            "nombre": spec["nombre"],
            "descripcion": spec["descripcion"],
            "formato": "GeoJSON",
            "archivo": f"data/catalogo/{relative}",
            "url_origen": source["fuente_url"],
            "bytes": len(content),
            "sha256": hashlib.sha256(content).hexdigest(),
            "entidades": stats["entidades"],
            "geometria": stats["geometria"],
            "bbox": stats["bbox"],
            "transformaciones": transformations,
        }
        if stats["fecha_real_max"]:
            latest_dates.append(stats["fecha_real_max"])
        resources.append(resource)
        result.layers.append(
            CdauLayer(
                resource, relative, content, excluded, int(spec["entidades_origen"])
            )
        )
    _require(bool(latest_dates), "Ninguna capa tiene fechas fecha_real.")
    result.actualizado = max(latest_dates)

    license_info = source["licencia"]
    dataset = {
        "id": dataset_id,
        "titulo": spec_ds["titulo"],
        "descripcion": spec_ds["descripcion"],
        "temas": list(spec_ds["temas"]),
        "productor": source["productor"],
        "ambito": list(source["ambito"]),
        "actualizado": result.actualizado,
        "licencia": {
            "id": LICENSE_ID,
            "nombre": LICENSE_NAME,
            "url": license_info["url"],
        },
        "atribucion": source["atribucion"],
        "fuente_url": source["fuente_url"],
        "formato": "GeoJSON",
        "color": spec_ds["color"],
        "recursos": resources,
    }
    result.index = merge_index_cdau(index, dict(catalog["tema"]), dataset)

    # Escritura: solo tras validar todo. El índice se sustituye el último.
    for layer in result.layers:
        _atomic_write_bytes(config.public_dir / layer.relative_path, layer.content)
    _atomic_write_bytes(config.index_path, _index_bytes(result.index, index_crlf))
    return result
