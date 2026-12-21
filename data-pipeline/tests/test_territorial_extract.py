"""Pruebas del manifiesto y de la extracción con GeoPackage sintéticos."""

from __future__ import annotations

import json
import zipfile
from pathlib import Path
from typing import Any

import geopandas as gpd
import pyogrio
import pytest
from shapely.geometry import Point, box

from qurtuba_geohub_data.territorial import manifest as manifest_module
from qurtuba_geohub_data.territorial.cli import main
from qurtuba_geohub_data.territorial.clip import (
    FID_COLUMN,
    RECORTADA_COLUMN,
    ClipParams,
)
from qurtuba_geohub_data.territorial.extract import (
    ExtractConfig,
    count_replacement_chars,
    measure_fields,
    run_extraction,
)
from qurtuba_geohub_data.territorial.manifest import (
    build_manifest,
    osm_source_note,
    parse_descriptions,
    write_manifest,
)

PARAMS = ClipParams(area_min_km2=0.9, area_max_km2=1.1)
DESCRIPTIONS = """Descripción de las capas
01_01_Cumbre. Hitos. Procede de Open Street Map (OSM). El método: 1. Obtención.

01_02_PuertoMontana.Collados con datos de OpenStreetMap.
07_04_Manzana. Manzanas de Catastro.
13_01_TerminoMunicipal. Términos municipales.
13_31_DemarcacionZBS. Zonas básicas de salud.

Primera línea de continuación tras una línea en blanco.
Segunda línea de continuación.
15_01_SateliteEuropa_R. Imagen de Europa.
tp01_topo_litoral. Toponimia litoral.
"""


def write_zip(
    directory: Path, zip_name: str, gpkg_name: str, layers: dict[str, Any]
) -> None:
    gpkg = directory / gpkg_name
    gpkg.unlink(missing_ok=True)
    for index, (name, frame) in enumerate(layers.items()):
        frame.to_file(
            gpkg,
            layer=name,
            driver="GPKG",
            engine="pyogrio",
            mode="w" if index == 0 else "a",
        )
    with zipfile.ZipFile(directory / zip_name, "w") as archive:
        archive.write(gpkg, gpkg_name)
    gpkg.unlink()


def frame(geoms: list[Any], crs: str | None = "EPSG:25830", **cols: list[Any]) -> Any:
    return gpd.GeoDataFrame(cols, geometry=gpd.GeoSeries(geoms, crs=crs))


def make_zips(directory: Path, cumbre_crs: str | None = "EPSG:25830") -> None:
    directory.mkdir(exist_ok=True)
    write_zip(
        directory,
        "094-dera-13-limites-administrativos-gpkg.zip",
        "13.gpkg",
        {
            "T13_01_TerminoMunicipal": frame(
                [box(0, 0, 1000, 1000), box(1000, 0, 2000, 1000)],
                cod_mun=["14021", "14001"],
                nombre=["Córdoba", "Vecino"],
            ),
            "T13_31_DemarcacionZBSS": frame(
                [box(500, 500, 1500, 1500)], id_dera=[1.0], area=[1.0]
            ),
        },
    )
    write_zip(
        directory,
        "094-dera-1-relieve-gpkg.zip",
        "1.gpkg",
        {
            "T01_01_Cumbre": frame(
                [Point(500, 500), Point(5000, 5000)],
                crs=cumbre_crs,
                id_dera=[1.0, 2.0],
                municipio=["Córdoba", "Otro"],
            ),
            "T01_02_PuertoMontana": frame([Point(9000, 9000)], id_dera=[1.0]),
        },
    )
    write_zip(
        directory,
        "094-dera-7-sistema-urbano-gpkg.zip",
        "7.gpkg",
        {"T07_04_Manzana": frame([box(0, 0, 10, 10)], id_dera=[1.0])},
    )
    with zipfile.ZipFile(directory / "094-dera-16-toponimia-maquetada.zip", "w") as z:
        z.writestr("Toponimia_maquetada/leeme.txt", "no es GeoPackage")


def make_manifest(tmp_path: Path, zips: Path) -> Path:
    descriptions = tmp_path / "capas.md"
    descriptions.write_text(DESCRIPTIONS, encoding="utf-8")
    manifest = build_manifest(descriptions, zips)
    path = tmp_path / "manifest.json"
    write_manifest(manifest, path)
    return path


def test_parse_descriptions_multiline_and_formats() -> None:
    parsed = parse_descriptions(DESCRIPTIONS)
    assert "01_02_PuertoMontana" in parsed
    assert parsed["01_02_PuertoMontana"] == "Collados con datos de OpenStreetMap."
    assert parsed["13_31_DemarcacionZBS"] == (
        "Zonas básicas de salud. Primera línea de continuación tras una línea en "
        "blanco. Segunda línea de continuación."
    )
    assert "tp01_topo_litoral" not in parsed
    assert "Descripción de las capas" not in " ".join(parsed.values())


def test_osm_source_note_is_literal_sentence() -> None:
    note = osm_source_note(parse_descriptions(DESCRIPTIONS)["01_01_Cumbre"])
    assert note == "Procede de Open Street Map (OSM)."
    assert osm_source_note("Sin origen externo.") is None


def test_build_manifest_content(tmp_path: Path) -> None:
    zips = tmp_path / "zips"
    make_zips(zips)
    manifest = json.loads(make_manifest(tmp_path, zips).read_text(encoding="utf-8"))
    layers = {entry["id"]: entry for entry in manifest["layers"]}
    assert set(layers) == {
        "T01_01_Cumbre",
        "T01_02_PuertoMontana",
        "T13_01_TerminoMunicipal",
        "T13_31_DemarcacionZBSS",
    }
    zbss = layers["T13_31_DemarcacionZBSS"]
    assert "13_31_DemarcacionZBS" in zbss["description_correction"]
    assert zbss["description"].startswith("Zonas básicas de salud.")
    cumbre = layers["T01_01_Cumbre"]
    assert cumbre["inclusion"] == "included"
    assert cumbre["license"]["status"] == "general_terms_with_third_party_notice"
    assert "Open Street Map (OSM)" in cumbre["source_note"]
    assert "ODbL" in cumbre["risk"]
    assert layers["T13_01_TerminoMunicipal"]["license"]["status"] == (
        "verified_by_general_terms"
    )
    ids_out = {entry["id"] for entry in manifest["out_of_scope"]}
    assert "T07_04_Manzana" in ids_out
    assert "15_01_SateliteEuropa_R" in ids_out
    assert "094-dera-16-toponimia-maquetada.zip" in ids_out
    assert manifest["license"]["spdx"] == "CC-BY-4.0"
    assert len(manifest["license"]["conditions"]) == 5
    assert len(manifest["source"]["packages"]) == 3
    assert all(len(p["sha256"]) == 64 for p in manifest["source"]["packages"])


def test_maintainer_excluded_layers_are_not_extracted(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        manifest_module, "MAINTAINER_EXCLUDED", ("T13_31_DemarcacionZBSS",)
    )
    zips = tmp_path / "zips"
    make_zips(zips)
    path = make_manifest(tmp_path, zips)
    layers = {
        entry["id"]: entry
        for entry in json.loads(path.read_text(encoding="utf-8"))["layers"]
    }
    assert layers["T13_31_DemarcacionZBSS"]["inclusion"] == "excluded"
    assert "decisión del mantenedor" in layers["T13_31_DemarcacionZBSS"]["reason"]
    assert layers["T01_01_Cumbre"]["inclusion"] == "included"
    report = run(tmp_path, zips, path, "out")
    assert report["estado"] == "correcta", report["errores_bloqueantes"]
    processed = {r["id"] for r in report["capas"]}
    assert "T13_31_DemarcacionZBSS" not in processed
    assert "T13_01_TerminoMunicipal" in processed
    assert report["resumen"]["capas_manifiesto"] == 4
    assert report["resumen"]["capas_procesadas"] == 3
    names = [n for n, _ in pyogrio.list_layers(tmp_path / "out" / "13.gpkg")]
    assert names == ["T13_01_TerminoMunicipal"]


def test_committed_manifest_matches_maintainer_exclusions() -> None:
    path = Path(__file__).resolve().parents[1] / "sources" / "dera" / "manifest.json"
    layers = json.loads(path.read_text(encoding="utf-8"))["layers"]
    excluded = {e["id"] for e in layers if e["inclusion"] == "excluded"}
    assert excluded == set(manifest_module.MAINTAINER_EXCLUDED)
    assert len(excluded) == 25
    assert all(e["inclusion"] in {"included", "excluded"} for e in layers)


def run(tmp_path: Path, zips: Path, manifest: Path, name: str) -> dict[str, Any]:
    config = ExtractConfig(
        manifest, zips, tmp_path / name, tmp_path / f"work-{name}", PARAMS
    )
    return run_extraction(config)


def test_extraction_end_to_end(tmp_path: Path) -> None:
    zips = tmp_path / "zips"
    make_zips(zips)
    manifest = make_manifest(tmp_path, zips)
    original = {p.name: p.read_bytes() for p in zips.glob("*.zip")}
    report = run(tmp_path, zips, manifest, "out")
    assert report["estado"] == "correcta", report["errores_bloqueantes"]
    # Los ZIP originales no se modifican.
    assert original == {p.name: p.read_bytes() for p in zips.glob("*.zip")}
    out = tmp_path / "out"
    assert (out / "informe.json").is_file()
    assert (out / "informe.md").is_file()
    assert not (out / "7.gpkg").exists()  # Manzana fuera de alcance
    assert not (out / "informe-fallido.json").exists()
    assert not list(out.glob(".extract-*"))
    assert not (tmp_path / "work-out" / "paquetes" / "01_relieve").exists()

    cumbre = pyogrio.read_dataframe(out / "1.gpkg", layer="T01_01_Cumbre")
    assert len(cumbre) == 1
    assert bool(cumbre[RECORTADA_COLUMN].iloc[0]) is False
    assert cumbre["id_dera"].iloc[0] == 1.0
    assert pyogrio.read_info(out / "1.gpkg", layer="T01_01_Cumbre")["crs"] == (
        "EPSG:25830"
    )
    # Capa sin entidades: sin salida, registrada en el informe.
    assert [name for name, _ in pyogrio.list_layers(out / "1.gpkg")] == [
        "T01_01_Cumbre"
    ]
    by_id = {r["id"]: r for r in report["capas"]}
    assert by_id["T01_02_PuertoMontana"]["resultado"] == "sin_entidades"
    zbss = pyogrio.read_dataframe(out / "13.gpkg", layer="T13_31_DemarcacionZBSS")
    assert bool(zbss[RECORTADA_COLUMN].iloc[0]) is True
    assert zbss["area"].iloc[0] == 1.0  # medida heredada sin recalcular
    assert zbss[FID_COLUMN].iloc[0] == 1
    assert by_id["T13_31_DemarcacionZBSS"]["campos_medida_heredados"] == ["area"]
    terms = by_id["T13_01_TerminoMunicipal"]
    assert terms["n_degeneradas"] == 1  # vecino que solo comparte borde
    assert terms["n_salida"] == 1
    assert terms["cubre_todo_el_termino"] is True
    assert by_id["T01_01_Cumbre"]["comprobacion_cruzada"]["estado"] == (
        "sin_discrepancia"
    )
    assert report["territorio"]["area_km2"] == 1.0
    assert report["resumen"]["capas_con_entidades"] == 3
    assert report["resumen"]["capas_sin_entidades"] == 1
    assert report["resumen"]["capas_manifiesto"] == 4
    assert all(len(p["sha256"]) == 64 for p in report["fuente"]["paquetes"])
    assert all(len(o["sha256_fichero"]) == 64 for o in report["salidas"])
    assert report["licencia"]["atribucion"].startswith("Fuente: Instituto")
    assert all(
        r["licencia"]["estado"] and r["licencia"]["atribucion"] for r in report["capas"]
    )


def test_extraction_is_reproducible(tmp_path: Path) -> None:
    zips = tmp_path / "zips"
    make_zips(zips)
    manifest = make_manifest(tmp_path, zips)
    first = run(tmp_path, zips, manifest, "a")
    second = run(tmp_path, zips, manifest, "b")
    assert first["sha256_contenido_informe"] == second["sha256_contenido_informe"]
    hashes_a = {r["id"]: r.get("contenido_sha256") for r in first["capas"]}
    hashes_b = {r["id"]: r.get("contenido_sha256") for r in second["capas"]}
    assert hashes_a == hashes_b
    assert [o["contenido_sha256"] for o in first["salidas"]] == [
        o["contenido_sha256"] for o in second["salidas"]
    ]


@pytest.mark.filterwarnings("ignore:.crs. was not provided")
@pytest.mark.parametrize("bad_crs", ["EPSG:25829", None])
def test_failure_keeps_previous_valid_output(
    tmp_path: Path, bad_crs: str | None
) -> None:
    zips = tmp_path / "zips"
    make_zips(zips)
    manifest = make_manifest(tmp_path, zips)
    assert run(tmp_path, zips, manifest, "out")["estado"] == "correcta"
    out = tmp_path / "out"
    before = {p.name: p.read_bytes() for p in out.glob("*") if p.is_file()}

    # Segunda ejecución con una capa sin CRS o con otro CRS.
    make_zips(zips, cumbre_crs=bad_crs)
    manifest = make_manifest(tmp_path, zips)
    report = run(tmp_path, zips, manifest, "out")
    assert report["estado"] == "fallida"
    assert any("CRS" in e for e in report["errores_bloqueantes"])
    after = {
        p.name: p.read_bytes()
        for p in out.glob("*")
        if p.is_file() and p.name != "informe-fallido.json"
    }
    assert after == before
    assert (out / "informe-fallido.json").is_file()
    assert not list(out.glob(".extract-*"))


def test_zip_hash_mismatch_aborts(tmp_path: Path) -> None:
    zips = tmp_path / "zips"
    make_zips(zips)
    manifest = make_manifest(tmp_path, zips)
    make_zips(zips)  # regenera los ZIP: cambia el SHA-256
    data = json.loads(manifest.read_text(encoding="utf-8"))
    data["source"]["packages"][0]["sha256"] = "0" * 64
    manifest.write_text(json.dumps(data), encoding="utf-8")
    report = run(tmp_path, zips, manifest, "out")
    assert report["estado"] == "fallida"
    assert any("SHA-256" in e for e in report["errores_bloqueantes"])


def test_replacement_character_is_counted() -> None:
    gdf = frame([Point(1, 1), Point(2, 2)], texto=["ok", "mal \ufffd"], n=[1, 2])
    assert count_replacement_chars(gdf) == 1


def test_measure_fields_ignores_points_and_ids() -> None:
    columns = ["id_area", "area", "superf_ha", "perimetro", "nombre"]
    assert measure_fields(columns, "Point") == []
    assert measure_fields(columns, "MultiPolygon") == ["area", "superf_ha", "perimetro"]


def test_cli_build_manifest_and_extract(tmp_path: Path) -> None:
    zips = tmp_path / "zips"
    make_zips(zips)
    descriptions = tmp_path / "capas.md"
    descriptions.write_text(DESCRIPTIONS, encoding="utf-8")
    manifest = tmp_path / "manifest.json"
    assert (
        main(
            [
                "build-manifest",
                "--zips",
                str(zips),
                "--descriptions",
                str(descriptions),
                "--output",
                str(manifest),
            ]
        )
        == 0
    )
    args = [
        "extract",
        "--zips",
        str(zips),
        "--manifest",
        str(manifest),
        "--out",
        str(tmp_path / "out"),
        "--work",
        str(tmp_path / "work"),
        "--area-min-km2",
        "0.9",
        "--area-max-km2",
        "1.1",
    ]
    assert main(args) == 0
    assert (tmp_path / "out" / "informe.json").is_file()
    # Con el rango de área por defecto el territorio sintético no es válido.
    assert main(args[:-4] + ["--out", str(tmp_path / "out2")]) == 1
