"""Publicación de las capas de ESPAND como GeoJSON WGS84 en el catálogo.

Lee shapefiles locales (EPSG:25830, ISO-8859-1, fuera del repositorio) declarados en
una lista curada con el SHA-256 de cada ``.shp`` y ``.dbf``, filtra el municipio,
valida recuentos, clave y geometrías, reproyecta a EPSG:4326 y fusiona de forma
idempotente el dataset ``espand-*`` en ``public/data/catalogo/index.json`` sin tocar
el resto. Toda la validación y la conversión se hacen en memoria antes de escribir.

Los shapefiles son datos no confiables: solo se leen con pyogrio.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import shapely
from shapely.geometry import mapping, shape
from shapely.geometry.base import BaseGeometry

from .cdau import _replace_or_append, _sha256_file
from .extract import pipeline_version
from .publish import (
    LICENSE_ID,
    LICENSE_NAME,
    REPAIR_MAX_AREA_CHANGE,
    PublishError,
    _atomic_write_bytes,
    _bounds,
    _index_bytes,
    _json_value,
    _orient_polygons,
    _read_json,
    _reject_constant,
    _repair_geometry,
    _require,
)

ESPAND_PREFIX = "espand-"
SOURCE_EPSG = 25830
SOURCE_CRS = "EPSG:25830"
TARGET_CRS = "EPSG:4326"
SOURCE_ENCODING = "ISO-8859-1"
VERIFIED_STATUS = "verified"
# 7 decimales (decisión del mantenedor, 2026-12-28): con 6, una parcela se dividía en
# dos partes. Desplaza cada vértice como máximo ~0,007 m.
DECIMALS = 7
ROUNDTRIP_TOLERANCE_M = 0.1
ALLOWED_GEOMETRIES = {"Point", "Polygon", "MultiPolygon"}


@dataclass
class EspandConfig:
    source_dir: Path
    catalog: Path
    public_dir: Path

    @property
    def index_path(self) -> Path:
        return self.public_dir / "index.json"


@dataclass
class EspandRepair:
    identifier: str
    area_change: float


@dataclass
class EspandLayer:
    resource: dict[str, Any]
    relative_path: str
    content: bytes
    source_count: int
    repairs: list[EspandRepair] = field(default_factory=list)


@dataclass
class EspandResult:
    layers: list[EspandLayer] = field(default_factory=list)
    index: dict[str, Any] = field(default_factory=dict)

    @property
    def total_bytes(self) -> int:
        return sum(len(layer.content) for layer in self.layers)


def _validate_catalog(catalog: dict[str, Any]) -> None:
    for key in ("fuente", "dataset", "capas"):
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
    try:
        date.fromisoformat(str(source.get("actualizado")))
    except ValueError as exc:
        raise PublishError("catalogo.json: «actualizado» no es una fecha ISO.") from exc
    dataset_id = str(catalog["dataset"].get("id", ""))
    _require(
        dataset_id.startswith(ESPAND_PREFIX),
        f"catalogo.json: el dataset «{dataset_id}» no tiene el prefijo "
        f"{ESPAND_PREFIX}.",
    )
    ids = [str(c.get("id", "")) for c in catalog["capas"]]
    _require(
        bool(ids) and len(ids) == len(set(ids)),
        "catalogo.json: capas vacías o repetidas.",
    )


def _read_shapefile(source_dir: Path, spec: dict[str, Any]) -> Any:
    shp = source_dir / spec["origen"]
    dbf = shp.with_suffix(".dbf")
    cst = shp.with_suffix(".cst")
    for path in (shp, dbf):
        _require(path.is_file(), f"{spec['id']}: falta {path.name} en {shp.parent}.")
    for path, expected in ((shp, spec["sha256_shp"]), (dbf, spec["sha256_dbf"])):
        actual = _sha256_file(path)
        _require(
            actual == expected,
            f"{spec['id']}: SHA-256 de {path.name} distinto del registrado "
            f"({actual} != {expected}).",
        )
    _require(
        cst.is_file()
        and cst.read_text(encoding="ascii", errors="replace").strip().upper()
        == SOURCE_ENCODING,
        f"{spec['id']}: {cst.name} ausente o no declara {SOURCE_ENCODING}.",
    )
    try:
        return gpd.read_file(shp, engine="pyogrio", encoding=SOURCE_ENCODING)
    except Exception as exc:  # fichero truncado, etc.
        raise PublishError(f"No se puede leer {shp.name}: {exc}") from exc


def _filter_municipality(spec: dict[str, Any], frame: Any) -> Any:
    layer_id = spec["id"]
    column = spec["filtro"]["columna"]
    _require(column in frame.columns, f"{layer_id}: falta la columna {column}.")
    values = frame[column].astype(str)
    if "prefijo" in spec["filtro"]:
        mask = values.str.startswith(spec["filtro"]["prefijo"])
    else:
        mask = values == spec["filtro"]["valor"]
    return frame.loc[mask]


def _round(geom: BaseGeometry) -> BaseGeometry:
    return _orient_polygons(shapely.transform(geom, lambda c: np.round(c, DECIMALS)))


def _repair(
    layer_id: str, identifier: str, original: BaseGeometry, candidate: BaseGeometry
) -> tuple[BaseGeometry, EspandRepair]:
    """Repara un polígono inválido tras el redondeo sin cambiar su tipo."""
    repaired = _repair_geometry(candidate)
    _require(repaired is not None, f"{layer_id}: {identifier} no se puede reparar.")
    assert repaired is not None
    if original.geom_type == "Polygon":
        parts = list(shapely.get_parts(repaired))
        _require(
            len(parts) == 1,
            f"{layer_id}: reparar {identifier} cambia el tipo geométrico "
            f"({len(parts)} partes).",
        )
        repaired = parts[0]
    back = gpd.GeoSeries([repaired], crs=TARGET_CRS).to_crs(SOURCE_CRS).iloc[0]
    change = (back.area - original.area) / original.area
    _require(
        abs(change) <= REPAIR_MAX_AREA_CHANGE,
        f"{layer_id}: reparar {identifier} cambia el área {change:.4%} "
        f"(máximo {REPAIR_MAX_AREA_CHANGE:.1%}).",
    )
    return repaired, EspandRepair(identifier, change)


def convert_layer(
    spec: dict[str, Any], frame: Any
) -> tuple[bytes, dict[str, Any], list[EspandRepair]]:
    """Filtra, valida y convierte una capa a GeoJSON WGS84."""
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
    frame = _filter_municipality(spec, frame)
    _require(
        len(frame) == int(spec["entidades_municipio"]),
        f"{layer_id}: {len(frame)} entidades tras filtrar; la lista curada declara "
        f"{spec['entidades_municipio']}.",
    )
    _require(len(frame) > 0, f"{layer_id}: la capa no tiene entidades.")
    _require(key in frame.columns, f"{layer_id}: falta la columna clave {key}.")
    _require(
        not bool(frame[key].isna().any()) and not bool(frame[key].duplicated().any()),
        f"{layer_id}: la clave {key} tiene nulos o valores duplicados.",
    )
    identifier = spec.get("identificador", key)
    _require(identifier in frame.columns, f"{layer_id}: falta la columna {identifier}.")

    frame = frame.sort_values(key, kind="stable")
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

    projected = geoms.to_crs(TARGET_CRS)  # pyproj, siempre lon/lat
    rounded: list[BaseGeometry] = []
    repairs: list[EspandRepair] = []
    for original, geom, name in zip(geoms, projected, frame[identifier], strict=True):
        candidate = _round(geom)
        if candidate.is_empty or not candidate.is_valid:
            candidate, repair = _repair(
                layer_id, f"{identifier}={name}", original, candidate
            )
            repairs.append(repair)
        else:
            # Ida y vuelta de CRS frente al origen, vértice a vértice (metros).
            back = gpd.GeoSeries([candidate], crs=TARGET_CRS).to_crs(SOURCE_CRS)
            deviation = shapely.hausdorff_distance(original, back.iloc[0])
            _require(
                bool(np.isfinite(deviation)) and deviation <= ROUNDTRIP_TOLERANCE_M,
                f"{layer_id}: la ida y vuelta de CRS de {identifier}={name} se "
                f"desvía {deviation:.3f} m (máximo {ROUNDTRIP_TOLERANCE_M} m).",
            )
        rounded.append(candidate)

    attributes = frame.drop(columns=[frame.geometry.name])
    columns = [str(c) for c in attributes.columns]
    values = {
        name: [_json_value(v) for v in attributes.iloc[:, i].tolist()]
        for i, name in enumerate(columns)
    }
    lines: list[str] = []
    for position, geom in enumerate(rounded):
        feature = {
            "geometry": mapping(geom),
            "properties": {name: values[name][position] for name in columns},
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
    stats: dict[str, Any] = {
        "entidades": len(rounded),
        "geometria": sorted({g.geom_type for g in rounded}),
        "bbox": _bounds(rounded),  # el índice usa 6 decimales
    }
    return text.encode("utf-8"), stats, repairs


def merge_index_espand(
    index: dict[str, Any], dataset: dict[str, Any]
) -> dict[str, Any]:
    """Fusiona el dataset ESPAND en el índice; los temas no se modifican."""
    _require(
        isinstance(index.get("temas"), list)
        and isinstance(index.get("datasets"), list),
        "index.json no tiene la estructura esperada (temas y datasets).",
    )
    missing = sorted(set(dataset["temas"]) - {t["id"] for t in index["temas"]})
    _require(not missing, f"Temas inexistentes en index.json: {missing}.")
    merged = dict(index)
    merged["datasets"] = _replace_or_append(index["datasets"], dataset)
    return merged


def run_espand_publication(config: EspandConfig) -> EspandResult:
    catalog = _read_json(config.catalog, "la lista curada de ESPAND")
    index = _read_json(config.index_path, "index.json")
    index_crlf = b"\r\n" in config.index_path.read_bytes()
    _validate_catalog(catalog)

    source = catalog["fuente"]
    spec_ds = catalog["dataset"]
    dataset_id = spec_ds["id"]
    version = pipeline_version()
    result = EspandResult()
    resources: list[dict[str, Any]] = []
    for spec in catalog["capas"]:
        frame = _read_shapefile(config.source_dir, spec)
        content, stats, repairs = convert_layer(spec, frame)
        rid = spec["id"]
        relative = f"espand/{dataset_id}/{rid}.geojson"
        column = spec["filtro"]["columna"]
        criterion = (
            f"{column} empieza por {spec['filtro']['prefijo']}"
            if "prefijo" in spec["filtro"]
            else f"{column} = {spec['filtro']['valor']}"
        )
        transformations = [
            f"Selección del municipio de Córdoba ({criterion}): "
            f"{stats['entidades']} de {spec['entidades_origen']} entidades.",
            "Reproyección de EPSG:25830 (ETRS89 / UTM 30N) a EPSG:4326 (WGS84), "
            f"con {DECIMALS} decimales y polígonos con orientación RFC 7946.",
        ]
        if repairs:
            transformations.append(
                f"{len(repairs)} geometrías reparadas con make_valid tras el "
                f"redondeo ({', '.join(r.identifier for r in repairs)})."
            )
        transformations.append(
            "Atributos del origen conservados sin cambios; valores nulos como null. "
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
        resources.append(resource)
        result.layers.append(
            EspandLayer(
                resource, relative, content, int(spec["entidades_origen"]), repairs
            )
        )

    dataset = {
        "id": dataset_id,
        "titulo": spec_ds["titulo"],
        "descripcion": spec_ds["descripcion"],
        "temas": list(spec_ds["temas"]),
        "productor": source["productor"],
        "ambito": list(source["ambito"]),
        "actualizado": source["actualizado"],
        "licencia": {
            "id": LICENSE_ID,
            "nombre": LICENSE_NAME,
            "url": source["licencia"]["url"],
        },
        "atribucion": source["atribucion"],
        "fuente_url": source["fuente_url"],
        "formato": "GeoJSON",
        "color": spec_ds["color"],
        "recursos": resources,
    }
    result.index = merge_index_espand(index, dataset)

    # Escritura: solo tras validar todo. El índice se sustituye el último.
    for layer in result.layers:
        _atomic_write_bytes(config.public_dir / layer.relative_path, layer.content)
    _atomic_write_bytes(config.index_path, _index_bytes(result.index, index_crlf))
    return result
