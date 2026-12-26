"""Pruebas de la publicación CDAU con shapefiles sintéticos."""

from __future__ import annotations

import copy
import hashlib
import json
from datetime import date
from pathlib import Path
from typing import Any

import geopandas as gpd
import pytest
from shapely.geometry import LineString, MultiLineString, Point

from qurtuba_geohub_data.territorial.cdau import (
    CdauConfig,
    merge_index_cdau,
    run_cdau_publication,
)
from qurtuba_geohub_data.territorial.cli import main
from qurtuba_geohub_data.territorial.publish import PublishError

ATTRIBUTION = "Fuente: Callejero Digital de Andalucía Unificado (CDAU)"
LICENSE_URL = "https://example.org/aviso-legal"
MUNICIPAL = {"id": "movilidad-cartografia", "titulo": "Movilidad", "recursos": []}
MUNICIPAL_THEME = {"id": "movilidad-transporte", "nombre": "Movilidad", "icono": "m"}
DERA = {"id": "dera-hidrografia", "titulo": "DERA", "recursos": []}


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _write_shapefiles(source: Path) -> None:
    source.mkdir(parents=True, exist_ok=True)
    portal = gpd.GeoDataFrame(
        {
            "id_por_pk": [30, 10, 20],
            "ine_mun": ["14021"] * 3,
            "nom_via": ["Calle Ñandú", "Cuesta", "Plaza"],
            "num_por_ha": [None, 4.0, 2.5],
            "fecha_real": [
                date(2025, 12, 18),
                date(2026, 10, 21),
                None,
            ],
        },
        geometry=[
            Point(-4.7800001234, 37.8800001234),
            Point(-4.78, 37.89),
            Point(-4.79, 37.9),
        ],
        crs="EPSG:4258",
    )
    tramo = gpd.GeoDataFrame(
        {
            "id_tramo": [2, 1],
            "ine_mun": ["14021"] * 2,
            "fecha_real": [date(2026, 1, 2)] * 2,
        },
        geometry=[
            LineString([(-4.78, 37.88), (-4.77, 37.89)]),
            LineString([(-4.7, 37.8), (-4.71, 37.81)]),
        ],
        crs="EPSG:4258",
    )
    vial = gpd.GeoDataFrame(
        {
            "id_vial": [7, 8, 9],
            "ine_mun": ["14021"] * 3,
            "fecha_real": [date(2025, 5, 5)] * 3,
        },
        geometry=[
            MultiLineString(
                [[(-4.78, 37.88), (-4.77, 37.89)], [(-4.76, 37.88), (-4.75, 37.89)]]
            ),
            None,
            LineString([(-4.7, 37.8), (-4.71, 37.81)]),
        ],
        crs="EPSG:4258",
    )
    for name, frame in (("portalpk", portal), ("tramo", tramo), ("vial", vial)):
        frame.to_file(source / f"{name}.shp", engine="pyogrio", encoding="UTF-8")


def _catalog(source: Path, **overrides: Any) -> dict[str, Any]:
    layers = []
    for layer_id, key, count in (
        ("portalpk", "id_por_pk", 3),
        ("tramo", "id_tramo", 2),
        ("vial", "id_vial", 3),
    ):
        layers.append(
            {
                "id": layer_id,
                "nombre": layer_id.capitalize(),
                "descripcion": f"Descripción literal de {layer_id}.",
                "origen": f"{layer_id}.shp",
                "clave": key,
                "entidades_origen": count,
                "sha256_shp": _sha(source / f"{layer_id}.shp"),
                "sha256_dbf": _sha(source / f"{layer_id}.dbf"),
            }
        )
    catalog = {
        "schema_version": "1.0",
        "fuente": {
            "productor": "IECA",
            "ambito": ["Municipio de Córdoba"],
            "fuente_url": "https://example.org",
            "ine_mun": "14021",
            "crs": "EPSG:4258",
            "licencia": {
                "id": "CC-BY-4.0",
                "nombre": "CC BY 4.0",
                "url": LICENSE_URL,
                "estado": "verified",
            },
            "atribucion": ATTRIBUTION,
        },
        "tema": {
            "id": "callejero-direcciones",
            "nombre": "Callejero",
            "descripcion": "x",
            "icono": "callejero",
            "inspire": "Direcciones (Anexo I)",
        },
        "dataset": {
            "id": "cdau-callejero",
            "titulo": "CDAU",
            "descripcion": "d",
            "temas": ["callejero-direcciones"],
            "color": "#8a4fa0",
        },
        "capas": layers,
    }
    catalog.update(overrides)
    return catalog


class Env:
    def __init__(self, tmp_path: Path) -> None:
        self.source = tmp_path / "shp"
        self.public = tmp_path / "public"
        self.catalog_path = tmp_path / "catalogo.json"
        _write_shapefiles(self.source)
        self.public.mkdir()
        self.index = {
            "schema_version": "1.0",
            "descargado": "2026-01-01",
            "temas": [MUNICIPAL_THEME],
            "datasets": [MUNICIPAL, DERA],
        }
        self.write_index(self.index)
        self.write_catalog(_catalog(self.source))

    def write_index(self, index: dict[str, Any], crlf: bool = False) -> None:
        text = json.dumps(index, ensure_ascii=False, indent=2) + "\n"
        if crlf:
            text = text.replace("\n", "\r\n")
        (self.public / "index.json").write_bytes(text.encode("utf-8"))

    def write_catalog(self, catalog: dict[str, Any]) -> None:
        self.catalog_path.write_text(json.dumps(catalog), encoding="utf-8")

    def config(self) -> CdauConfig:
        return CdauConfig(self.source, self.catalog_path, self.public)

    def snapshot(self) -> dict[str, bytes]:
        return {
            str(p.relative_to(self.public)): p.read_bytes()
            for p in sorted(self.public.rglob("*"))
            if p.is_file()
        }

    def features(self, layer: str) -> list[dict[str, Any]]:
        path = self.public / "cdau" / "cdau-callejero" / f"{layer}.geojson"
        return json.loads(path.read_text(encoding="utf-8"))["features"]  # type: ignore[no-any-return]


@pytest.fixture
def env(tmp_path: Path) -> Env:
    return Env(tmp_path)


def test_publishes_counts_attributes_and_order(env: Env) -> None:
    result = run_cdau_publication(env.config())
    assert [layer.resource["entidades"] for layer in result.layers] == [3, 2, 2]
    portal = env.features("portalpk")
    # Orden determinista por clave.
    assert [f["properties"]["id_por_pk"] for f in portal] == [10, 20, 30]
    by_id = {f["properties"]["id_por_pk"]: f for f in portal}
    # Atributos intactos: nombres, texto con tilde/eñe, nulos y fechas ISO.
    assert set(by_id[30]["properties"]) == {
        "id_por_pk",
        "ine_mun",
        "nom_via",
        "num_por_ha",
        "fecha_real",
    }
    assert by_id[30]["properties"]["nom_via"] == "Calle Ñandú"
    assert by_id[30]["properties"]["num_por_ha"] is None
    assert by_id[30]["properties"]["fecha_real"] == "2025-12-18"
    assert by_id[10]["properties"]["num_por_ha"] == 4
    assert by_id[20]["properties"]["num_por_ha"] == 2.5
    assert by_id[20]["properties"]["fecha_real"] is None
    # Reproyección a lon/lat con 6 decimales.
    assert by_id[30]["geometry"]["coordinates"] == [-4.78, 37.88]


def test_reprojects_and_roundtrip_is_submetric(env: Env) -> None:
    run_cdau_publication(env.config())
    coords = env.features("tramo")[0]["geometry"]["coordinates"]
    assert coords == [[-4.7, 37.8], [-4.71, 37.81]]
    for feature in env.features("vial"):
        assert feature["geometry"]["type"] in {"LineString", "MultiLineString"}


def test_excludes_null_geometry_and_reports_id(env: Env) -> None:
    result = run_cdau_publication(env.config())
    vial = result.layers[2]
    assert vial.excluded == [8]
    assert vial.source_count == 3
    assert vial.resource["entidades"] == 2
    assert {f["properties"]["id_vial"] for f in env.features("vial")} == {7, 9}
    text = " ".join(vial.resource["transformaciones"])
    assert "Exclusión de 1 entidad sin geometría" in text and "8" in text
    assert "EPSG:4258" in vial.resource["transformaciones"][0]
    assert not any(
        "Exclusión" in t for t in result.layers[0].resource["transformaciones"]
    )


def test_dataset_metadata_and_latest_date(env: Env) -> None:
    result = run_cdau_publication(env.config())
    assert result.actualizado == "2026-10-21"
    index = json.loads((env.public / "index.json").read_text(encoding="utf-8"))
    dataset = index["datasets"][-1]
    assert dataset["id"] == "cdau-callejero"
    assert dataset["actualizado"] == "2026-10-21"
    assert dataset["licencia"]["id"] == "CC-BY-4.0"
    assert dataset["licencia"]["url"] == LICENSE_URL
    assert dataset["atribucion"] == ATTRIBUTION
    assert dataset["productor"] == "IECA"
    assert [r["id"] for r in dataset["recursos"]] == ["portalpk", "tramo", "vial"]
    resource = dataset["recursos"][0]
    content = (env.public / "cdau" / "cdau-callejero" / "portalpk.geojson").read_bytes()
    assert resource["bytes"] == len(content)
    assert resource["sha256"] == hashlib.sha256(content).hexdigest()
    assert resource["geometria"] == ["Point"]
    assert resource["bbox"] == [-4.79, 37.88, -4.78, 37.9]
    assert index["temas"][-1]["id"] == "callejero-direcciones"


def test_deterministic_and_idempotent_index(env: Env) -> None:
    run_cdau_publication(env.config())
    first = env.snapshot()
    run_cdau_publication(env.config())
    assert env.snapshot() == first
    index = json.loads(first["index.json"])
    assert [d["id"] for d in index["datasets"]] == [
        "movilidad-cartografia",
        "dera-hidrografia",
        "cdau-callejero",
    ]
    assert [t["id"] for t in index["temas"]].count("callejero-direcciones") == 1


def test_leaves_other_index_entries_untouched(env: Env) -> None:
    run_cdau_publication(env.config())
    index = json.loads((env.public / "index.json").read_text(encoding="utf-8"))
    assert index["datasets"][:2] == [MUNICIPAL, DERA]
    assert index["temas"][0] == MUNICIPAL_THEME
    assert index["descargado"] == "2026-01-01"


def test_preserves_crlf_index(env: Env) -> None:
    env.write_index(env.index, crlf=True)
    run_cdau_publication(env.config())
    raw = (env.public / "index.json").read_bytes()
    assert b"\r\n" in raw and b"\n" not in raw.replace(b"\r\n", b"")


def test_merge_replaces_in_place() -> None:
    index = {
        "temas": [{"id": "t"}, {"id": "x"}],
        "datasets": [{"id": "cdau-a", "v": 1}, {"id": "dera-b"}],
    }
    merged = merge_index_cdau(index, {"id": "t", "n": 2}, {"id": "cdau-a", "v": 2})
    assert merged["datasets"] == [{"id": "cdau-a", "v": 2}, {"id": "dera-b"}]
    assert merged["temas"] == [{"id": "t", "n": 2}, {"id": "x"}]
    with pytest.raises(PublishError, match="prefijo"):
        merge_index_cdau(index, {"id": "t"}, {"id": "otro"})


def _assert_fails_without_writing(env: Env, match: str) -> None:
    before = env.snapshot()
    with pytest.raises(PublishError, match=match):
        run_cdau_publication(env.config())
    assert env.snapshot() == before


def test_fails_on_sha_mismatch(env: Env) -> None:
    catalog = _catalog(env.source)
    catalog["capas"][1]["sha256_dbf"] = "0" * 64
    env.write_catalog(catalog)
    _assert_fails_without_writing(env, "SHA-256")


def test_fails_on_truncated_shapefile(env: Env) -> None:
    shp = env.source / "tramo.shp"
    shp.write_bytes(shp.read_bytes()[:150])
    env.write_catalog(_catalog(env.source))  # el SHA coincide: falla al leer o contar
    _assert_fails_without_writing(env, "tramo")


def test_fails_on_wrong_crs(env: Env) -> None:
    frame = gpd.read_file(env.source / "tramo.shp").to_crs("EPSG:25830")
    frame.to_file(env.source / "tramo.shp", engine="pyogrio", encoding="UTF-8")
    env.write_catalog(_catalog(env.source))
    _assert_fails_without_writing(env, "CRS")


def test_fails_on_other_municipality(env: Env) -> None:
    frame = gpd.read_file(env.source / "tramo.shp")
    frame.loc[0, "ine_mun"] = "14001"
    frame.to_file(env.source / "tramo.shp", engine="pyogrio", encoding="UTF-8")
    env.write_catalog(_catalog(env.source))
    _assert_fails_without_writing(env, "ine_mun")


def test_fails_on_count_mismatch(env: Env) -> None:
    catalog = _catalog(env.source)
    catalog["capas"][0]["entidades_origen"] = 4
    env.write_catalog(catalog)
    _assert_fails_without_writing(env, "entidades")


def test_fails_on_duplicate_key(env: Env) -> None:
    frame = gpd.read_file(env.source / "portalpk.shp")
    frame.loc[0, "id_por_pk"] = frame.loc[1, "id_por_pk"]
    frame.to_file(env.source / "portalpk.shp", engine="pyogrio", encoding="UTF-8")
    env.write_catalog(_catalog(env.source))
    _assert_fails_without_writing(env, "duplicados")


def test_fails_on_invalid_geometry(env: Env) -> None:
    frame = gpd.read_file(env.source / "tramo.shp")
    frame.loc[0, "geometry"] = LineString([(-4.7, 37.8), (-4.7, 37.8)])
    frame.to_file(env.source / "tramo.shp", engine="pyogrio", encoding="UTF-8")
    env.write_catalog(_catalog(env.source))
    _assert_fails_without_writing(env, "inválidas")


@pytest.mark.parametrize("status", ["review_required", "pending", ""])
def test_fails_on_unverified_license(env: Env, status: str) -> None:
    catalog = copy.deepcopy(_catalog(env.source))
    catalog["fuente"]["licencia"]["estado"] = status
    env.write_catalog(catalog)
    _assert_fails_without_writing(env, "licencia")


def test_fails_on_missing_source_file(env: Env) -> None:
    (env.source / "vial.shp").unlink()
    _assert_fails_without_writing(env, "vial")


def test_cli_reports_excluded_and_errors(
    env: Env, capsys: pytest.CaptureFixture[str]
) -> None:
    args = [
        "publish-cdau",
        "--source",
        str(env.source),
        "--catalog",
        str(env.catalog_path),
        "--public",
        str(env.public),
    ]
    assert main(args) == 0
    out = capsys.readouterr().out
    assert "Excluida (sin geometría): vial clave=8" in out
    assert "origen 3, salida 2" in out
    catalog = _catalog(env.source)
    catalog["fuente"]["licencia"]["estado"] = "pending"
    env.write_catalog(catalog)
    assert main(args) == 1
    assert "licencia" in capsys.readouterr().err
