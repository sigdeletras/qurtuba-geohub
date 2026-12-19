"""Pruebas de la comprobación cruzada y del territorio (casos 11 a 13)."""

from __future__ import annotations

import geopandas as gpd
import pandas as pd
import pytest
from shapely.geometry import Polygon, box

from qurtuba_geohub_data.territorial.clip import ClipParams
from qurtuba_geohub_data.territorial.crosscheck import (
    classify_row,
    crosscheck,
    detect_fields,
    normalize_text,
)
from qurtuba_geohub_data.territorial.territory import (
    TerritoryError,
    select_territory,
)

PARAMS = ClipParams(area_min_km2=0.9, area_max_km2=1.1)


def test_normalize_text() -> None:
    assert normalize_text("  CÓRDOBA ") == "cordoba"
    assert normalize_text("Córdoba   Sur") == "cordoba sur"


def test_detect_fields_per_layer() -> None:
    columns = [
        "cod_mun",
        "codigo_ine",
        "codine_1",
        "codine_2",
        "municipio",
        "municipios",
        "munic_1",
        "munic_2",
        "nombre",
        "provincia",
    ]
    codes, names = detect_fields(columns, "T12_01_X")
    assert codes == ["cod_mun", "codigo_ine", "codine_1", "codine_2"]
    assert names == ["municipio", "municipios", "munic_1", "munic_2"]
    # 'nombre' solo cuenta en la capa de términos municipales.
    _, names_terms = detect_fields(columns, "T13_01_TerminoMunicipal")
    assert "nombre" in names_terms
    assert "provincia" not in names_terms


@pytest.mark.parametrize(
    ("row", "expected"),
    [
        ({"cod_mun": "14021"}, (True, False)),
        ({"cod_mun": 14021}, (True, False)),
        ({"codigo_ine": "14021"}, (True, False)),
        ({"codine_2": "14021", "codine_1": "14001"}, (True, True)),
        ({"cod_mun": "14001"}, (False, True)),
        ({"municipio": "CÓRDOBA"}, (True, False)),
        ({"municipio": "Cordoba la Vieja"}, (False, True)),  # nunca por subcadena
        ({"municipios": "Almodóvar del Río, Córdoba, Palma"}, (True, False)),
        ({"municipios": "Almodóvar del Río, Palma"}, (False, True)),
        ({"cod_mun": None, "municipio": None}, (False, False)),
    ],
)
def test_classify_row(row: dict[str, object], expected: tuple[bool, bool]) -> None:
    codes, names = detect_fields(list(row), "T99_X")
    assert classify_row(row, codes, names) == expected


def test_provincia_is_never_used() -> None:
    row = {"provincia": "Córdoba"}
    codes, names = detect_fields(list(row), "T99_X")
    assert codes == [] and names == []
    result = crosscheck(pd.DataFrame(row, index=[1]), "T99_X", {1}, set())
    assert result["estado"] == "sin_campos"


def test_crosscheck_reports_discrepancies_without_discarding() -> None:
    attrs = pd.DataFrame(
        {
            "id_dera": [1.0, 2.0, 3.0, 4.0],
            "cod_mun": ["14021", "14021", "14001", "14021"],
        },
        index=[10, 11, 12, 13],
    )
    result = crosscheck(attrs, "T99_X", {10, 12}, {12}, id_column="id_dera")
    assert result["estado"] == "con_discrepancia"
    assert result["ids_atributo_cordoba_no_intersecta"] == ["2", "4"]
    assert result["ids_intersecta_otro_municipio"] == ["3"]
    assert result["n_otro_municipio_descartadas_por_astilla"] == 1


def test_crosscheck_without_discrepancy() -> None:
    attrs = pd.DataFrame({"municipio": ["Córdoba", "Palma"]}, index=[1, 2])
    result = crosscheck(attrs, "T99_X", {1}, set())
    assert result["estado"] == "sin_discrepancia"


def _terms(codes: list[str], geoms: list[object] | None = None) -> gpd.GeoDataFrame:
    geoms = geoms or [
        box(i * 2000, 0, i * 2000 + 1000, 1000) for i in range(len(codes))
    ]
    return gpd.GeoDataFrame(
        {"cod_mun": codes}, geometry=gpd.GeoSeries(geoms, crs="EPSG:25830")
    )


def test_territory_ok() -> None:
    territory = select_territory(_terms(["14021", "14001"]), "cod_mun", "14021", PARAMS)
    assert territory.feature_count == 1
    assert territory.area_km2 == 1.0
    assert territory.crs == "EPSG:25830"
    assert len(territory.sha256) == 64


def test_territory_zero_or_two_features() -> None:
    with pytest.raises(TerritoryError, match="exactamente 1"):
        select_territory(_terms(["14001"]), "cod_mun", "14021", PARAMS)
    with pytest.raises(TerritoryError, match="exactamente 1"):
        select_territory(_terms(["14021", "14021"]), "cod_mun", "14021", PARAMS)


def test_territory_invalid_geometry() -> None:
    bad = Polygon([(0, 0), (1000, 1000), (1000, 0), (0, 1000)])
    with pytest.raises(TerritoryError, match="no es válida"):
        select_territory(_terms(["14021"], [bad]), "cod_mun", "14021", PARAMS)


def test_territory_area_out_of_range() -> None:
    big = box(0, 0, 5000, 5000)
    with pytest.raises(TerritoryError, match="fuera del rango"):
        select_territory(_terms(["14021"], [big]), "cod_mun", "14021", PARAMS)


def test_territory_wrong_or_missing_crs() -> None:
    frame = _terms(["14021"])
    with pytest.raises(TerritoryError, match="CRS"):
        select_territory(
            frame.set_crs("EPSG:25829", allow_override=True), "cod_mun", "14021", PARAMS
        )
    no_crs = gpd.GeoDataFrame({"cod_mun": ["14021"]}, geometry=[box(0, 0, 1000, 1000)])
    with pytest.raises(TerritoryError, match="CRS"):
        select_territory(no_crs, "cod_mun", "14021", PARAMS)
