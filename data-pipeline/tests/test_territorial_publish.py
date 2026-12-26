"""Pruebas de la publicación DERA con GeoPackage, informe y manifiesto sintéticos."""

from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path
from typing import Any

import geopandas as gpd
import pytest
from pyproj import Transformer
from shapely.geometry import MultiLineString, Point, Polygon, box, shape

from qurtuba_geohub_data.territorial.cli import main
from qurtuba_geohub_data.territorial.publish import (
    PublishConfig,
    PublishError,
    merge_index,
    resource_id,
    run_publication,
)

X0, Y0 = 340000.0, 4190000.0
ATTRIBUTION = "Fuente: Instituto de Estadística y Cartografía de Andalucía"
EVIDENCE = "https://example.org/aviso-legal"
TO_WGS = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)

MUNICIPAL = {
    "id": "movilidad-cartografia",
    "titulo": "Movilidad",
    "recursos": [{"id": "distritos", "bbox": [-4.8, 37.8, -4.7, 37.9]}],
}
MUNICIPAL_THEME = {"id": "movilidad-transporte", "nombre": "Movilidad", "icono": "m"}


def _frame(geoms: list[Any], crs: str = "EPSG:25830", **cols: Any) -> Any:
    count = len(geoms)
    data = {
        "dera_fid": cols.pop("dera_fid", list(range(1, count + 1))),
        "dera_recortada": cols.pop("dera_recortada", [False] * count),
        **cols,
    }
    return gpd.GeoDataFrame(data, geometry=gpd.GeoSeries(geoms, crs=crs))


def _write(path: Path, layers: dict[str, Any]) -> None:
    for position, (name, frame) in enumerate(layers.items()):
        frame.to_file(
            path,
            layer=name,
            driver="GPKG",
            engine="pyogrio",
            mode="w" if position == 0 else "a",
        )


def _layer_report(layer_id: str, package: str, count: int) -> dict[str, Any]:
    return {
        "id": layer_id,
        "paquete": package,
        "crs": "EPSG:25830",
        "n_salida": count,
        "resultado": "con_entidades",
        "licencia": {"estado": "verified_by_general_terms", "atribucion": ATTRIBUTION},
    }


def _manifest_layer(layer_id: str, package: str, description: str) -> dict[str, Any]:
    return {
        "id": layer_id,
        "package": package,
        "description": description,
        "license": {"status": "verified_by_general_terms"},
        "inclusion": "included",
    }


class Env:
    def __init__(self, root: Path) -> None:
        self.out = root / "out"
        self.public = root / "public"
        self.out.mkdir()
        self.public.mkdir()
        self.manifest_path = root / "manifest.json"
        self.catalog_path = root / "catalogo.json"
        self.index_path = self.public / "index.json"

        territory = box(X0, Y0, X0 + 10000, Y0 + 10000)
        _write(
            self.out / "13.gpkg",
            {
                "T13_01_TerminoMunicipal": _frame(
                    [territory], cod_mun=["14021"], nombre=["Córdoba"]
                )
            },
        )
        self.curvas = _frame(
            [
                MultiLineString([[(X0 + 100, Y0 + 100), (X0 + 5000, Y0 + 4000)]]),
                MultiLineString([[(X0 + 200, Y0 + 9000), (X0 + 6000, Y0 + 9500)]]),
            ],
            dera_fid=[20, 10],
            dera_recortada=[True, False],
            nombre=["B", None],
            cota=[100.0, float("nan")],
            fecha=["2020-01-01", None],
        )
        # Anillo exterior horario en origen: debe salir antihorario (RFC 7946).
        cw = Polygon(
            [
                (X0 + 1000, Y0 + 1000),
                (X0 + 1000, Y0 + 3000),
                (X0 + 3000, Y0 + 3000),
                (X0 + 3000, Y0 + 1000),
            ]
        )
        self.nucleos = _frame([cw], nombre=["Núcleo"])
        _write(self.out / "1.gpkg", {"T01_03_CurvaNivel": self.curvas})
        _write(self.out / "7.gpkg", {"T07_07_NucleosUrbanos_pol": self.nucleos})

        self.report: dict[str, Any] = {
            "estado": "correcta",
            "ejecucion": {"fecha": "2026-12-21T06:49:20Z"},
            "licencia": {"spdx": "CC-BY-4.0", "atribucion": ATTRIBUTION},
            "territorio": {"area_km2": 100.0},
            "salidas": [
                {"paquete": "01_relieve"},
                {"paquete": "07_sistema_urbano"},
                {"paquete": "13_limites_administrativos"},
            ],
            "capas": [
                _layer_report("T01_03_CurvaNivel", "01_relieve", 2),
                _layer_report("T07_07_NucleosUrbanos_pol", "07_sistema_urbano", 1),
            ],
        }
        self.manifest: dict[str, Any] = {
            "source": {
                "urls": {
                    "pagina": "https://example.org/dera",
                    "descarga": "https://example.org/dl",
                },
                "source_updated": "2026-06-18",
                "packages": [
                    {"id": "01_relieve", "gpkg": "1.gpkg"},
                    {"id": "07_sistema_urbano", "gpkg": "7.gpkg"},
                    {"id": "13_limites_administrativos", "gpkg": "13.gpkg"},
                ],
            },
            "territory": {
                "layer": "T13_01_TerminoMunicipal",
                "field": "cod_mun",
                "ine_code": "14021",
                "package": "13_limites_administrativos",
            },
            "license": {
                "spdx": "CC-BY-4.0",
                "evidence_url": EVIDENCE,
                "attribution": ATTRIBUTION,
            },
            "layers": [
                _manifest_layer("T01_03_CurvaNivel", "01_relieve", "Curvas literales."),
                _manifest_layer(
                    "T07_07_NucleosUrbanos_pol", "07_sistema_urbano", "Núcleos."
                ),
            ],
        }
        self.catalog: dict[str, Any] = {
            "comun": {"productor": "IECA", "ambito": ["Municipio de Córdoba"]},
            "temas": [{"id": "relieve", "nombre": "Relieve", "icono": "relieve"}],
            "datasets": [
                {
                    "id": "dera-relieve",
                    "paquete": "01_relieve",
                    "titulo": "DERA · Relieve",
                    "descripcion": "Curvas.",
                    "temas": ["relieve"],
                    "color": "#8a5a2b",
                    "capas": [{"id": "T01_03_CurvaNivel", "nombre": "Curvas de nivel"}],
                },
                {
                    "id": "dera-sistema-urbano",
                    "paquete": "07_sistema_urbano",
                    "titulo": "DERA · Sistema urbano",
                    "descripcion": "Núcleos.",
                    "temas": ["movilidad-transporte"],
                    "color": "#c2410c",
                    "capas": [
                        {"id": "T07_07_NucleosUrbanos_pol", "nombre": "Núcleos urbanos"}
                    ],
                },
            ],
        }
        index = {
            "schema_version": "1.0",
            "descargado": "2026-12-17",
            "temas": [MUNICIPAL_THEME],
            "datasets": [MUNICIPAL],
        }
        self.index_bytes = (
            (json.dumps(index, ensure_ascii=False, indent=2) + "\n")
            .replace("\n", "\r\n")
            .encode("utf-8")
        )
        self.index_path.write_bytes(self.index_bytes)
        self.save()

    def save(self) -> None:
        (self.out / "informe.json").write_text(
            json.dumps(self.report), encoding="utf-8"
        )
        self.manifest_path.write_text(json.dumps(self.manifest), encoding="utf-8")
        self.catalog_path.write_text(json.dumps(self.catalog), encoding="utf-8")

    @property
    def config(self) -> PublishConfig:
        return PublishConfig(
            self.out, self.manifest_path, self.catalog_path, self.public
        )

    def publish(self) -> Any:
        self.save()
        return run_publication(self.config)

    def geojson(self, dataset: str, resource: str) -> dict[str, Any]:
        path = self.public / "dera" / dataset / f"{resource}.geojson"
        return json.loads(path.read_text(encoding="utf-8"))  # type: ignore[no-any-return]

    def assert_untouched(self) -> None:
        assert self.index_path.read_bytes() == self.index_bytes
        assert not (self.public / "dera").exists()


@pytest.fixture
def env(tmp_path: Path) -> Env:
    return Env(tmp_path)


def test_resource_id() -> None:
    assert resource_id("T03_01_Rio") == "t03-01-rio"
    assert resource_id("T11_09_RedNatura_ZEC") == "t11-09-rednatura-zec"


def test_publish_reprojects_orders_and_keeps_attributes(env: Env) -> None:
    result = env.publish()
    assert [layer.relative_path for layer in result.layers] == [
        "dera/dera-relieve/t01-03-curvanivel.geojson",
        "dera/dera-sistema-urbano/t07-07-nucleosurbanos-pol.geojson",
    ]
    data = env.geojson("dera-relieve", "t01-03-curvanivel")
    assert data["type"] == "FeatureCollection"
    assert [f["properties"]["dera_fid"] for f in data["features"]] == [10, 20]
    first, second = data["features"]
    assert first["properties"] == {
        "cota": None,
        "dera_fid": 10,
        "dera_recortada": False,
        "fecha": None,
        "nombre": None,
    }
    assert second["properties"]["dera_recortada"] is True
    assert second["properties"]["cota"] == 100
    # Reproyección con tolerancia (6 decimales ≈ 0,1 m) y orden lon/lat.
    lon, lat = TO_WGS.transform(X0 + 100, Y0 + 100)
    start = second["geometry"]["coordinates"][0][0]
    assert start[0] == pytest.approx(lon, abs=1e-6)
    assert start[1] == pytest.approx(lat, abs=1e-6)
    assert -5 < start[0] < -4 and 37 < start[1] < 38
    for feature in data["features"]:
        for line in feature["geometry"]["coordinates"]:
            for x, y in line:
                assert round(x, 6) == x and round(y, 6) == y


def test_polygons_follow_rfc7946_orientation(env: Env) -> None:
    env.publish()
    data = env.geojson("dera-sistema-urbano", "t07-07-nucleosurbanos-pol")
    polygon = shape(data["features"][0]["geometry"])
    assert polygon.exterior.is_ccw


def test_counts_stats_and_index_entries(env: Env) -> None:
    result = env.publish()
    index = json.loads(env.index_path.read_text(encoding="utf-8"))
    assert [d["id"] for d in index["datasets"]] == [
        "movilidad-cartografia",
        "dera-relieve",
        "dera-sistema-urbano",
    ]
    assert [t["id"] for t in index["temas"]] == ["movilidad-transporte", "relieve"]
    dataset = index["datasets"][1]
    assert dataset["licencia"] == {
        "id": "CC-BY-4.0",
        "nombre": "Creative Commons Atribución 4.0",
        "url": EVIDENCE,
    }
    assert dataset["atribucion"] == ATTRIBUTION
    assert dataset["actualizado"] == "2026-06-18"
    assert dataset["fuente_url"] == "https://example.org/dera"
    resource = dataset["recursos"][0]
    content = result.layers[0].content
    assert resource["id"] == "t01-03-curvanivel"
    assert resource["descripcion"] == "Curvas literales."
    assert (
        resource["archivo"]
        == "data/catalogo/dera/dera-relieve/t01-03-curvanivel.geojson"
    )
    assert resource["entidades"] == 2
    assert resource["geometria"] == ["MultiLineString"]
    assert resource["bytes"] == len(content)
    assert resource["sha256"] == hashlib.sha256(content).hexdigest()
    west, south, east, north = resource["bbox"]
    assert west < east and south < north
    assert len(resource["transformaciones"]) == 3
    assert "T13_01_TerminoMunicipal" in resource["transformaciones"][0]
    assert "EPSG:4326" in resource["transformaciones"][1]
    assert "qurtuba-geohub-data" in resource["transformaciones"][2]


def test_publication_is_deterministic(env: Env) -> None:
    first = env.publish()
    hashes = {layer.relative_path: layer.resource["sha256"] for layer in first.layers}
    index_first = env.index_path.read_bytes()
    second = env.publish()
    assert hashes == {
        layer.relative_path: layer.resource["sha256"] for layer in second.layers
    }
    assert env.index_path.read_bytes() == index_first
    on_disk = (env.public / first.layers[0].relative_path).read_bytes()
    assert hashlib.sha256(on_disk).hexdigest() == hashes[first.layers[0].relative_path]


def test_index_merge_keeps_municipal_data_and_line_endings(env: Env) -> None:
    env.publish()
    raw = env.index_path.read_bytes()
    assert raw.endswith(b"\r\n") and b"\n" not in raw.replace(b"\r\n", b"")
    index = json.loads(raw)
    assert index["descargado"] == "2026-12-17"
    assert index["datasets"][0] == MUNICIPAL
    assert index["temas"][0] == MUNICIPAL_THEME
    # La parte municipal conserva sus bytes (mismo texto serializado).
    municipal_text = json.dumps(MUNICIPAL, ensure_ascii=False, indent=2).replace(
        "\n", "\r\n"
    )
    indented = "\r\n".join("    " + line for line in municipal_text.split("\r\n"))
    assert indented.encode("utf-8") in raw


def test_merge_index_replaces_previous_dera_entries() -> None:
    stale = {
        "temas": [MUNICIPAL_THEME, {"id": "relieve", "nombre": "Viejo"}],
        "datasets": [MUNICIPAL, {"id": "dera-relieve", "titulo": "Viejo"}],
    }
    theme = {"id": "relieve", "nombre": "Nuevo"}
    dataset = {"id": "dera-relieve", "titulo": "Nuevo"}
    merged = merge_index(stale, [theme], [dataset])
    assert merged["temas"] == [MUNICIPAL_THEME, theme]
    assert merged["datasets"] == [MUNICIPAL, dataset]
    assert merge_index(merged, [theme], [dataset]) == merged
    with pytest.raises(PublishError, match="prefijo"):
        merge_index(stale, [], [{"id": "otro", "titulo": "x"}])


def test_fails_when_report_is_not_correct(env: Env) -> None:
    env.report["estado"] = "con_errores"
    with pytest.raises(PublishError, match="estado"):
        env.publish()
    env.assert_untouched()


def test_fails_for_layer_not_included_or_without_license(env: Env) -> None:
    env.manifest["layers"][0]["inclusion"] = "review_required"
    with pytest.raises(PublishError, match="included"):
        env.publish()
    env.assert_untouched()
    env.manifest["layers"][0]["inclusion"] = "included"
    env.manifest["layers"][0]["license"]["status"] = (
        "general_terms_with_third_party_notice"
    )
    with pytest.raises(PublishError, match="verified_by_general_terms"):
        env.publish()
    env.assert_untouched()


def test_fails_for_layer_not_in_manifest(env: Env) -> None:
    env.catalog["datasets"][0]["capas"].append(
        {"id": "T01_99_Inexistente", "nombre": "X"}
    )
    with pytest.raises(PublishError, match="manifiesto"):
        env.publish()
    env.assert_untouched()


def test_fails_when_count_differs_from_report(env: Env) -> None:
    env.report["capas"][0]["n_salida"] = 3
    with pytest.raises(PublishError, match="declara 3"):
        env.publish()
    env.assert_untouched()


def test_fails_for_other_crs(env: Env) -> None:
    other = env.curvas.set_crs("EPSG:25829", allow_override=True)
    _write(env.out / "1.gpkg", {"T01_03_CurvaNivel": other})
    with pytest.raises(PublishError, match="CRS"):
        env.publish()
    env.assert_untouched()


def test_fails_for_geometry_outside_territory(env: Env) -> None:
    far = _frame([Point(X0 + 20000, Y0 + 20000).buffer(10)], nombre=["Fuera"])
    _write(env.out / "7.gpkg", {"T07_07_NucleosUrbanos_pol": far})
    with pytest.raises(PublishError, match="fuera del término"):
        env.publish()
    env.assert_untouched()


def test_fails_for_invalid_geometry(env: Env) -> None:
    bow_tie = Polygon([(X0, Y0), (X0 + 100, Y0 + 100), (X0 + 100, Y0), (X0, Y0 + 100)])
    _write(
        env.out / "7.gpkg",
        {"T07_07_NucleosUrbanos_pol": _frame([bow_tie], nombre=["Lazo"])},
    )
    with pytest.raises(PublishError, match="inválidas"):
        env.publish()
    env.assert_untouched()


def test_fails_for_truncated_geopackage(env: Env) -> None:
    gpkg = env.out / "1.gpkg"
    gpkg.write_bytes(gpkg.read_bytes()[:2000])
    with pytest.raises(PublishError):
        env.publish()
    env.assert_untouched()


def test_failure_in_second_layer_writes_nothing(env: Env) -> None:
    env.report["capas"][1]["n_salida"] = 5
    with pytest.raises(PublishError):
        env.publish()
    env.assert_untouched()


def test_previous_publication_survives_a_failed_run(env: Env) -> None:
    env.publish()
    before = {
        path: path.read_bytes()
        for path in sorted(env.public.rglob("*"))
        if path.is_file()
    }
    broken = copy.deepcopy(env.report)
    env.report["capas"][0]["n_salida"] = 99
    with pytest.raises(PublishError):
        env.publish()
    assert before == {
        path: path.read_bytes()
        for path in sorted(env.public.rglob("*"))
        if path.is_file()
    }
    env.report = broken
    env.publish()


def test_cli_publish_exit_codes(env: Env, capsys: pytest.CaptureFixture[str]) -> None:
    env.save()
    args = [
        "publish",
        "--out",
        str(env.out),
        "--manifest",
        str(env.manifest_path),
        "--catalog",
        str(env.catalog_path),
        "--public",
        str(env.public),
    ]
    assert main(args) == 0
    assert "Publicadas 2 capas" in capsys.readouterr().out
    env.report["estado"] = "con_errores"
    env.save()
    assert main(args) == 1
    assert "Error:" in capsys.readouterr().err


def test_nan_attributes_produce_strict_json(env: Env) -> None:
    env.publish()
    text = (env.public / "dera/dera-relieve/t01-03-curvanivel.geojson").read_text(
        encoding="utf-8"
    )
    assert "NaN" not in text and "Infinity" not in text
    json.loads(text, parse_constant=lambda name: pytest.fail(name))
