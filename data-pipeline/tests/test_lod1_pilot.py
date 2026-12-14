"""Pruebas del pipeline del piloto LOD1 con el edificio como unidad."""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import pytest
from pyproj import Transformer
from shapely.geometry import MultiPolygon, Polygon, box

from qurtuba_geohub_data.lod1 import (
    PilotError,
    build_pilot,
    exclusion_reason,
    normalize_condition,
    normalize_use,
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


def part(
    gml_id: str,
    reference: str,
    geometry: Polygon,
    height_m: float | None = 8.0,
    base_z: float | None = 100.0,
    top_z: float | None = 108.0,
    quality: str = "suficiente",
    floors: int = 2,
) -> dict[str, object]:
    return {
        "gml_id": gml_id,
        "localId": gml_id,
        "namespace": "test",
        "catastro_ref": reference,
        "height_m": height_m,
        "base_z": base_z,
        "top_z": top_z,
        "height_quality": quality,
        "base_z_quality": "suficiente",
        "numberOfFloorsAboveGround": floors,
        "geometry": geometry,
    }


def building(
    reference: str,
    geometry: Polygon | MultiPolygon,
    use: str | None = "1_residential",
    condition: str = "functional",
    units: int | None = 4,
    dwellings: int | None = 4,
    value: float | None = 300.0,
    edit_date: str | None = "2015-03-04",
    cadastre_url: str
    | None = "https://www1.sedecatastro.gob.es/OVCListaBienes.aspx?rc1=A&rc2=B",
    facade_image_url: str | None = (
        "https://ovc.catastro.meh.es/OVCFotoFachada.svc/RecuperarFotoFachadaGet"
        "?ReferenciaCatastral=A"
    ),
) -> dict[str, object]:
    return {
        "gml_id": f"ES.SDGC.BU.{reference}",
        "localId": reference,
        "reference": reference,
        "currentUse": use,
        "conditionOfConstruction": condition,
        "numberOfBuildingUnits": units,
        "numberOfDwellings": dwellings,
        "value": value,
        "beginLifespanVersion": edit_date,
        "sedecatastro_url": cadastre_url,
        "facade_image_url": facade_image_url,
        "geometry": geometry,
    }


def write_sources(
    parts_path: Path, buildings_path: Path, parts_crs: str = "EPSG:25830"
) -> None:
    parts = [
        # Edificio A: dos partes elegibles con cotas distintas y una de calidad baja.
        part(
            "a_part1",
            "A",
            square_with_patio(),
            height_m=8.0,
            base_z=100.0,
            top_z=108.0,
            floors=2,
        ),
        part(
            "a_part2",
            "A",
            square(30.0, 0.0),
            height_m=12.0,
            base_z=102.0,
            top_z=114.0,
            quality="baja",
            floors=3,
        ),
        # Edificio B: sin altimetría en su única parte.
        part("b_part1", "B", square(60.0, 0.0), height_m=None, quality="sin_datos"),
        # Edificio C: sin partes enlazadas.
        # Edificio D: fuera del ámbito.
        part("d_part1", "D", square(5_000.0, 5_000.0)),
    ]
    gpd.GeoDataFrame(parts, crs=parts_crs).to_file(
        parts_path, layer="parts", driver="GPKG"
    )

    buildings = [
        building("A", square(0.0, 0.0, 40.0)),
        building(
            "B",
            square(60.0, 0.0),
            use="4_2_retail",
            condition="ruin",
            units=1,
            dwellings=0,
        ),
        building(
            "C", square(90.0, 0.0), use=None, condition="-", units=None, dwellings=None
        ),
        building(
            "D",
            MultiPolygon([square(5_000.0, 5_000.0), square(5_100.0, 5_000.0)]),
            use="3_industrial",
        ),
    ]
    gpd.GeoDataFrame(buildings, crs="EPSG:25830").to_file(
        buildings_path, layer="building", driver="GPKG"
    )


def source_arguments(tmp_path: Path) -> dict[str, object]:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    boundary = tmp_path / "boundary.geojson"
    write_sources(parts_path, buildings_path)
    write_boundary(boundary)
    return {
        "parts_path": parts_path,
        "parts_layer": "parts",
        "buildings_path": buildings_path,
        "buildings_layer": "building",
        "boundary_path": boundary,
        "output_dir": tmp_path / "out",
        "public_dir": tmp_path / "public",
        "dataset_name": "test",
    }


def build(tmp_path: Path, **overrides: object):
    arguments = source_arguments(tmp_path)
    arguments.update(overrides)
    return build_pilot(**arguments)  # type: ignore[arg-type]


def test_build_pilot_aggregates_parts_into_one_building(tmp_path: Path) -> None:
    summary = build(tmp_path)

    assert summary.buildings_candidates == 3
    assert summary.buildings_eligible == 1
    assert summary.buildings_excluded == 2
    assert summary.building_exclusions == {"no_parts": 1, "no_eligible_part": 1}
    assert summary.parts_total == 3
    assert summary.parts_eligible == 2
    assert summary.part_exclusions == {"missing_height": 1}
    assert summary.uses == {"residential": 1}

    collection = json.loads(summary.geojson_path.read_text(encoding="utf-8"))
    assert len(collection["features"]) == 1
    feature = collection["features"][0]
    properties = feature["properties"]

    assert properties["building_id"] == "A"
    assert properties["gml_id"] == "ES.SDGC.BU.A"
    assert properties["use"] == "residential"
    assert properties["use_label"] == "Residencial"
    assert properties["condition"] == "functional"
    assert properties["parts"] == 2
    assert properties["base_z"] == 100.0
    assert properties["top_z"] == 114.0
    assert properties["height_m"] == 14.0
    assert properties["floors"] == 3
    assert properties["height_quality"] == "baja"
    assert properties["footprint_m2"] == 1600.0
    assert properties["volume_m3"] == 22400.0
    assert properties["units"] == 4
    assert properties["dwellings"] == 4
    assert properties["gross_area_m2"] == 300.0
    assert properties["edit_date"] == "2015-03-04"
    assert properties["cadastre_url"] == (
        "https://www1.sedecatastro.gob.es/OVCListaBienes.aspx?rc1=A&rc2=B"
    )
    assert properties["facade_image_url"] == (
        "https://ovc.catastro.meh.es/OVCFotoFachada.svc/RecuperarFotoFachadaGet"
        "?ReferenciaCatastral=A"
    )

    assert feature["geometry"]["type"] == "Polygon"
    assert len(feature["geometry"]["coordinates"]) == 1
    assert all(len(position) == 2 for position in feature["geometry"]["coordinates"][0])

    excluded = gpd.read_file(summary.gpkg_path, layer="lod1_buildings_excluded")
    assert set(excluded["lod1_reason"]) == {"no_parts", "no_eligible_part"}
    parts = gpd.read_file(summary.gpkg_path, layer="lod1_parts")
    assert len(parts) == 3
    assert set(parts["lod1_status"]) == {"eligible", "excluded"}

    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert manifest["unit"] == "building"
    assert manifest["counts"]["buildings"] == {
        "candidates": 3,
        "eligible": 1,
        "excluded": 2,
    }
    assert manifest["counts"]["parts"] == {
        "linked": 3,
        "eligible": 2,
        "excluded": 1,
    }
    assert manifest["uses"]["counts"] == {"residential": 1}
    assert manifest["vertical_datum_status"] == "unverified"
    assert manifest["license_status"] == "pending"
    assert manifest["files"]["geojson"]["sha256"] == summary.content_sha256
    assert manifest["files"]["geojson"]["sha256"] == sha256_file(summary.geojson_path)


def test_build_is_deterministic_and_keeps_sources_untouched(tmp_path: Path) -> None:
    arguments = source_arguments(tmp_path)
    parts_checksum = sha256_file(tmp_path / "parts.gpkg")
    buildings_checksum = sha256_file(tmp_path / "buildings.gpkg")

    first = build_pilot(**arguments)  # type: ignore[arg-type]
    first_bytes = first.geojson_path.read_bytes()

    second = build_pilot(**arguments)  # type: ignore[arg-type]

    assert second.content_sha256 == first.content_sha256
    assert second.geojson_path.read_bytes() == first_bytes
    assert sha256_file(tmp_path / "parts.gpkg") == parts_checksum
    assert sha256_file(tmp_path / "buildings.gpkg") == buildings_checksum


def test_multipolygon_building_is_published_as_multipolygon(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)

    buildings = gpd.read_file(buildings_path, layer="building")
    buildings.loc[buildings["localId"] == "A", "geometry"] = MultiPolygon(
        [square(0.0, 0.0, 40.0), square(60.0, 60.0)]
    )
    buildings.to_file(buildings_path, layer="building", driver="GPKG")

    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)
    summary = build_pilot(
        parts_path=parts_path,
        parts_layer="parts",
        buildings_path=buildings_path,
        buildings_layer="building",
        boundary_path=boundary,
        output_dir=tmp_path / "out",
        public_dir=tmp_path / "public",
        dataset_name="test",
    )

    geometry = json.loads(summary.geojson_path.read_text(encoding="utf-8"))["features"][
        0
    ]["geometry"]
    assert geometry["type"] == "MultiPolygon"
    assert len(geometry["coordinates"]) == 2


def test_parts_crs_mismatch_fails_before_writing(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path, parts_crs="EPSG:4326")
    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)

    with pytest.raises(PilotError, match="EPSG:25830"):
        build_pilot(
            parts_path=parts_path,
            parts_layer="parts",
            buildings_path=buildings_path,
            buildings_layer="building",
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )

    assert not (tmp_path / "public").exists()
    assert not (tmp_path / "out").exists()


def test_buildings_with_line_geometry_are_rejected(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)

    buildings = gpd.read_file(buildings_path, layer="building")
    buildings.loc[buildings["localId"] == "A", "geometry"] = square(0.0, 0.0).exterior
    buildings.to_file(buildings_path, layer="building", driver="GPKG")

    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)

    with pytest.raises(PilotError, match="Polygon o MultiPolygon"):
        build_pilot(
            parts_path=parts_path,
            parts_layer="parts",
            buildings_path=buildings_path,
            buildings_layer="building",
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )


def test_missing_part_columns_are_reported(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)
    parts = gpd.read_file(parts_path, layer="parts").drop(columns=["base_z_quality"])
    parts.to_file(parts_path, layer="parts", driver="GPKG")
    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)

    with pytest.raises(PilotError, match="base_z_quality"):
        build_pilot(
            parts_path=parts_path,
            parts_layer="parts",
            buildings_path=buildings_path,
            buildings_layer="building",
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )


def test_missing_or_invalid_edit_and_link_values_become_null(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)
    buildings = gpd.read_file(buildings_path, layer="building")
    mask = buildings["localId"] == "A"
    buildings.loc[mask, "beginLifespanVersion"] = "--01-01"
    buildings.loc[mask, "sedecatastro_url"] = "javascript:alert(1)"
    buildings.loc[mask, "facade_image_url"] = None
    buildings.to_file(buildings_path, layer="building", driver="GPKG")
    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)

    summary = build_pilot(
        parts_path=parts_path,
        parts_layer="parts",
        buildings_path=buildings_path,
        buildings_layer="building",
        boundary_path=boundary,
        output_dir=tmp_path / "out",
        public_dir=tmp_path / "public",
        dataset_name="test",
    )
    properties = json.loads(summary.geojson_path.read_text(encoding="utf-8"))[
        "features"
    ][0]["properties"]
    assert properties["edit_date"] is None
    assert properties["cadastre_url"] is None
    assert properties["facade_image_url"] is None


def test_missing_building_date_and_link_columns_are_reported(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)
    buildings = gpd.read_file(buildings_path, layer="building").drop(
        columns=["beginLifespanVersion"]
    )
    buildings.to_file(buildings_path, layer="building", driver="GPKG")
    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)

    with pytest.raises(PilotError, match="beginLifespanVersion"):
        build_pilot(
            parts_path=parts_path,
            parts_layer="parts",
            buildings_path=buildings_path,
            buildings_layer="building",
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )


def test_use_and_condition_normalization() -> None:
    assert normalize_use("1_residential") == "residential"
    assert normalize_use("4_3_publicServices") == "public_services"
    assert normalize_use("4_2_retail") == "retail"
    assert normalize_use(None) == "unknown"
    assert normalize_use("9_other") == "unknown"
    assert normalize_condition("functional") == "functional"
    assert normalize_condition("ruin") == "ruin"
    assert normalize_condition("-") == "unknown"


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
