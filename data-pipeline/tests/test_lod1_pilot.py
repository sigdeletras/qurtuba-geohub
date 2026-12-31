"""Pruebas del pipeline del piloto LOD1 con el edificio como unidad."""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import pytest
from pyproj import Transformer
from shapely.geometry import MultiPolygon, Polygon, box

from qurtuba_geohub_data.lod1 import (
    MAX_UNMATCHED_FRACTION,
    PilotError,
    build_pilot,
    construction_year_outcome,
    exclusion_reason,
    normalize_condition,
    normalize_use,
    read_construction_years,
    resolve_construction_years,
    sha256_file,
)
from qurtuba_geohub_data.lod1.cli import build_parser

BASE_X = 342_000.0
BASE_Y = 4_195_300.0
REFERENCE_YEAR = 2026

GML_TEMPLATE = """<?xml version="1.0" encoding="UTF-8"?>
<gml:FeatureCollection gml:id="ES.SDGC.BU"
  xmlns:base="urn:x-inspire:specification:gmlas:BaseTypes:3.2"
  xmlns:bu-core2d="http://inspire.jrc.ec.europa.eu/schemas/bu-core2d/2.0"
  xmlns:bu-ext2d="http://inspire.jrc.ec.europa.eu/schemas/bu-ext2d/2.0"
  xmlns:gml="http://www.opengis.net/gml/3.2">
{members}</gml:FeatureCollection>
"""

GML_MEMBER = """  <gml:featureMember>
    <bu-ext2d:Building gml:id="ES.SDGC.BU.{local_id}">
{date_of_construction}      <bu-core2d:inspireId><base:Identifier>
        <base:localId>{local_id}</base:localId>
      </base:Identifier></bu-core2d:inspireId>
      <bu-ext2d:geometry><bu-core2d:BuildingGeometry><bu-core2d:geometry>
        <gml:Surface gml:id="S_{local_id}" srsName="urn:ogc:def:crs:EPSG::25830">
          <gml:patches><gml:PolygonPatch><gml:exterior><gml:LinearRing>
            <gml:posList srsDimension="2">0 0 1 0 1 1 0 1 0 0</gml:posList>
          </gml:LinearRing></gml:exterior></gml:PolygonPatch></gml:patches>
        </gml:Surface>
      </bu-core2d:geometry></bu-core2d:BuildingGeometry></bu-ext2d:geometry>
    </bu-ext2d:Building>
  </gml:featureMember>
"""

GML_DATE = """      <bu-core2d:dateOfConstruction><bu-core2d:DateOfEvent>
        <bu-core2d:beginning>{beginning}</bu-core2d:beginning>
        <bu-core2d:end>2099-01-01T00:00:00</bu-core2d:end>
      </bu-core2d:DateOfEvent></bu-core2d:dateOfConstruction>
"""

GFS_BEGINNING = (
    "<PropertyDefn><Name>beginning</Name>"
    "<ElementPath>dateOfConstruction|DateOfEvent|beginning</ElementPath>"
    "<Type>String</Type><Width>19</Width></PropertyDefn>"
)

GFS_TEMPLATE = """<GMLFeatureClassList>
  <GMLFeatureClass>
    <Name>Building</Name>
    <ElementPath>Building</ElementPath>
    <GeometryName>geometry</GeometryName>
    <GeometryElementPath>geometry|BuildingGeometry|geometry</GeometryElementPath>
    <SRSName>{srs}</SRSName>
    {beginning}
    <PropertyDefn><Name>localId</Name>
      <ElementPath>inspireId|Identifier|localId</ElementPath>
      <Type>String</Type><Width>14</Width></PropertyDefn>
  </GMLFeatureClass>
</GMLFeatureClassList>
"""

DEFAULT_BEGINNINGS: list[tuple[str, str | None]] = [
    ("A", "1949-01-01T00:00:00"),
    ("B", "2001-01-01T00:00:00"),
    ("C", "--01-01T00:00:00"),
    ("D", "1990-01-01T00:00:00"),
]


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
        "beginLifespanVersion": "2015-03-04",
        "sedecatastro_url": cadastre_url,
        "facade_image_url": facade_image_url,
        "geometry": geometry,
    }


def write_gml(
    path: Path,
    rows: list[tuple[str, str | None]] | None = None,
    *,
    declare_beginning: bool = True,
    srs: str = "urn:ogc:def:crs:EPSG::25830",
) -> Path:
    """GML INSPIRE mínimo con su .gfs; `None` omite dateOfConstruction."""
    members = ""
    for local_id, beginning in DEFAULT_BEGINNINGS if rows is None else rows:
        date = "" if beginning is None else GML_DATE.format(beginning=beginning)
        members += GML_MEMBER.format(local_id=local_id, date_of_construction=date)
    path.write_text(GML_TEMPLATE.format(members=members), encoding="utf-8")
    path.with_suffix(".gfs").write_text(
        GFS_TEMPLATE.format(
            srs=srs, beginning=GFS_BEGINNING if declare_beginning else ""
        ),
        encoding="utf-8",
    )
    return path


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
        "buildings_gml_path": write_gml(tmp_path / "buildings.gml"),
        "boundary_path": boundary,
        "output_dir": tmp_path / "out",
        "public_dir": tmp_path / "public",
        "dataset_name": "test",
        "reference_year": REFERENCE_YEAR,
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
    assert properties["construction_year"] == 1949
    assert "edit_date" not in properties
    assert "beginLifespanVersion" not in properties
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

    assert manifest["sources"]["parts"]["file"] == "parts.gpkg"
    assert manifest["sources"]["buildings"]["file"] == "buildings.gpkg"
    assert manifest["files"]["gpkg"]["path"] == summary.gpkg_path.name

    gml_source = manifest["sources"]["buildings_gml"]
    assert gml_source["file"] == "buildings.gml"
    assert gml_source["layer"] == "Building"
    assert gml_source["sha256"] == sha256_file(tmp_path / "buildings.gml")
    assert gml_source["sha256"] == summary.buildings_gml_sha256
    assert gml_source["features"] == 4
    assert gml_source["join_key"] == "localId"
    construction = manifest["construction_year"]
    assert construction["valid"] == 1
    assert construction["null"] == 0
    assert construction["null_reasons"] == {}
    assert construction["precision"] == "year"
    assert "precisión de año" in construction["precision_note"]
    assert construction["valid_range"] == {"min": 1000, "max": REFERENCE_YEAR}
    assert construction["year_min"] == construction["year_max"] == 1949
    assert construction["join"] == {
        "candidates": 3,
        "unmatched": 0,
        "max_unmatched_fraction": MAX_UNMATCHED_FRACTION,
        "rule": construction["join"]["rule"],
    }
    assert summary.construction_years_valid == 1
    assert summary.construction_years_null == 0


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
        buildings_gml_path=write_gml(tmp_path / "buildings.gml"),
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
            buildings_gml_path=write_gml(tmp_path / "buildings.gml"),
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
            buildings_gml_path=write_gml(tmp_path / "buildings.gml"),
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
            buildings_gml_path=write_gml(tmp_path / "buildings.gml"),
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )


def test_invalid_link_values_become_null(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)
    buildings = gpd.read_file(buildings_path, layer="building")
    mask = buildings["localId"] == "A"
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
        buildings_gml_path=write_gml(tmp_path / "buildings.gml"),
        boundary_path=boundary,
        output_dir=tmp_path / "out",
        public_dir=tmp_path / "public",
        dataset_name="test",
    )
    properties = json.loads(summary.geojson_path.read_text(encoding="utf-8"))[
        "features"
    ][0]["properties"]
    assert properties["cadastre_url"] is None
    assert properties["facade_image_url"] is None


def test_missing_building_link_columns_are_reported(tmp_path: Path) -> None:
    parts_path = tmp_path / "parts.gpkg"
    buildings_path = tmp_path / "buildings.gpkg"
    write_sources(parts_path, buildings_path)
    buildings = gpd.read_file(buildings_path, layer="building").drop(
        columns=["sedecatastro_url"]
    )
    buildings.to_file(buildings_path, layer="building", driver="GPKG")
    boundary = tmp_path / "boundary.geojson"
    write_boundary(boundary)

    with pytest.raises(PilotError, match="sedecatastro_url"):
        build_pilot(
            parts_path=parts_path,
            parts_layer="parts",
            buildings_path=buildings_path,
            buildings_layer="building",
            buildings_gml_path=write_gml(tmp_path / "buildings.gml"),
            boundary_path=boundary,
            output_dir=tmp_path / "out",
            public_dir=tmp_path / "public",
            dataset_name="test",
        )


def test_construction_year_normalization_scenario() -> None:
    cases: list[tuple[object, int | None, str | None]] = [
        ("1949-01-01T00:00:00", 1949, None),
        ("--01-01T00:00:00", None, "malformed"),
        ("200-01-01T00:00:00", None, "malformed"),
        ("", None, "malformed"),
        (None, None, "malformed"),
        ("2099-01-01T00:00:00", None, "out_of_range"),
        ("0950-01-01T00:00:00", None, "out_of_range"),
        ("1000-01-01T00:00:00", 1000, None),
        ("1199-01-01T00:00:00", 1199, None),
        ("2026-01-01T00:00:00", 2026, None),
        ("2027-01-01T00:00:00", None, "out_of_range"),
        ("1969-07-20T23:59:59+02:00", 1969, None),
    ]
    for value, year, reason in cases:
        assert construction_year_outcome(value, max_year=2026) == (year, reason), value


def test_construction_year_range_follows_reference_year() -> None:
    assert construction_year_outcome("2027-01-01T00:00:00", max_year=2030)[0] == 2027
    assert construction_year_outcome("2027-01-01T00:00:00", max_year=2026)[0] is None


def test_read_construction_years_reads_local_id_and_beginning(tmp_path: Path) -> None:
    gml = write_gml(tmp_path / "buildings.gml")

    frame = read_construction_years(gml)

    assert list(frame.columns) == ["localId", "beginning"]
    assert dict(zip(frame["localId"], frame["beginning"], strict=True)) == {
        "A": "1949-01-01T00:00:00",
        "B": "2001-01-01T00:00:00",
        "C": "--01-01T00:00:00",
        "D": "1990-01-01T00:00:00",
    }


def test_resolve_construction_years_joins_by_local_id(tmp_path: Path) -> None:
    gml = write_gml(
        tmp_path / "buildings.gml",
        [
            ("A", "1949-01-01T00:00:00"),
            ("B", "200-01-01T00:00:00"),
            ("C", "2099-01-01T00:00:00"),
            ("D", "1980-01-01T00:00:00"),
            ("D", "1990-01-01T00:00:00"),
            ("E", None),
        ],
    )

    resolved = resolve_construction_years(
        ["A", "B", "C", "D", "E", "Z"], read_construction_years(gml), max_year=2026
    )

    assert resolved == {
        "A": (1949, None),
        "B": (None, "malformed"),
        "C": (None, "out_of_range"),
        "D": (None, "ambiguous"),
        "E": (None, "malformed"),
        "Z": (None, "no_match"),
    }


def test_malformed_and_unmatched_years_become_null_and_are_counted(
    tmp_path: Path,
) -> None:
    arguments = source_arguments(tmp_path)
    arguments["buildings_gml_path"] = write_gml(
        tmp_path / "buildings.gml", [("A", "200-01-01T00:00:00"), ("D", "1990-01-01")]
    )
    arguments["max_unmatched_fraction"] = 0.9

    summary = build_pilot(**arguments)  # type: ignore[arg-type]

    properties = json.loads(summary.geojson_path.read_text(encoding="utf-8"))[
        "features"
    ][0]["properties"]
    assert properties["construction_year"] is None
    assert summary.construction_years_valid == 0
    assert summary.construction_years_null == 1
    assert summary.construction_year_null_reasons == {"malformed": 1}
    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert manifest["construction_year"]["valid"] == 0
    assert manifest["construction_year"]["null"] == 1
    assert manifest["construction_year"]["null_reasons"] == {"malformed": 1}
    assert manifest["construction_year"]["year_min"] is None
    assert manifest["construction_year"]["join"]["unmatched"] == 2
    assert manifest["construction_year"]["join"]["candidates"] == 3


def test_unmatched_building_without_correspondence_counts_as_no_match(
    tmp_path: Path,
) -> None:
    arguments = source_arguments(tmp_path)
    arguments["buildings_gml_path"] = write_gml(
        tmp_path / "buildings.gml", [("B", "2001-01-01T00:00:00")]
    )
    arguments["max_unmatched_fraction"] = 0.9

    summary = build_pilot(**arguments)  # type: ignore[arg-type]

    assert summary.construction_year_null_reasons == {"no_match": 1}
    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert manifest["construction_year"]["null_reasons"] == {"no_match": 1}


def test_unmatched_threshold_is_explicit_and_fails_before_writing(
    tmp_path: Path,
) -> None:
    assert MAX_UNMATCHED_FRACTION == 0.01
    arguments = source_arguments(tmp_path)
    arguments["buildings_gml_path"] = write_gml(
        tmp_path / "buildings.gml", [("A", "1949-01-01T00:00:00")]
    )

    with pytest.raises(PilotError, match="correspondencia por localId"):
        build_pilot(**arguments)  # type: ignore[arg-type]

    assert not (tmp_path / "public").exists()
    assert not (tmp_path / "out").exists()


def test_missing_gml_fails_with_clear_error(tmp_path: Path) -> None:
    arguments = source_arguments(tmp_path)
    arguments["buildings_gml_path"] = tmp_path / "no-existe.gml"

    with pytest.raises(PilotError, match="No existe el GML"):
        build_pilot(**arguments)  # type: ignore[arg-type]

    assert not (tmp_path / "public").exists()


def test_gml_without_beginning_field_is_rejected(tmp_path: Path) -> None:
    arguments = source_arguments(tmp_path)
    arguments["buildings_gml_path"] = write_gml(
        tmp_path / "buildings.gml", declare_beginning=False
    )

    with pytest.raises(PilotError, match="beginning"):
        build_pilot(**arguments)  # type: ignore[arg-type]

    assert not (tmp_path / "public").exists()


def test_gml_with_other_crs_is_rejected(tmp_path: Path) -> None:
    arguments = source_arguments(tmp_path)
    gml = tmp_path / "buildings.gml"
    write_gml(gml, srs="urn:ogc:def:crs:EPSG::4326")
    gml.write_text(
        gml.read_text(encoding="utf-8").replace("EPSG::25830", "EPSG::4326"),
        encoding="utf-8",
    )

    with pytest.raises(PilotError, match="EPSG:25830"):
        build_pilot(**arguments)  # type: ignore[arg-type]


def test_unreadable_gml_is_rejected(tmp_path: Path) -> None:
    arguments = source_arguments(tmp_path)
    broken = tmp_path / "broken.gml"
    broken.write_text("esto no es un GML", encoding="utf-8")
    arguments["buildings_gml_path"] = broken

    with pytest.raises(PilotError, match="GML"):
        build_pilot(**arguments)  # type: ignore[arg-type]


def test_cli_declares_buildings_gml_with_catastro_default() -> None:
    args = build_parser().parse_args([])

    assert args.buildings_gml.name == "A.ES.SDGC.BU.14900.building.gml"
    assert args.buildings_gml.parent.name == "14900"
    assert args.buildings_gml.parent.parent.name == "qurtuba-data"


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


def test_manifest_defaults_keep_the_pilot_contract(tmp_path: Path) -> None:
    summary = build(tmp_path)

    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert manifest["feature"] == "lod1-noroeste-piloto"
    assert manifest["issue"] == 126
    assert any("Delimitación manual" in text for text in manifest["limitations"])
    assert any("pendientes de registro" in text for text in manifest["limitations"])


def test_manifest_records_feature_issue_and_license_for_an_ambito(
    tmp_path: Path,
) -> None:
    arguments = source_arguments(tmp_path)
    boundary = tmp_path / "boundary.geojson"
    frame = gpd.read_file(boundary)
    frame["kind"] = "dera-polygon"
    frame.to_file(boundary, driver="GeoJSON")

    summary = build_pilot(
        **arguments,  # type: ignore[arg-type]
        feature_id="lod1-ambitos-fase1",
        issue=209,
        license_status="accepted_by_maintainer",
    )

    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert manifest["feature"] == "lod1-ambitos-fase1"
    assert manifest["issue"] == 209
    assert manifest["license_status"] == "accepted_by_maintainer"
    assert manifest["boundary"]["kind"] == "dera-polygon"
    limitations = " ".join(manifest["limitations"])
    assert "Delimitación manual" not in limitations
    assert "polígono DERA" in limitations
    assert "aceptada por el mantenedor" in limitations
    assert "pendientes de registro" not in limitations


def test_ambito_manifest_attribution_does_not_cite_pnoa(tmp_path: Path) -> None:
    (tmp_path / "pending").mkdir()
    (tmp_path / "accepted").mkdir()
    pending = build(tmp_path / "pending")
    accepted = build(
        tmp_path / "accepted",
        license_status="accepted_by_maintainer",
    )

    pending_manifest = json.loads(pending.manifest_path.read_text(encoding="utf-8"))
    accepted_manifest = json.loads(accepted.manifest_path.read_text(encoding="utf-8"))
    assert "PNOA" in pending_manifest["attribution"]
    assert "PNOA" not in accepted_manifest["attribution"]
    assert "MDT02" in accepted_manifest["attribution"]


def test_independent_reference_matches_published_geojson(tmp_path: Path) -> None:
    from qurtuba_geohub_data.lod1.ambitos_reference import compare, compute

    arguments = source_arguments(tmp_path)
    summary = build_pilot(**arguments)  # type: ignore[arg-type]

    expected = compute(
        Path(str(arguments["boundary_path"])),
        Path(str(arguments["buildings_path"])),
        Path(str(arguments["parts_path"])),
        buildings_layer="building",
        parts_layer="parts",
    )
    count, problems = compare(expected, summary.geojson_path)

    assert count == summary.buildings_eligible
    assert problems == []


def test_independent_reference_detects_a_tampered_geojson(tmp_path: Path) -> None:
    from qurtuba_geohub_data.lod1.ambitos_reference import compare, compute

    arguments = source_arguments(tmp_path)
    summary = build_pilot(**arguments)  # type: ignore[arg-type]
    payload = json.loads(summary.geojson_path.read_text(encoding="utf-8"))
    payload["features"][0]["properties"]["height_m"] += 1.0
    tampered = tmp_path / "tampered.geojson"
    tampered.write_text(json.dumps(payload), encoding="utf-8")

    expected = compute(
        Path(str(arguments["boundary_path"])),
        Path(str(arguments["buildings_path"])),
        Path(str(arguments["parts_path"])),
        buildings_layer="building",
        parts_layer="parts",
    )
    _, problems = compare(expected, tampered)

    assert any("height_m" in problem for problem in problems)


def test_accepted_license_registers_official_evidence_in_the_manifest(
    tmp_path: Path,
) -> None:
    (tmp_path / "pending").mkdir()
    (tmp_path / "accepted").mkdir()
    pending = build(tmp_path / "pending")
    accepted = build(
        tmp_path / "accepted",
        license_status="accepted_by_maintainer",
    )

    pending_manifest = json.loads(pending.manifest_path.read_text(encoding="utf-8"))
    accepted_manifest = json.loads(accepted.manifest_path.read_text(encoding="utf-8"))
    assert "license" not in pending_manifest
    license_block = accepted_manifest["license"]
    assert license_block["status"] == "accepted_by_maintainer"
    assert license_block["checked_at"] == "2026-12-27"
    catastro = license_block["sources"]["catastro"]
    assert catastro["url"].endswith("/webinspire/documentos/Licencia.pdf")
    assert catastro["version"] == "1.0 (julio 2016)"
    assert any("desnaturalización" in text for text in catastro["conditions"])
    assert any("fehaciencia" in text for text in catastro["conditions"])
    mdt02 = license_block["sources"]["mdt02"]
    assert mdt02["attribution_derived_work"] == (
        "Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es"
    )
    assert mdt02["attribution_derived_work"] in accepted_manifest["attribution"]
    assert license_block["pending"]
