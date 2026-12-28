"""Pruebas de la publicación ESPAND con shapefiles sintéticos."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

import geopandas as gpd
import pytest
from shapely.geometry import Point, Polygon, box

from qurtuba_geohub_data.territorial.cli import main
from qurtuba_geohub_data.territorial.espand import (
    EspandConfig,
    run_espand_publication,
)
from qurtuba_geohub_data.territorial.publish import PublishError

OTHER = {"id": "cdau-callejero", "titulo": "CDAU", "recursos": []}
THEME = {"id": "economia-actividad", "nombre": "Economía"}


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _write(source: Path, name: str, frame: gpd.GeoDataFrame) -> None:
    folder = source / name
    folder.mkdir(parents=True, exist_ok=True)
    shp = folder / f"{name}.shp"
    frame.to_file(shp, engine="pyogrio", encoding="ISO-8859-1")
    shp.with_suffix(".cpg").unlink(missing_ok=True)
    shp.with_suffix(".cst").write_text("ISO-8859-1", encoding="ascii")


def _layer(source: Path, rid: str, name: str, **extra: Any) -> dict[str, Any]:
    shp = source / name / f"{name}.shp"
    return {
        "id": rid,
        "nombre": rid,
        "descripcion": "d",
        "origen": f"{name}/{name}.shp",
        "clave": "gid",
        "sha256_shp": _sha(shp),
        "sha256_dbf": _sha(shp.with_suffix(".dbf")),
        **extra,
    }


@pytest.fixture
def setup(tmp_path: Path) -> tuple[EspandConfig, dict[str, Any]]:
    source = tmp_path / "source"
    parcels = gpd.GeoDataFrame(
        {
            "gid": [2, 1, 3],
            "refcat": ["B", "A", "C"],
            "cod_ep": ["EP14021001", "EP14021002", "EP41091001"],
            "nombre": ["Los Ángeles", "Las Quemadas", "Otro"],
        },
        geometry=[
            box(343000, 4195000, 343050, 4195050),
            box(344000, 4195000, 344050, 4195050),
            box(235000, 4140000, 235050, 4140050),
        ],
        crs="EPSG:25830",
    )
    firms = gpd.GeoDataFrame(
        {
            "gid": [1, 2],
            "codmun": ["14021", "41091"],
            "razon_soci": ["PEÑA EJEMPLO S.L.", "OTRA S.L."],
        },
        geometry=[Point(343010, 4195010), Point(235010, 4140010)],
        crs="EPSG:25830",
    )
    _write(source, "parcelas", parcels)
    _write(source, "directorio", firms)
    catalog = {
        "fuente": {
            "productor": "IECA",
            "ambito": ["Municipio de Córdoba"],
            "fuente_url": "https://example.org",
            "actualizado": "2026-12-18",
            "licencia": {
                "id": "CC-BY-4.0",
                "url": "https://example.org/aviso",
                "estado": "verified",
            },
            "atribucion": "Fuente: ESPAND",
        },
        "dataset": {
            "id": "espand-cordoba",
            "titulo": "ESPAND",
            "descripcion": "d",
            "temas": ["economia-actividad"],
            "color": "#000000",
        },
        "capas": [
            _layer(
                source,
                "parcelas-catastrales",
                "parcelas",
                identificador="refcat",
                filtro={"columna": "cod_ep", "prefijo": "EP14021"},
                entidades_origen=3,
                entidades_municipio=2,
            ),
            _layer(
                source,
                "directorio-establecimientos",
                "directorio",
                filtro={"columna": "codmun", "valor": "14021"},
                entidades_origen=2,
                entidades_municipio=1,
            ),
        ],
    }
    public = tmp_path / "public"
    public.mkdir()
    (public / "index.json").write_text(
        json.dumps({"temas": [THEME], "datasets": [OTHER]}), encoding="utf-8"
    )
    catalog_path = tmp_path / "catalogo.json"
    catalog_path.write_text(json.dumps(catalog), encoding="utf-8")
    return EspandConfig(source, catalog_path, public), catalog


def _rewrite(config: EspandConfig, catalog: dict[str, Any]) -> None:
    config.catalog.write_text(json.dumps(catalog), encoding="utf-8")


def test_publishes_filtered_layers_idempotently(
    setup: tuple[EspandConfig, dict[str, Any]],
) -> None:
    config, _ = setup
    first = run_espand_publication(config)
    index_bytes = config.index_path.read_bytes()
    second = run_espand_publication(config)

    assert [x.content for x in first.layers] == [x.content for x in second.layers]
    assert config.index_path.read_bytes() == index_bytes
    index = json.loads(index_bytes)
    assert index["temas"] == [THEME]
    assert index["datasets"][0] == OTHER
    dataset = index["datasets"][1]
    assert dataset["actualizado"] == "2026-12-18"
    assert [r["entidades"] for r in dataset["recursos"]] == [2, 1]

    parcels = json.loads(first.layers[0].content)["features"]
    assert [f["properties"]["refcat"] for f in parcels] == ["B", "A"][::-1]
    assert parcels[0]["properties"]["nombre"] == "Las Quemadas"
    assert parcels[1]["properties"]["nombre"] == "Los Ángeles"
    firm = json.loads(first.layers[1].content)["features"][0]
    assert firm["properties"]["razon_soci"] == "PEÑA EJEMPLO S.L."
    lon, lat = firm["geometry"]["coordinates"]
    assert -5 < lon < -4 and 37 < lat < 38
    assert lon == round(lon, 7) and lon != round(lon, 6)
    assert Polygon(parcels[0]["geometry"]["coordinates"][0]).exterior.is_ccw


@pytest.mark.parametrize(
    ("path", "value", "message"),
    [
        (("fuente", "licencia", "estado"), "pending", "licencia"),
        (("fuente", "actualizado"), "18/12/2026", "fecha ISO"),
        (("capas", 1, "sha256_shp"), "0" * 64, "SHA-256"),
        (("capas", 1, "entidades_origen"), 9, "entidades en el shapefile"),
        (("capas", 1, "entidades_municipio"), 9, "tras filtrar"),
        (("capas", 1, "clave"), "nada", "columna clave"),
        (("dataset", "temas"), ["inexistente"], "Temas inexistentes"),
    ],
)
def test_failures_write_nothing(
    setup: tuple[EspandConfig, dict[str, Any]],
    path: tuple[Any, ...],
    value: Any,
    message: str,
) -> None:
    config, catalog = setup
    target: Any = catalog
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    _rewrite(config, catalog)
    before = config.index_path.read_bytes()

    with pytest.raises(PublishError, match=message):
        run_espand_publication(config)

    assert config.index_path.read_bytes() == before
    assert not (config.public_dir / "espand").exists()


def test_rejects_wrong_encoding_declaration(
    setup: tuple[EspandConfig, dict[str, Any]],
) -> None:
    config, _ = setup
    cst = config.source_dir / "parcelas" / "parcelas.cst"
    cst.write_text("UTF-8", encoding="ascii")
    with pytest.raises(PublishError, match="ISO-8859-1"):
        run_espand_publication(config)


def test_cli_reports_errors(
    setup: tuple[EspandConfig, dict[str, Any]], capsys: pytest.CaptureFixture[str]
) -> None:
    config, _ = setup
    args = [
        "publish-espand",
        "--source",
        str(config.source_dir),
        "--catalog",
        str(config.catalog),
        "--public",
        str(config.public_dir),
    ]
    assert main(args) == 0
    assert "parcelas-catastrales" in capsys.readouterr().out
    (config.source_dir / "parcelas" / "parcelas.shp").unlink()
    assert main(args) == 1
    assert "Error:" in capsys.readouterr().err
