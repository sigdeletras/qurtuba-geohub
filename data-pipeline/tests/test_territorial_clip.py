"""Pruebas de la lógica pura de recorte (casos 1 a 8 de la especificación)."""

from __future__ import annotations

import geopandas as gpd
import pytest
import shapely
from shapely.geometry import (
    LineString,
    MultiPolygon,
    Point,
    Polygon,
    box,
)

from qurtuba_geohub_data.territorial.clip import (
    FID_COLUMN,
    RECORTADA_COLUMN,
    ClipParams,
    clip_to_territory,
    coverage_ratio,
    extract_parts,
    format_id,
)

TERRITORY = box(0, 0, 1000, 1000)
PARAMS = ClipParams()


def make(geoms: list[object], **columns: list[object]) -> gpd.GeoDataFrame:
    frame = gpd.GeoDataFrame(columns, geometry=gpd.GeoSeries(geoms, crs="EPSG:25830"))
    frame.index = range(100, 100 + len(geoms))
    return frame


def test_points_inside_outside_and_on_border() -> None:
    gdf = make([Point(500, 500), Point(2000, 2000), Point(0, 500), Point(1000, 1000)])
    result = clip_to_territory(gdf, TERRITORY, PARAMS)
    assert result.stats.n_intersecta_predicado == 3
    assert result.stats.n_dentro == 3
    assert result.stats.n_salida == 3
    assert not result.features[RECORTADA_COLUMN].any()
    assert list(result.features[FID_COLUMN]) == [100, 102, 103]
    assert all(g.geom_type == "MultiPoint" for g in result.features.geometry)
    # Los puntos no se modifican.
    assert result.features.geometry.iloc[0].equals(shapely.MultiPoint([(500, 500)]))


def test_lines_crossing_contained_and_touching() -> None:
    gdf = make(
        [
            LineString([(500, 500), (1500, 500)]),  # cruza
            LineString([(100, 100), (200, 200)]),  # contenida
            LineString([(1000, 500), (1500, 500)]),  # solo toca en un punto
            LineString([(1000, 0), (1000, 1000)]),  # recorre el borde
            LineString([(1500, 0), (1500, 1000)]),  # fuera
        ]
    )
    result = clip_to_territory(gdf, TERRITORY, PARAMS)
    stats = result.stats
    assert stats.n_intersecta_predicado == 4
    assert stats.n_degeneradas == 1  # solo toca en un punto
    assert stats.n_dentro == 1
    assert stats.n_cruzan == 2  # la que cruza y la que recorre el borde
    assert stats.n_salida == 3
    assert stats.n_recortadas == 1  # la que recorre el borde no cambia
    cut = result.features.loc[result.features[FID_COLUMN] == 100].geometry.iloc[0]
    assert cut.geom_type == "MultiLineString"
    assert cut.length == pytest.approx(500)
    flags = dict(
        zip(result.features[FID_COLUMN], result.features[RECORTADA_COLUMN], strict=True)
    )
    assert flags == {100: True, 101: False, 103: False}


def test_polygons_crossing_contained_and_containing_territory() -> None:
    gdf = make(
        [
            box(900, 900, 1100, 1100),  # cruza
            box(100, 100, 200, 200),  # contenido
            box(-500, -500, 1500, 1500),  # contiene al territorio
            box(1000, 0, 1100, 1000),  # vecino: solo comparte borde
        ]
    )
    result = clip_to_territory(gdf, TERRITORY, PARAMS)
    stats = result.stats
    assert stats.n_intersecta_predicado == 4
    assert stats.n_degeneradas == 1
    assert stats.n_dentro == 1
    assert stats.n_cruzan == 2
    assert stats.n_salida == 3
    by_fid = {
        fid: geom
        for fid, geom in zip(
            result.features[FID_COLUMN], result.features.geometry, strict=True
        )
    }
    assert by_fid[100].area == pytest.approx(100 * 100)
    assert by_fid[102].equals(MultiPolygon([TERRITORY]))
    assert by_fid[101].equals(MultiPolygon([box(100, 100, 200, 200)]))
    assert coverage_ratio(result.features, TERRITORY) == pytest.approx(1.0)


def test_multipart_with_one_part_inside() -> None:
    multi = MultiPolygon([box(100, 100, 200, 200), box(2000, 2000, 2100, 2100)])
    result = clip_to_territory(make([multi]), TERRITORY, PARAMS)
    assert result.stats.n_cruzan == 1
    assert result.stats.n_recortadas == 1
    geometry = result.features.geometry.iloc[0]
    assert geometry.geom_type == "MultiPolygon"
    assert len(geometry.geoms) == 1
    assert geometry.area == pytest.approx(100 * 100)


def test_polygon_clip_degenerating_to_line_or_point_is_discarded() -> None:
    # Dos recintos vecinos que solo comparten un lado o un vértice.
    gdf = make([box(1000, 200, 1100, 300), box(1000, 1000, 1100, 1100)])
    result = clip_to_territory(gdf, TERRITORY, PARAMS)
    assert result.stats.n_intersecta_predicado == 2
    assert result.stats.n_degeneradas == 2
    assert result.stats.n_salida == 0
    assert len(result.features) == 0


def test_geometry_collection_keeps_only_same_dimension() -> None:
    collection = shapely.GeometryCollection(
        [box(0, 0, 10, 10), LineString([(0, 0), (5, 5)]), Point(1, 1)]
    )
    parts = extract_parts(collection, 2)
    assert len(parts) == 1
    assert parts[0].geom_type == "Polygon"
    assert extract_parts(collection, 1)[0].geom_type == "LineString"
    assert extract_parts(collection, 0)[0].geom_type == "Point"


def test_sliver_pieces_of_crossing_polygons_are_discarded() -> None:
    thin = box(999.6, 100, 1100, 900)  # 0,4 m de ancho dentro: astilla
    wide = box(950, 100, 1100, 900)  # 50 m de ancho dentro: real
    contained_thin = box(10, 10, 10.2, 900)  # contenido y estrecho: no se toca
    gdf = make([thin, wide, contained_thin], id_dera=[1.0, 2.0, 3.0])
    result = clip_to_territory(gdf, TERRITORY, PARAMS, id_column="id_dera")
    stats = result.stats
    assert stats.n_astillas == 1
    assert stats.ids_astillas == ["1"]
    assert stats.n_astillas_entidades_descartadas == 1
    assert stats.n_cruzan == 1
    assert stats.n_dentro == 1
    assert sorted(result.features[FID_COLUMN]) == [101, 102]
    assert result.dropped_sliver_fids == {100}
    assert 100 in result.intersecting_fids


def test_line_slivers_use_length_threshold() -> None:
    short = LineString([(999.5, 500), (1500, 500)])  # 0,5 m dentro
    long = LineString([(990, 600), (1500, 600)])  # 10 m dentro
    result = clip_to_territory(make([short, long]), TERRITORY, PARAMS)
    assert result.stats.n_astillas == 1
    assert result.stats.n_salida == 1
    assert result.features.geometry.iloc[0].length == pytest.approx(10)


def test_sliver_thresholds_are_configurable() -> None:
    thin = box(999.6, 100, 1100, 900)
    result = clip_to_territory(make([thin]), TERRITORY, ClipParams(sliver_width_m=0.1))
    assert result.stats.n_astillas == 0
    assert result.stats.n_salida == 1


def test_invalid_geometry_is_repaired_and_counted() -> None:
    bowtie = Polygon([(100, 100), (300, 300), (300, 100), (100, 300)])
    assert not bowtie.is_valid
    gdf = make([bowtie], id_dera=[7.0])
    result = clip_to_territory(gdf, TERRITORY, PARAMS, id_column="id_dera")
    assert result.stats.n_invalidas_reparadas == 1
    assert result.stats.ids_invalidas_reparadas == ["7"]
    assert result.stats.n_salida == 1
    assert bool(shapely.is_valid(result.features.geometry.iloc[0]))


def test_layer_without_features_inside() -> None:
    result = clip_to_territory(
        make([Point(5000, 5000), box(3000, 3000, 3100, 3100)]), TERRITORY, PARAMS
    )
    assert result.stats.n_salida == 0
    assert len(result.features) == 0
    assert coverage_ratio(result.features, TERRITORY) is None


def test_empty_and_null_geometries_are_counted() -> None:
    gdf = make([Polygon(), None, Point(1, 1)])
    result = clip_to_territory(gdf, TERRITORY, PARAMS)
    assert result.stats.n_vacias == 2
    assert result.stats.n_salida == 1


def test_attributes_and_original_id_are_kept_and_measures_not_recomputed() -> None:
    gdf = make(
        [box(900, 900, 1100, 1100)],
        id_dera=[42.0],
        superf_ha=[4.0],
        nombre=["Recinto"],
    )
    result = clip_to_territory(gdf, TERRITORY, PARAMS, id_column="id_dera")
    row = result.features.iloc[0]
    assert row["superf_ha"] == 4.0  # no se recalcula
    assert row["nombre"] == "Recinto"
    assert row["id_dera"] == 42.0
    assert row[FID_COLUMN] == 100
    assert bool(row[RECORTADA_COLUMN]) is True


def test_format_id() -> None:
    assert format_id(12.0, 5) == "12"
    assert format_id(float("nan"), 5) == "5"
    assert format_id(None, 5) == "5"
    assert format_id("a", 5) == "a"
