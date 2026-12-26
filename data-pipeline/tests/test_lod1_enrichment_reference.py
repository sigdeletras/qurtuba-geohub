"""Pruebas del cálculo de referencia del enriquecimiento del LOD1."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import geopandas as gpd
from shapely.geometry import Point, box

from qurtuba_geohub_data.lod1.enrichment_reference import (
    address_summary,
    compute_reference,
    run,
)

FIXTURES = Path(__file__).parent / "fixtures" / "lod1-enrichment"


def portal_row(parcel: str | None, x: float, y: float, **extra: Any) -> dict[str, Any]:
    row: dict[str, Any] = {
        "refcatparc": parcel,
        "nom_tip_vi": "CALLE",
        "nom_via": "UNO",
        "num_por_de": 1,
        "ext_desde": None,
        "portal": None,
        "bloque": None,
        "id_vial": 10,
        "geometry": Point(x, y),
    }
    row.update(extra)
    return row


def make_portals(rows: list[dict[str, Any]]) -> Any:
    return gpd.GeoDataFrame(rows, geometry="geometry", crs="EPSG:4326")


def make_barrios() -> Any:
    return gpd.GeoDataFrame(
        {
            "id": [2, 1, 3],
            "nombre": ["Beta", "Alfa", "Gamma"],
            "distrito": ["Este", "Este", "Oeste"],
            "geometry": [box(1, 0, 2, 1), box(0, 0, 1, 1), box(5, 5, 6, 6)],
        },
        geometry="geometry",
        crs="EPSG:4326",
    )


def test_fixture_matches_expected_result() -> None:
    result = run(
        FIXTURES / "lod1-edificios.geojson",
        FIXTURES / "portalpk-subconjunto.geojson",
        FIXTURES / "barrios-subconjunto.geojson",
    )
    expected = json.loads(
        (FIXTURES / "resultado-esperado.json").read_text(encoding="utf-8")
    )
    assert result == expected
    summary = result["summary"]
    assert summary["multiple_barrio"] == 2
    assert summary["multiple_distrito"] == 0
    assert summary["without_portal"] == 4


def test_exact_key_and_missing_parcel_are_ignored() -> None:
    portals = make_portals(
        [
            portal_row("A", 0.5, 0.5),
            portal_row("a", 0.5, 0.5),
            portal_row(None, 0.5, 0.5),
            portal_row("Z", 0.5, 0.5),
        ]
    )
    result = compute_reference(["A", "B"], portals, make_barrios())

    assert result["buildings"]["A"]["n_portales"] == 1
    assert result["buildings"]["B"]["n_portales"] == 0
    assert result["buildings"]["B"]["barrio"] is None
    assert result["summary"]["portals_linked"] == 1


def test_border_point_goes_to_lowest_id_and_tie_is_alphabetical() -> None:
    portals = make_portals(
        [
            portal_row("A", 1.0, 0.5),
            portal_row("T", 0.5, 0.5),
            portal_row("T", 1.5, 0.5),
        ]
    )
    result = compute_reference(["A", "T"], portals, make_barrios())

    assert result["buildings"]["A"]["barrio"] == "Alfa"
    assert result["buildings"]["T"]["barrio"] == "Alfa"
    assert result["buildings"]["T"]["barrios"] == ["Alfa", "Beta"]
    assert result["buildings"]["T"]["barrio_multiple"] is True
    assert result["buildings"]["T"]["distritos"] == ["Este"]


def test_portal_outside_every_barrio_has_no_barrio() -> None:
    portals = make_portals([portal_row("A", 9.0, 9.0)])
    result = compute_reference(["A"], portals, make_barrios())

    assert result["buildings"]["A"]["n_portales"] == 1
    assert result["buildings"]["A"]["barrio"] is None
    assert result["buildings"]["A"]["distrito"] is None
    assert result["summary"]["portals_without_barrio"] == 1


def street(
    name: str, number: int | None, via_type: str = "CALLE", id_vial: int = 1
) -> dict[str, Any]:
    return {
        "nom_tip_vi": via_type,
        "nom_via": name,
        "num_por_de": number,
        "ext_desde": None,
        "portal": None,
        "bloque": None,
        "id_vial": id_vial,
    }


def test_address_summary_ranges_sin_numero_and_overflow() -> None:
    assert address_summary([]) is None
    assert address_summary([street("A", 4)]) == "CALLE A 4"
    assert address_summary([street("A", 2), street("A", 10)]) == "CALLE A 2–10"
    assert address_summary([street("A", 0)]) == "CALLE A S/N"
    assert address_summary([street("A", 0), street("A", 3)]) == "CALLE A 3"
    summary = address_summary(
        [street(name, 1, id_vial=index) for index, name in enumerate("ABCDE")]
    )
    assert summary == "CALLE A 1; CALLE B 1; CALLE C 1 (+2)"
    unnamed = {**street("X", 1), "nom_tip_vi": None, "nom_via": None}
    assert address_summary([unnamed]) == "Vía sin nombre 1"
