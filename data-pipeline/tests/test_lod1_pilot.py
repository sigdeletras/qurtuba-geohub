"""Pruebas del pipeline del piloto LOD1 del Distrito Noroeste."""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import pytest
from pyproj import Transformer
from shapely.geometry import Polygon, box

from qurtuba_geohub_data.lod1 import (
    PilotError,
    build_pilot,
    exclusion_reason,
    sha256_file,
)

BASE_X = 342_000.0
BASE_Y = 4_195_300.0


def square(offset_x: float, offset_y: float, size: float = 10.0) -> Polygon:
    return box(
        BASE_X + offset_x,
        BASE_Y + offset_y,
        BASE_X + offset_x + size,
        BASE_Y + offset_y + size,
    )


def square_with_patio() -> Polygon:
    outer = square(0.0, 0.0)
    patio = box(BASE_X + 4.0, BASE_Y + 4.0, BASE_X + 6.0, BASE_Y + 6.0)
    return Polygon(outer.exterior.coords, [patio.exterior.coords])


def write_boundary(path: Path) -> None:
    to_wgs84 = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)
    lons, lats = to_wgs84.transform(
        [BASE_X - 100.0, BASE_X + 300.0, BASE_X + 300.0, BASE_X - 100.0],
        [BASE_Y - 100.0, BASE_Y - 100.0, BASE_Y + 300.0, BASE_Y + 300.0],
    )
    geometry = Polygon(zip(lons, lats, strict=True))
    frame = gpd.GeoDataFrame(
        {"name": ["Prueba Noroeste"], "kind": ["manual-working-boundary"]},
        geometry=[geometry],
        crs="EPSG:4326",
    )
    frame.to_file(path, driver="GeoJSON")


def write_source(path: Path, crs: str = "EPSG:25830") -> None:
    rows = [
        {
            "gml_id": "a",
            "localId": "a",
            "namespace": "test",
            "catastro_ref": "000A",
            "height_m": 8.0,
            "base_z": 100.0,
            "top_z": 108.0,
            "height_quality": "suficiente",
            "base_z_quality": "suficiente",
            "numberOfFloorsAboveGround": 2,
            "geometry": square_with_patio(),
        },
        {
            "gml_id": "b",
            "localId": "b",
            "namespace": "test",
            "catastro_ref": "000B",
            "height_m": None,
            "base_z": 100.0,
            "top_z": 108.0,
            "height_quality": "sin_datos",
            "base_z_quality": "suficiente",
            "numberOfFloorsAboveGround": 2,
            "geometry": square(30.0, 0.0),
        },
        {
            "gml_id": "c",
            "localId": "c",
            "namespace": "test",
            "catastro_ref": "000C",
            "height_m": 8.0,
            "base_z": None,
            "top_z": 108.0,
            "height_quality": "suficiente",
            "base_z_quality": "sin_datos",
            "numberOfFloorsAboveGround": 2,
            "geometry": square(50.0, 0.0),
        },
        {
            "gml_id": "d",
            "localId": "d",
            "namespace": "test",
            "catastro_ref": "000D",
            "height_m": 8.0,
            "base_z": 100.0,
            "top_z": 108.0,
            "height_quality": "suficiente",
            "base_z_quality": "suficiente",
            "numberOfFloorsAboveGround": 2,
            "geometry": square(5_000.0, 5_000.0),
        },
        {
            "gml_id": "e",
            "localId": "e",
            "namespace": "test",
            "catastro_ref": "000E",
            "height_m": 4.0,
            "base_z": 100.0,
            "top_z": 104.0,
            "height_quality": "suficiente",
            "base_z_quality": "suficiente",
            "numberOfFloorsAboveGround": 1,
            "geometry": square(70.0, 0.0, 0.05),
        },
        {
            "gml_id": "f",
            "localId": "f",
            "namespace": "test",
            "catastro_ref": "000F",
            "height_m": 5.0,
            "base_z": 100.0,
            "top_z": 120.0,
            "height_quality": "baja",
            "base_z_quality": "suficiente",
            "numberOfFloorsAboveGround": 1,
            "geometry": square(90.0, 0.0),
        },
    ]
    frame = gpd.GeoDataFrame(rows, crs=crs)
    frame.to_file(path, layer="test", driver="GPKG")


def test_build_pilot_generates_outputs_and_is_deterministic(tmp_path: Path) -> None:
    source = tmp_path / "source.gpkg"
    boundary = tmp_path / "boundary.geojson"
    write_source(source)
    write_boundary(boundary)
    source_checksum = sha256_file(source)

    summary = build_pilot(
        input_path=source,
        layer="test",
        boundary_path=boundary,
        output_dir=tmp_path / "out",
        public_dir=tmp_path / "public",
        dataset_name="test",
    )

    assert summary.candidates == 5
    assert summary.eligible == 1
    assert summary.excluded == 4
    assert summary.exclusion_counts == {
        "missing_height": 1,
        "missing_base_z": 1,
        "inconsistent_altimetry": 1,
        "degenerate_area": 1,
    }

    collection = json.loads(summary.geojson_path.read_text(encoding="utf-8"))
    assert collection["type"] == "FeatureCollection"
    assert len(collection["features"]) == 1
    feature = collection["features"][0]
    assert feature["properties"]["gml_id"] == "a"
    assert feature["properties"]["height_m"] == 8.0
    assert feature["properties"]["area_m2"] == 96.0
    assert feature["properties"]["volume_m3"] == 768.0
    assert feature["properties"]["floors"] == 2
    assert len(feature["geometry"]["coordinates"]) == 2
    assert all(
        len(position) == 2
        for ring in feature["geometry"]["coordinates"]
        for position in ring
    )

    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert manifest["counts"] == {
        "candidates": 5,
        "eligible": 1,
        "excluded": 4,
    }
    assert manifest["vertical_datum_status"] == "unverified"
    assert manifest["license_status"] == "pending"
    assert manifest["boundary"]["clip_rule"] == "centroid_within_boundary"
    assert manifest["files"]["geojson"]["sha256"] == summary.content_sha256
    assert manifest["files"]["geojson"]["sha256"] == sha256_file(summary.geojson_path)
    assert source_checksum == summary.source_sha256
    assert sha256_file(source) == source_checksum

    excluded = gpd.read_file(summary.gpkg_path, layer="lod1_pilot_excluded")
    assert len(excluded) == 4
    assert set(excluded["lod1_reason"]) == {
        "missing_height",
        "missing_base_z",
        "inconsistent_altimetry",
        "degenerate_area",
    }
    assert (
        gpd.read_file(summary.gpkg_path, layer="lod1_pilot").geometry.iloc[0].area
        == 96.0
    )

    first_content = summary.geojson_path.read_bytes()
    second = build_pilot(
        input_path=source,
        layer="test",
        boundary_path=boundary,
        output_dir=tmp_path / "out",
        public_dir=tmp_path / "public",
        dataset_name="test",
    )
    assert second.content_sha256 == summary.content_sha256
    assert second.geojson_path.read_bytes() == first_content


def test_wrong_crs_fails_without_writing_outputs(tmp_path: Path) -> None:
    source = tmp_path / "source.gpkg"
    boundary = tmp_path / "boundary.geojson"
    write_source(source, crs="EPSG:4326")
    write_boundary(boundary)

    with pytest.raises(PilotError, match="EPSG:25830"):
        build_pilot(
            input_path=source,
            layer="test",
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )

    assert not (tmp_path / "public").exists()
    assert not (tmp_path / "out").exists()


def test_exclusion_reason_precedence() -> None:
    polygon = square(0.0, 0.0)

    assert (
        exclusion_reason(height_m=None, base_z=None, top_z=None, geometry=None)
        == "missing_height"
    )
    assert (
        exclusion_reason(height_m=0, base_z=100, top_z=105, geometry=polygon)
        == "invalid_height"
    )
    assert (
        exclusion_reason(height_m=5, base_z=100, top_z=105, geometry=None)
        == "invalid_geometry"
    )
    assert (
        exclusion_reason(height_m=5, base_z=100, top_z=105, geometry=Polygon())
        == "invalid_geometry"
    )
    assert (
        exclusion_reason(
            height_m=5, base_z=100, top_z=105, geometry=square(0.0, 0.0, 0.05)
        )
        == "degenerate_area"
    )
    assert (
        exclusion_reason(height_m=5, base_z=100, top_z=106, geometry=polygon)
        == "inconsistent_altimetry"
    )
