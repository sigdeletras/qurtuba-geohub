"""Pipeline del piloto LOD1 del Distrito Noroeste."""

from __future__ import annotations

import hashlib
import json
import math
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

PIPELINE_VERSION = "0.1.0"
SOURCE_CRS = "EPSG:25830"
WEB_CRS = "EPSG:4326"
MIN_AREA_M2 = 0.01
TINY_AREA_M2 = 1.0
LARGE_AREA_M2 = 50_000.0
ALTIMETRY_TOLERANCE_M = 0.01
COORDINATE_DECIMALS = 6

REQUIRED_COLUMNS = (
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

BOUNDARY_PROPERTIES = (
    "name",
    "kind",
    "note",
    "derivation",
    "consulted_source",
    "consulted_at",
    "consulted_license",
)

EXCLUSION_REASONS = (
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


class PilotError(RuntimeError):
    """Error de contrato o de datos que impide generar el piloto."""


@dataclass(frozen=True)
class PilotSummary:
    candidates: int
    eligible: int
    excluded: int
    exclusion_counts: dict[str, int]
    geojson_path: Path
    manifest_path: Path
    gpkg_path: Path
    geojson_bytes: int
    content_sha256: str
    source_sha256: str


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


def validate_source(source: gpd.GeoDataFrame) -> None:
    if source.empty:
        raise PilotError("La capa de entrada está vacía.")
    if source.crs is None or source.crs.to_epsg() != 25830:
        declared = source.crs.to_string() if source.crs is not None else "sin CRS"
        raise PilotError(f"La capa debe estar en EPSG:25830; declara {declared}.")
    if source.crs.is_geographic:
        raise PilotError("La capa debe usar un CRS proyectado en metros.")

    missing_columns = [
        column for column in REQUIRED_COLUMNS if column not in source.columns
    ]
    if missing_columns:
        raise PilotError(
            "Faltan columnas obligatorias: " + ", ".join(sorted(missing_columns))
        )

    geometry_types = set(source.geometry.geom_type.dropna().unique())
    if geometry_types != {"Polygon"}:
        raise PilotError(
            "La capa debe contener solo geometrías Polygon; encontradas: "
            + ", ".join(sorted(str(value) for value in geometry_types))
        )
    if source.geometry.is_empty.any():
        raise PilotError("La capa contiene geometrías vacías.")
    if bool(source.geometry.has_z.any()):
        raise PilotError("La capa contiene geometrías con coordenada Z.")

    for column in ("gml_id", "localId"):
        if source[column].isna().any():
            raise PilotError(f"La columna {column} contiene valores nulos.")
        if source[column].duplicated().any():
            raise PilotError(
                f"La columna {column} contiene identificadores duplicados."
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


def geometry_hash(geometry: BaseGeometry) -> str:
    normalized = shapely.normalize(geometry)
    payload = shapely.to_wkb(normalized, byte_order=1, include_srid=False)
    return hashlib.sha256(payload).hexdigest()


def read_source(input_path: Path, layer: str) -> gpd.GeoDataFrame:
    if not input_path.is_file():
        raise PilotError(f"No existe el insumo: {input_path}")
    try:
        source = gpd.read_file(input_path, layer=layer)
    except Exception as exc:  # noqa: BLE001 - se traduce a un error de contrato
        raise PilotError(
            f"No se pudo leer la capa {layer} de {input_path}: {exc}"
        ) from exc
    return source


def _round_position(position: Any) -> list[float]:
    values = list(position)
    return [
        round(float(values[0]), COORDINATE_DECIMALS),
        round(float(values[1]), COORDINATE_DECIMALS),
    ]


def geometry_to_geojson(geometry: BaseGeometry) -> dict[str, Any]:
    rings = [geometry.exterior, *list(geometry.interiors)]
    return {
        "type": "Polygon",
        "coordinates": [
            [_round_position(position) for position in ring.coords] for ring in rings
        ],
    }


def _round_number(value: object, digits: int) -> float | None:
    if is_missing(value):
        return None
    return round(float(cast(float, value)), digits)


def _text(value: object) -> str | None:
    if is_missing(value):
        return None
    return str(value)


def build_features(eligible: gpd.GeoDataFrame) -> tuple[dict[str, Any], bytes]:
    web = eligible.to_crs(WEB_CRS)
    features: list[dict[str, Any]] = []
    for row in web.itertuples(index=False):
        floors = (
            None
            if is_missing(row.numberOfFloorsAboveGround)
            else int(cast(float, row.numberOfFloorsAboveGround))
        )
        properties = {
            "gml_id": str(row.gml_id),
            "catastro_ref": _text(row.catastro_ref),
            "height_m": _round_number(row.height_m, 2),
            "base_z": _round_number(row.base_z, 3),
            "top_z": _round_number(row.top_z, 3),
            "height_quality": _text(row.height_quality),
            "floors": floors,
            "area_m2": _round_number(row.area_m2, 1),
            "volume_m3": _round_number(row.volume_m3, 1),
        }
        features.append(
            {
                "type": "Feature",
                "properties": properties,
                "geometry": geometry_to_geojson(cast(BaseGeometry, row.geometry)),
            }
        )

    collection = {"type": "FeatureCollection", "features": features}
    content = json.dumps(collection, ensure_ascii=False, separators=(",", ":")) + "\n"
    return collection, content.encode("utf-8")


def _write_bytes(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_bytes(content)
    temporary.replace(path)


def _write_gpkg(
    eligible: gpd.GeoDataFrame, excluded: gpd.GeoDataFrame, path: Path
) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        path.unlink()
    eligible.to_file(path, layer="lod1_pilot", driver="GPKG")
    excluded.to_file(path, layer="lod1_pilot_excluded", driver="GPKG", mode="a")


def _now_iso() -> str:
    return datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def build_pilot(
    *,
    input_path: Path,
    layer: str,
    boundary_path: Path,
    output_dir: Path,
    public_dir: Path,
    dataset_name: str = "noroeste",
) -> PilotSummary:
    input_path = input_path.resolve()
    boundary_path = boundary_path.resolve()
    output_dir = output_dir.resolve()
    public_dir = public_dir.resolve()

    source_sha256 = sha256_file(input_path)
    boundary, boundary_properties = load_boundary(boundary_path)
    source = read_source(input_path, layer)
    validate_source(source)

    candidates = source[source.geometry.centroid.within(boundary)].copy()
    if candidates.empty:
        raise PilotError(
            "Ningún elemento del insumo tiene su centroide dentro del polígono de "
            "ámbito."
        )

    areas = candidates.geometry.area
    candidates["area_m2"] = areas.astype(float)
    candidates["ring_count"] = [
        len(geometry.interiors) for geometry in candidates.geometry
    ]
    candidates["vertex_count"] = [
        int(shapely.get_num_coordinates(geometry)) for geometry in candidates.geometry
    ]
    candidates["is_tiny_area"] = (areas < TINY_AREA_M2).astype(int)
    candidates["is_large_area"] = (areas > LARGE_AREA_M2).astype(int)
    candidates["geometry_hash"] = [
        geometry_hash(geometry) for geometry in candidates.geometry
    ]

    reasons = [
        exclusion_reason(
            height_m=row.height_m,
            base_z=row.base_z,
            top_z=row.top_z,
            geometry=row.geometry,
        )
        for row in candidates.itertuples(index=False)
    ]
    candidates["lod1_reason"] = pd.Series(
        reasons, index=candidates.index, dtype="object"
    )
    candidates["lod1_status"] = [
        "excluded" if reason else "eligible" for reason in reasons
    ]

    duplicate_counts = candidates["geometry_hash"].value_counts()
    candidates["duplicate_count"] = (
        candidates["geometry_hash"].map(duplicate_counts).astype(int)
    )

    eligible = candidates[candidates["lod1_status"] == "eligible"].copy()
    excluded = candidates[candidates["lod1_status"] == "excluded"].copy()
    eligible["volume_m3"] = eligible["area_m2"] * eligible["height_m"].astype(float)
    excluded["volume_m3"] = float("nan")

    generated_at = _now_iso()
    for frame in (eligible, excluded):
        frame["pipeline_version"] = PIPELINE_VERSION
        frame["generated_at"] = generated_at
        frame["source_sha256"] = source_sha256

    eligible = eligible.sort_values("gml_id", kind="stable").reset_index(drop=True)
    excluded = excluded.sort_values("gml_id", kind="stable").reset_index(drop=True)

    exclusion_counts = {
        reason: reasons.count(reason)
        for reason in EXCLUSION_REASONS
        if reasons.count(reason)
    }

    collection, content = build_features(eligible)
    content_sha256 = hashlib.sha256(content).hexdigest()
    geojson_path = public_dir / f"{dataset_name}.geojson"
    manifest_path = public_dir / f"{dataset_name}.manifest.json"
    gpkg_path = output_dir / f"lod1_{dataset_name}_piloto.gpkg"

    _write_gpkg(eligible, excluded, gpkg_path)
    _write_bytes(geojson_path, content)

    manifest: dict[str, Any] = {
        "dataset": f"lod1-{dataset_name}-piloto",
        "feature": "lod1-noroeste-piloto",
        "issue": 126,
        "pipeline_version": PIPELINE_VERSION,
        "generated_at": generated_at,
        "source": {
            "file": str(input_path),
            "layer": layer,
            "sha256": source_sha256,
            "features": int(len(source)),
        },
        "boundary": {
            **boundary_properties,
            "crs": WEB_CRS,
            "projected_crs": SOURCE_CRS,
            "clip_rule": "centroid_within_boundary",
            "area_m2": round(boundary.area, 1),
            "vertex_count": int(shapely.get_num_coordinates(boundary)),
        },
        "counts": {
            "candidates": int(len(candidates)),
            "eligible": int(len(eligible)),
            "excluded": int(len(excluded)),
        },
        "exclusions": exclusion_counts,
        "crs": {
            "source": SOURCE_CRS,
            "web": WEB_CRS,
            "vertical": "not_declared",
        },
        "vertical_datum_status": "unverified",
        "license_status": "pending",
        "attribution": (
            "BuildingPart de Catastro y cotas derivadas de MDT02 (IGN/CNIG); "
            "ortofotografía PNOA (IGN, CC BY 4.0). Condiciones de reutilización "
            "del derivado pendientes de registro."
        ),
        "extrusion": {
            "method": "relative_from_map_plane",
            "field": "height_m",
            "note": (
                "base_z y top_z se publican como atributos. La vista 3D extruye "
                "desde el plano del mapa y no declara corrección vertical."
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
                "layers": ["lod1_pilot", "lod1_pilot_excluded"],
            },
        },
        "limitations": [
            "Delimitación manual de trabajo; no es el límite administrativo oficial.",
            "Datum vertical no verificado; no se combina con PNOA 3D Tiles.",
            "Volumetría aproximada basada en altura derivada de MDS y cota MDT02.",
            "Licencias de Catastro y MDT02 pendientes de registro antes de publicar.",
        ],
    }
    manifest_content = (
        json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    ).encode("utf-8")
    _write_bytes(manifest_path, manifest_content)

    if sha256_file(input_path) != source_sha256:
        raise PilotError(
            "El insumo cambió durante la ejecución; no se publica el resultado."
        )

    return PilotSummary(
        candidates=int(len(candidates)),
        eligible=int(len(eligible)),
        excluded=int(len(excluded)),
        exclusion_counts=exclusion_counts,
        geojson_path=geojson_path,
        manifest_path=manifest_path,
        gpkg_path=gpkg_path,
        geojson_bytes=len(content),
        content_sha256=content_sha256,
        source_sha256=source_sha256,
    )


def boundary_from_geojson(payload: dict[str, Any]) -> BaseGeometry:
    """Utilidad de pruebas y validación: interpreta un GeoJSON de ámbito."""
    geometry = shape(payload)
    if not isinstance(geometry, BaseGeometry):
        raise PilotError("El GeoJSON no contiene una geometría válida.")
    return geometry
