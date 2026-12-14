"""Pipeline del piloto LOD1 del Distrito Noroeste, con el edificio como unidad."""

from __future__ import annotations

import hashlib
import json
import math
import re
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, cast

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely
from pyproj import Transformer
from shapely.geometry import shape
from shapely.geometry.base import BaseGeometry

PIPELINE_VERSION = "0.3.0"
SOURCE_CRS = "EPSG:25830"
WEB_CRS = "EPSG:4326"
MIN_AREA_M2 = 0.01
ALTIMETRY_TOLERANCE_M = 0.01
COORDINATE_DECIMALS = 6

PART_REQUIRED_COLUMNS = (
    "gml_id",
    "localId",
    "namespace",
    "catastro_ref",
    "height_m",
    "base_z",
    "top_z",
    "height_quality",
    "base_z_quality",
    "numberOfFloorsAboveGround",
)

BUILDING_REQUIRED_COLUMNS = (
    "gml_id",
    "localId",
    "reference",
    "currentUse",
    "conditionOfConstruction",
    "numberOfBuildingUnits",
    "numberOfDwellings",
    "value",
    "beginLifespanVersion",
    "sedecatastro_url",
    "facade_image_url",
)

ISO_DATE_PREFIX = re.compile(r"^\d{4}-\d{2}-\d{2}")

BOUNDARY_PROPERTIES = (
    "name",
    "kind",
    "note",
    "derivation",
    "consulted_source",
    "consulted_at",
    "consulted_license",
)

PART_EXCLUSION_REASONS = (
    "missing_height",
    "missing_base_z",
    "missing_top_z",
    "invalid_height",
    "invalid_base_z",
    "invalid_top_z",
    "inconsistent_altimetry",
    "invalid_geometry",
    "degenerate_area",
)

BUILDING_EXCLUSION_REASONS = ("no_parts", "no_eligible_part")

USE_LABELS = {
    "residential": "Residencial",
    "agriculture": "Agrícola",
    "industrial": "Industrial",
    "office": "Oficinas",
    "retail": "Comercio",
    "public_services": "Servicios públicos",
    "unknown": "Sin uso declarado",
}

USE_CODES = {
    "1_residential": "residential",
    "2_agriculture": "agriculture",
    "3_industrial": "industrial",
    "4_1_office": "office",
    "4_2_retail": "retail",
    "4_3_publicServices": "public_services",
}

CONDITION_CODES = {
    "functional": "functional",
    "declined": "declined",
    "ruin": "ruin",
}


class PilotError(RuntimeError):
    """Error de contrato o de datos que impide generar el piloto."""


@dataclass(frozen=True)
class PilotSummary:
    buildings_candidates: int
    buildings_eligible: int
    buildings_excluded: int
    parts_total: int
    parts_eligible: int
    part_exclusions: dict[str, int]
    building_exclusions: dict[str, int]
    uses: dict[str, int]
    geojson_path: Path
    manifest_path: Path
    gpkg_path: Path
    geojson_bytes: int
    content_sha256: str
    source_sha256: str
    buildings_sha256: str


@dataclass
class BuildingAggregate:
    """Altimetría agregada de las partes elegibles de un edificio."""

    base_z: float
    top_z: float
    floors: int | None
    parts_eligible: int
    parts_low_quality: int
    height_quality: str

    @property
    def height(self) -> float:
        return self.top_z - self.base_z


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def is_missing(value: object) -> bool:
    if value is None:
        return True
    try:
        return bool(pd.isna(cast(Any, value)))
    except (TypeError, ValueError):
        return False


def reproject(geometry: BaseGeometry, transformer: Transformer) -> BaseGeometry:
    def project(coordinates: Any) -> Any:
        x, y = transformer.transform(coordinates[:, 0], coordinates[:, 1])
        return np.column_stack([x, y])

    return shapely.transform(geometry, project, include_z=False)


def load_boundary(path: Path) -> tuple[BaseGeometry, dict[str, str]]:
    if not path.is_file():
        raise PilotError(f"No existe el polígono de ámbito: {path}")

    boundary_gdf = gpd.read_file(path)
    if boundary_gdf.empty:
        raise PilotError(f"El polígono de ámbito está vacío: {path}")
    if len(boundary_gdf) != 1:
        raise PilotError(
            "El polígono de ámbito debe contener una sola geometría; contiene "
            f"{len(boundary_gdf)}."
        )
    if boundary_gdf.crs is None:
        raise PilotError("El polígono de ámbito no declara CRS.")

    geometry = boundary_gdf.geometry.iloc[0]
    if geometry is None or geometry.is_empty or geometry.geom_type != "Polygon":
        raise PilotError(
            "El polígono de ámbito debe ser una geometría Polygon no vacía."
        )
    if not geometry.is_valid:
        raise PilotError("El polígono de ámbito no es una geometría válida.")

    if boundary_gdf.crs.to_epsg() != 4326:
        transformer = Transformer.from_crs(boundary_gdf.crs, WEB_CRS, always_xy=True)
        geometry = reproject(geometry, transformer)

    if geometry.is_empty or geometry.geom_type != "Polygon" or not geometry.is_valid:
        raise PilotError("El polígono de ámbito no es un Polygon válido en EPSG:4326.")

    to_source = Transformer.from_crs(WEB_CRS, SOURCE_CRS, always_xy=True)
    projected = reproject(geometry, to_source)
    if projected.is_empty or projected.geom_type != "Polygon" or not projected.is_valid:
        raise PilotError("El polígono de ámbito no se pudo proyectar a EPSG:25830.")

    row = boundary_gdf.iloc[0]
    properties = {
        key: str(row[key])
        for key in BOUNDARY_PROPERTIES
        if key in boundary_gdf.columns and not is_missing(row[key])
    }
    return projected, properties


def _validate_crs(frame: gpd.GeoDataFrame, label: str) -> None:
    if frame.crs is None or frame.crs.to_epsg() != 25830:
        declared = frame.crs.to_string() if frame.crs is not None else "sin CRS"
        raise PilotError(f"{label} debe estar en EPSG:25830; declara {declared}.")
    if frame.crs.is_geographic:
        raise PilotError(f"{label} debe usar un CRS proyectado en metros.")


def _validate_columns(
    frame: gpd.GeoDataFrame, required: tuple[str, ...], label: str
) -> None:
    missing_columns = [column for column in required if column not in frame.columns]
    if missing_columns:
        raise PilotError(
            f"Faltan columnas obligatorias en {label}: "
            + ", ".join(sorted(missing_columns))
        )


def validate_parts(source: gpd.GeoDataFrame) -> None:
    if source.empty:
        raise PilotError("La capa de partes de edificio está vacía.")
    _validate_crs(source, "La capa de partes de edificio")
    _validate_columns(source, PART_REQUIRED_COLUMNS, "la capa de partes de edificio")

    geometry_types = set(source.geometry.geom_type.dropna().unique())
    if geometry_types != {"Polygon"}:
        raise PilotError(
            "La capa de partes debe contener solo geometrías Polygon; encontradas: "
            + ", ".join(sorted(str(value) for value in geometry_types))
        )
    if source.geometry.is_empty.any():
        raise PilotError("La capa de partes contiene geometrías vacías.")
    if bool(source.geometry.has_z.any()):
        raise PilotError("La capa de partes contiene geometrías con coordenada Z.")

    for column in ("gml_id", "localId"):
        if source[column].isna().any():
            raise PilotError(f"La columna {column} de las partes contiene nulos.")
        if source[column].duplicated().any():
            raise PilotError(f"La columna {column} de las partes contiene duplicados.")


def validate_buildings(source: gpd.GeoDataFrame) -> None:
    if source.empty:
        raise PilotError("La capa de edificios está vacía.")
    _validate_crs(source, "La capa de edificios")
    _validate_columns(source, BUILDING_REQUIRED_COLUMNS, "la capa de edificios")

    geometry_types = set(source.geometry.geom_type.dropna().unique())
    unexpected = geometry_types - {"Polygon", "MultiPolygon"}
    if unexpected:
        raise PilotError(
            "La capa de edificios debe contener Polygon o MultiPolygon; encontradas: "
            + ", ".join(sorted(str(value) for value in unexpected))
        )
    if source.geometry.is_empty.any():
        raise PilotError("La capa de edificios contiene geometrías vacías.")
    if bool(source.geometry.has_z.any()):
        raise PilotError("La capa de edificios contiene geometrías con coordenada Z.")

    for column in ("gml_id", "localId"):
        if source[column].isna().any():
            raise PilotError(f"La columna {column} de los edificios contiene nulos.")
        if source[column].duplicated().any():
            raise PilotError(
                f"La columna {column} de los edificios contiene duplicados."
            )


def exclusion_reason(
    *,
    height_m: object,
    base_z: object,
    top_z: object,
    geometry: BaseGeometry | None,
) -> str | None:
    if is_missing(height_m):
        return "missing_height"
    if is_missing(base_z):
        return "missing_base_z"
    if is_missing(top_z):
        return "missing_top_z"

    height = cast(float, height_m)
    base = cast(float, base_z)
    top = cast(float, top_z)

    if not math.isfinite(height) or height <= 0:
        return "invalid_height"
    if not math.isfinite(base):
        return "invalid_base_z"
    if not math.isfinite(top):
        return "invalid_top_z"
    if top <= base or abs(top - (base + height)) > ALTIMETRY_TOLERANCE_M:
        return "inconsistent_altimetry"
    if (
        geometry is None
        or geometry.is_empty
        or not geometry.is_valid
        or geometry.geom_type != "Polygon"
    ):
        return "invalid_geometry"
    if geometry.area < MIN_AREA_M2:
        return "degenerate_area"
    return None


def normalize_use(value: object) -> str:
    if is_missing(value):
        return "unknown"
    return USE_CODES.get(str(value), "unknown")


def normalize_condition(value: object) -> str:
    if is_missing(value):
        return "unknown"
    return CONDITION_CODES.get(str(value), "unknown")


def geometry_hash(geometry: BaseGeometry) -> str:
    normalized = shapely.normalize(geometry)
    payload = bytes(shapely.to_wkb(normalized, byte_order=1, include_srid=False))
    return hashlib.sha256(payload).hexdigest()


def read_source(path: Path, layer: str, label: str) -> gpd.GeoDataFrame:
    if not path.is_file():
        raise PilotError(f"No existe {label}: {path}")
    try:
        source = gpd.read_file(path, layer=layer)
    except Exception as exc:  # noqa: BLE001 - se traduce a un error de contrato
        raise PilotError(f"No se pudo leer la capa {layer} de {path}: {exc}") from exc
    return source


def _round_position(position: Any) -> list[float]:
    values = list(position)
    return [
        round(float(values[0]), COORDINATE_DECIMALS),
        round(float(values[1]), COORDINATE_DECIMALS),
    ]


def _ring(ring: Any) -> list[list[float]]:
    return [_round_position(position) for position in ring.coords]


def geometry_to_geojson(geometry: BaseGeometry) -> dict[str, Any]:
    if geometry.geom_type == "MultiPolygon":
        polygons = list(geometry.geoms)
        if len(polygons) == 1:
            geometry = polygons[0]
        else:
            return {
                "type": "MultiPolygon",
                "coordinates": [
                    [
                        _ring(polygon.exterior),
                        *[_ring(interior) for interior in polygon.interiors],
                    ]
                    for polygon in polygons
                ],
            }
    if geometry.geom_type == "Polygon":
        return {
            "type": "Polygon",
            "coordinates": [
                _ring(geometry.exterior),
                *[_ring(interior) for interior in geometry.interiors],
            ],
        }
    raise PilotError(f"Geometría no publicable: {geometry.geom_type}.")


def _round_number(value: object, digits: int) -> float | None:
    if is_missing(value):
        return None
    return round(float(cast(float, value)), digits)


def _int_or_none(value: object) -> int | None:
    if is_missing(value):
        return None
    return int(cast(float, value))


def _text(value: object) -> str | None:
    if is_missing(value):
        return None
    return str(value)


def _iso_date(value: object) -> str | None:
    """Fecha ISO (YYYY-MM-DD) a partir del valor GML, o None si no es válida."""
    text = _text(value)
    if text is None or not ISO_DATE_PREFIX.match(text):
        return None
    return text[:10]


def _http_url(value: object) -> str | None:
    """URL http(s) publicable, o None si falta o no es un enlace web."""
    text = _text(value)
    if text is None:
        return None
    text = text.strip()
    if not (text.startswith("https://") or text.startswith("http://")):
        return None
    return text


def aggregate_parts(parts: gpd.GeoDataFrame) -> dict[str, BuildingAggregate]:
    aggregates: dict[str, BuildingAggregate] = {}
    eligible = parts[parts["lod1_status"] == "eligible"]
    for row in eligible.itertuples(index=False):
        reference = str(row.catastro_ref)
        base_z = float(cast(float, row.base_z))
        top_z = float(cast(float, row.top_z))
        floors = _int_or_none(row.numberOfFloorsAboveGround)
        low_quality = 1 if str(row.height_quality) == "baja" else 0

        current = aggregates.get(reference)
        if current is None:
            aggregates[reference] = BuildingAggregate(
                base_z=base_z,
                top_z=top_z,
                floors=floors,
                parts_eligible=1,
                parts_low_quality=low_quality,
                height_quality="baja" if low_quality else "suficiente",
            )
            continue

        current.base_z = min(current.base_z, base_z)
        current.top_z = max(current.top_z, top_z)
        current.parts_eligible += 1
        current.parts_low_quality += low_quality
        if floors is not None:
            current.floors = (
                floors if current.floors is None else max(current.floors, floors)
            )
        if current.parts_low_quality:
            current.height_quality = "baja"
    return aggregates


def _building_properties(
    row: Any, aggregate: BuildingAggregate, footprint_m2: float
) -> dict[str, Any]:
    use = normalize_use(row.currentUse)
    volume_m3 = footprint_m2 * aggregate.height
    return {
        "building_id": str(row.localId),
        "gml_id": str(row.gml_id),
        "use": use,
        "use_label": USE_LABELS[use],
        "condition": normalize_condition(row.conditionOfConstruction),
        "floors": aggregate.floors,
        "height_m": round(aggregate.height, 2),
        "base_z": round(aggregate.base_z, 3),
        "top_z": round(aggregate.top_z, 3),
        "height_quality": aggregate.height_quality,
        "footprint_m2": round(footprint_m2, 1),
        "gross_area_m2": _round_number(row.value, 1),
        "dwellings": _int_or_none(row.numberOfDwellings),
        "units": _int_or_none(row.numberOfBuildingUnits),
        "parts": aggregate.parts_eligible,
        "volume_m3": round(volume_m3, 1),
        "edit_date": _iso_date(row.beginLifespanVersion),
        "cadastre_url": _http_url(row.sedecatastro_url),
        "facade_image_url": _http_url(row.facade_image_url),
    }


def build_features(buildings: gpd.GeoDataFrame) -> tuple[dict[str, Any], bytes]:
    web = buildings.to_crs(WEB_CRS)
    property_names = (
        "building_id",
        "gml_id",
        "use",
        "use_label",
        "condition",
        "floors",
        "height_m",
        "base_z",
        "top_z",
        "height_quality",
        "footprint_m2",
        "gross_area_m2",
        "dwellings",
        "units",
        "parts",
        "volume_m3",
        "edit_date",
        "cadastre_url",
        "facade_image_url",
    )
    features: list[dict[str, Any]] = []
    for row in web.itertuples(index=False):
        properties = {name: getattr(row, name) for name in property_names}
        features.append(
            {
                "type": "Feature",
                "properties": properties,
                "geometry": geometry_to_geojson(cast(BaseGeometry, row.geometry)),
            }
        )

    collection: dict[str, Any] = {"type": "FeatureCollection", "features": features}
    content = json.dumps(collection, ensure_ascii=False, separators=(",", ":")) + "\n"
    return collection, content.encode("utf-8")


def _write_bytes(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_bytes(content)
    temporary.replace(path)


def _write_gpkg(layers: dict[str, gpd.GeoDataFrame], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        path.unlink()
    first = True
    for name, frame in layers.items():
        if frame.empty:
            continue
        frame.to_file(path, layer=name, driver="GPKG", mode="w" if first else "a")
        first = False


def _now_iso() -> str:
    return datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def build_pilot(
    *,
    parts_path: Path,
    parts_layer: str,
    buildings_path: Path,
    buildings_layer: str,
    boundary_path: Path,
    output_dir: Path,
    public_dir: Path,
    dataset_name: str = "noroeste",
) -> PilotSummary:
    parts_path = parts_path.resolve()
    buildings_path = buildings_path.resolve()
    boundary_path = boundary_path.resolve()
    output_dir = output_dir.resolve()
    public_dir = public_dir.resolve()

    parts_sha256 = sha256_file(parts_path)
    buildings_sha256 = sha256_file(buildings_path)
    boundary, boundary_properties = load_boundary(boundary_path)

    parts = read_source(parts_path, parts_layer, "la capa de partes de edificio")
    validate_parts(parts)
    buildings = read_source(buildings_path, buildings_layer, "la capa de edificios")
    validate_buildings(buildings)

    candidates = buildings[buildings.geometry.centroid.within(boundary)].copy()
    if candidates.empty:
        raise PilotError(
            "Ningún edificio del insumo tiene su centroide dentro del "
            "polígono de ámbito."
        )

    part_rows = parts[parts["catastro_ref"].isin(set(candidates["localId"]))].copy()
    reasons = [
        exclusion_reason(
            height_m=row.height_m,
            base_z=row.base_z,
            top_z=row.top_z,
            geometry=row.geometry,
        )
        for row in part_rows.itertuples(index=False)
    ]
    part_rows["lod1_reason"] = pd.Series(reasons, index=part_rows.index, dtype="object")
    part_rows["lod1_status"] = [
        "excluded" if reason else "eligible" for reason in reasons
    ]
    part_rows["geometry_hash"] = [
        geometry_hash(geometry) for geometry in part_rows.geometry
    ]

    aggregates = aggregate_parts(part_rows)
    buildings_with_parts = set(part_rows["catastro_ref"])
    generated_at = _now_iso()

    eligible_rows: list[dict[str, Any]] = []
    eligible_geometries: list[BaseGeometry] = []
    excluded_rows: list[dict[str, Any]] = []
    excluded_geometries: list[BaseGeometry] = []
    building_exclusions: dict[str, int] = {
        reason: 0 for reason in BUILDING_EXCLUSION_REASONS
    }

    for row in candidates.itertuples(index=False):
        reference = str(row.localId)
        aggregate = aggregates.get(reference)
        if aggregate is None:
            reason = (
                "no_parts"
                if reference not in buildings_with_parts
                else "no_eligible_part"
            )
            building_exclusions[reason] += 1
            excluded_rows.append(
                {
                    "building_id": reference,
                    "gml_id": str(row.gml_id),
                    "use": normalize_use(row.currentUse),
                    "condition": normalize_condition(row.conditionOfConstruction),
                    "lod1_status": "excluded",
                    "lod1_reason": reason,
                    "parts": 0,
                }
            )
            excluded_geometries.append(cast(BaseGeometry, row.geometry))
            continue

        geometry = cast(BaseGeometry, row.geometry)
        footprint_m2 = float(geometry.area)
        properties = _building_properties(row, aggregate, footprint_m2)
        eligible_rows.append(
            {
                **properties,
                "area_m2": footprint_m2,
                "ring_count": sum(
                    len(polygon.interiors)
                    for polygon in (
                        geometry.geoms
                        if geometry.geom_type == "MultiPolygon"
                        else [geometry]
                    )
                ),
                "vertex_count": int(shapely.get_num_coordinates(geometry)),
                "geometry_hash": geometry_hash(geometry),
                "pipeline_version": PIPELINE_VERSION,
                "generated_at": generated_at,
                "source_sha256": parts_sha256,
                "buildings_sha256": buildings_sha256,
            }
        )
        eligible_geometries.append(geometry)

    part_exclusions = {
        reason: reasons.count(reason)
        for reason in PART_EXCLUSION_REASONS
        if reasons.count(reason)
    }
    building_exclusions = {
        reason: count for reason, count in building_exclusions.items() if count
    }

    eligible = gpd.GeoDataFrame(
        eligible_rows, geometry=eligible_geometries, crs=SOURCE_CRS
    ).sort_values("building_id", kind="stable")
    eligible = eligible.reset_index(drop=True)

    excluded = gpd.GeoDataFrame(
        excluded_rows, geometry=excluded_geometries, crs=SOURCE_CRS
    ).sort_values("building_id", kind="stable")
    excluded = excluded.reset_index(drop=True)

    parts = part_rows.sort_values("gml_id", kind="stable").reset_index(drop=True)
    parts["pipeline_version"] = PIPELINE_VERSION
    parts["generated_at"] = generated_at
    parts["source_sha256"] = parts_sha256

    parts_eligible = int((parts["lod1_status"] == "eligible").sum())
    uses: dict[str, int] = {}
    for use in eligible["use"]:
        uses[str(use)] = uses.get(str(use), 0) + 1

    collection, content = build_features(eligible)
    content_sha256 = hashlib.sha256(content).hexdigest()
    geojson_path = public_dir / f"{dataset_name}.geojson"
    manifest_path = public_dir / f"{dataset_name}.manifest.json"
    gpkg_path = output_dir / f"lod1_{dataset_name}_piloto.gpkg"

    _write_gpkg(
        {
            "lod1_buildings": eligible,
            "lod1_buildings_excluded": excluded,
            "lod1_parts": parts,
        },
        gpkg_path,
    )
    _write_bytes(geojson_path, content)

    manifest: dict[str, Any] = {
        "dataset": f"lod1-{dataset_name}-piloto",
        "feature": "lod1-noroeste-piloto",
        "issue": 126,
        "pipeline_version": PIPELINE_VERSION,
        "unit": "building",
        "generated_at": generated_at,
        "sources": {
            "parts": {
                "file": str(parts_path),
                "layer": parts_layer,
                "sha256": parts_sha256,
                "features": int(len(parts)),
            },
            "buildings": {
                "file": str(buildings_path),
                "layer": buildings_layer,
                "sha256": buildings_sha256,
                "features": int(len(buildings)),
            },
        },
        "boundary": {
            **boundary_properties,
            "crs": WEB_CRS,
            "projected_crs": SOURCE_CRS,
            "clip_rule": "building_centroid_within_boundary",
            "area_m2": round(boundary.area, 1),
            "vertex_count": int(shapely.get_num_coordinates(boundary)),
        },
        "counts": {
            "buildings": {
                "candidates": int(len(candidates)),
                "eligible": int(len(eligible)),
                "excluded": int(len(excluded)),
            },
            "parts": {
                "linked": int(len(parts)),
                "eligible": parts_eligible,
                "excluded": int(len(parts) - parts_eligible),
            },
        },
        "exclusions": {
            "buildings": building_exclusions,
            "parts": part_exclusions,
        },
        "uses": {
            "counts": uses,
            "labels": {use: USE_LABELS[use] for use in uses},
        },
        "crs": {
            "source": SOURCE_CRS,
            "web": WEB_CRS,
            "vertical": "not_declared",
        },
        "vertical_datum_status": "unverified",
        "license_status": "pending",
        "attribution": (
            "Building y BuildingPart de la Dirección General del Catastro; cotas "
            "derivadas de MDT02 (IGN/CNIG); ortofotografía PNOA (IGN, CC BY 4.0). "
            "Condiciones de reutilización del derivado pendientes de registro."
        ),
        "extrusion": {
            "method": "relative_from_map_plane",
            "field": "height_m",
            "note": (
                "La huella del edificio se extruye desde el plano del mapa con la "
                "altura agregada de sus partes (top_z máximo menos base_z mínimo). "
                "base_z y top_z se publican como atributos y no se declara "
                "corrección vertical."
            ),
        },
        "files": {
            "geojson": {
                "path": geojson_path.name,
                "features": int(len(collection["features"])),
                "bytes": len(content),
                "sha256": content_sha256,
            },
            "gpkg": {
                "path": str(gpkg_path),
                "layers": [
                    "lod1_buildings",
                    "lod1_buildings_excluded",
                    "lod1_parts",
                ],
            },
        },
        "limitations": [
            "Delimitación manual de trabajo; no es el límite administrativo oficial.",
            "Datum vertical no verificado; no se combina con PNOA 3D Tiles.",
            "Un volumen por edificio: la huella es la del Catastro y la altura es la "
            "envolvente de sus partes, sin modelar cubiertas ni cuerpos interiores.",
            "Volumetría aproximada basada en altura derivada de MDS y cota MDT02.",
            "Licencias de Catastro, MDT02 y PNOA pendientes de registro antes "
            "de publicar.",
        ],
    }
    manifest_content = (
        json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    ).encode("utf-8")
    _write_bytes(manifest_path, manifest_content)

    if sha256_file(parts_path) != parts_sha256:
        raise PilotError("El insumo de partes cambió durante la ejecución.")
    if sha256_file(buildings_path) != buildings_sha256:
        raise PilotError("El insumo de edificios cambió durante la ejecución.")

    return PilotSummary(
        buildings_candidates=int(len(candidates)),
        buildings_eligible=int(len(eligible)),
        buildings_excluded=int(len(excluded)),
        parts_total=int(len(parts)),
        parts_eligible=parts_eligible,
        part_exclusions=part_exclusions,
        building_exclusions=building_exclusions,
        uses=uses,
        geojson_path=geojson_path,
        manifest_path=manifest_path,
        gpkg_path=gpkg_path,
        geojson_bytes=len(content),
        content_sha256=content_sha256,
        source_sha256=parts_sha256,
        buildings_sha256=buildings_sha256,
    )


def boundary_from_geojson(payload: dict[str, Any]) -> BaseGeometry:
    """Utilidad de pruebas y validación: interpreta un GeoJSON de ámbito."""
    geometry = shape(payload)
    if not isinstance(geometry, BaseGeometry):
        raise PilotError("El GeoJSON no contiene una geometría válida.")
    return geometry
