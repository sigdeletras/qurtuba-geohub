"""Captura y publicación de OPEN RTA con datos sintéticos (sin registros reales)."""

from __future__ import annotations

import io
import json
import urllib.request
from pathlib import Path
from typing import Any

import pytest
from pyproj import Transformer

from qurtuba_geohub_data.territorial import openrta
from qurtuba_geohub_data.territorial.cli import main
from qurtuba_geohub_data.territorial.openrta import (
    CaptureConfig,
    OpenRtaConfig,
    parse_coordinate,
    run_openrta_capture,
    run_openrta_publication,
)
from qurtuba_geohub_data.territorial.publish import PublishError

CATALOG = Path(__file__).resolve().parents[1] / "sources" / "openrta" / "catalogo.json"
CURATED = json.loads(CATALOG.read_text(encoding="utf-8"))
TYPES = [c["tipos"][0] for c in CURATED["categorias"]]
UPDATE = {"date": "2030-01-02T23:30:00.000Z"}
THEME = {"id": "otro", "nombre": "Otro"}
DATASET = {"id": "otro-conjunto", "temas": ["otro"], "recursos": []}


def record(number: int, type_id: int = 46, **values: Any) -> dict[str, Any]:
    data: dict[str, Any] = dict.fromkeys(CURATED["campos"], "-")
    data |= {
        "id": number,
        "object_type_id": type_id,
        "registration_code": f"TEST/{number:05d}",
        "name": f"Sintético {number}",
        "srid": "25830",
        "coord_x": "343000,5",
        "coord_y": "4194000.25",
        "spec_list": None,
        "tot_gen_places": 4,
    }
    return data | values


def base_records(extra: int = 0) -> list[dict[str, Any]]:
    """Un registro por categoría más ``extra`` viviendas."""
    records = [record(i + 1, type_id) for i, type_id in enumerate(TYPES)]
    return records + [record(1000 + i) for i in range(extra)]


def payload(records: list[dict[str, Any]], total: int | None = None) -> bytes:
    size = len(records)
    return json.dumps(
        {
            "hits": size,
            "total_hits": size if total is None else total,
            "schema": {},
            "results": records,
        }
    ).encode()


class Response(io.BytesIO):
    status = 200

    def __init__(self, content: bytes, content_type: str = "application/json") -> None:
        super().__init__(content)
        self.headers = {"Content-Type": content_type}


def opener_for(
    search: bytes,
    updates: list[dict[str, str]] | None = None,
    content_type: str = "application/json",
) -> Any:
    dates = iter(updates or [UPDATE, UPDATE])

    def opener(request: urllib.request.Request, timeout: float) -> Response:
        if request.full_url.endswith("/lastUpdateData"):
            return Response(json.dumps(next(dates)).encode())
        return Response(search, content_type)

    return opener


def territory(tmp_path: Path) -> Path:
    """Cuadrado de 20 km en EPSG:25830, publicado en EPSG:4326."""
    to_wgs84 = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)
    corners = [
        (333000, 4184000),
        (353000, 4184000),
        (353000, 4204000),
        (333000, 4204000),
        (333000, 4184000),
    ]
    ring = [list(to_wgs84.transform(x, y)) for x, y in corners]
    path = tmp_path / "termino.geojson"
    feature = {
        "type": "Feature",
        "properties": {"cod_mun": "14021"},
        "geometry": {"type": "Polygon", "coordinates": [ring]},
    }
    path.write_text(
        json.dumps({"type": "FeatureCollection", "features": [feature]}),
        encoding="utf-8",
    )
    return path


def setup(tmp_path: Path, records: list[dict[str, Any]]) -> OpenRtaConfig:
    public = tmp_path / "public"
    public.mkdir()
    index = {"schema_version": "1.0", "temas": [THEME], "datasets": [DATASET]}
    (public / "index.json").write_text(json.dumps(index), encoding="utf-8")
    capture(tmp_path, records)
    return OpenRtaConfig(tmp_path / "out", CATALOG, public, territory(tmp_path))


def capture(tmp_path: Path, records: list[dict[str, Any]]) -> None:
    run_openrta_capture(
        CaptureConfig(CATALOG, tmp_path / "out"),
        opener=opener_for(payload(records)),
    )


def snapshot(directory: Path) -> dict[str, bytes]:
    return {
        str(p.relative_to(directory)): p.read_bytes()
        for p in directory.rglob("*")
        if p.is_file()
    }


def features(config: OpenRtaConfig, category: str) -> list[dict[str, Any]]:
    path = config.public_dir / "openrta" / "openrta-cordoba" / f"{category}.geojson"
    return json.loads(path.read_text(encoding="utf-8"))["features"]


@pytest.mark.parametrize(
    ("value", "name", "expected"),
    [
        ("343000,5", "coord_x", (343000.5, False)),
        ("4194000.25", "coord_y", (4194000.25, False)),
        ("343000", "coord_x", (343000.0, False)),
        ("34300050", "coord_x", (343000.5, True)),
        ("419400025", "coord_y", (4194000.25, True)),
        ("4194000", "coord_y", (4194000.0, False)),
        ("343.000,5", "coord_x", (None, False)),
        (" 343000", "coord_x", (None, False)),
        ("-343000", "coord_x", (None, False)),
        ("3,43e5", "coord_x", (None, False)),
        (True, "coord_x", (None, False)),
    ],
)
def test_parse_coordinate(value: Any, name: str, expected: Any) -> None:
    assert parse_coordinate(value, name) == expected


def test_capture_saves_raw_response_and_provenance(tmp_path: Path) -> None:
    content = payload(base_records())
    info = run_openrta_capture(
        CaptureConfig(CATALOG, tmp_path), opener=opener_for(content)
    )
    assert (tmp_path / openrta.RAW_NAME).read_bytes() == content
    assert info["bytes"] == len(content)
    assert info["lastUpdateData"] == UPDATE["date"]
    assert "province=C%C3%93RDOBA" in info["url"] and "size=10000" in info["url"]
    assert sorted(p.name for p in tmp_path.iterdir()) == [
        openrta.CAPTURE_NAME,
        openrta.RAW_NAME,
    ]


@pytest.mark.parametrize(
    ("opener", "message"),
    [
        (opener_for(payload(base_records(), total=5000)), "incompleta"),
        (opener_for(payload(base_records())[:-20]), "no es JSON"),
        (opener_for(b"<html></html>", content_type="text/html"), "HTML"),
        (
            opener_for(
                payload(base_records()), [UPDATE, {"date": "2030-01-03T00:00:00Z"}]
            ),
            "cambió",
        ),
    ],
)
def test_capture_failures_keep_previous_capture(
    tmp_path: Path, opener: Any, message: str
) -> None:
    capture(tmp_path, base_records())
    before = snapshot(tmp_path / "out")
    with pytest.raises(PublishError, match=message):
        run_openrta_capture(CaptureConfig(CATALOG, tmp_path / "out"), opener=opener)
    assert snapshot(tmp_path / "out") == before


@pytest.mark.parametrize(
    "target", ["https://otro.example/x", "http://datos.juntadeandalucia.es/x"]
)
def test_redirect_only_to_same_https_host(target: str) -> None:
    request = urllib.request.Request("https://datos.juntadeandalucia.es/api")
    with pytest.raises(PublishError, match="Redirección"):
        openrta._SameHostRedirect().redirect_request(
            request, None, 302, "Found", {}, target
        )


def test_publish_is_reproducible_and_keeps_the_rest_of_the_index(
    tmp_path: Path,
) -> None:
    records = base_records(extra=2)
    records.reverse()
    records[0]["spec_list"] = ["Especialidad"]
    config = setup(tmp_path, records)
    first = run_openrta_publication(config)
    published = snapshot(config.public_dir)
    run_openrta_publication(config)
    assert snapshot(config.public_dir) == published
    assert len(first.layers) == 9

    index = json.loads(published["index.json"])
    assert index["temas"][0] == THEME and index["temas"][1]["id"] == "turismo"
    assert index["datasets"][0] == DATASET
    dataset = index["datasets"][1]
    assert dataset["id"] == "openrta-cordoba"
    assert dataset["actualizado"] == "2030-01-02"

    items = features(config, "viviendas-uso-turistico")
    ids = [f["properties"]["id"] for f in items]
    assert ids == sorted(ids)
    lon, lat = items[0]["geometry"]["coordinates"]
    assert -5 < lon < -4.5 and 37.7 < lat < 38
    assert lon == round(lon, 7)
    source = next(r for r in records if r["id"] == ids[0])
    assert items[0]["properties"] == source | {"coordenada_corregida": False}


def test_corrections_and_discards_add_up(tmp_path: Path) -> None:
    records = base_records(extra=400) + [
        record(2001, coord_y="419400025"),
        record(2002, coord_x="360000,5"),  # exterior
        record(2003, coord_x="99999999"),  # corregida fuera del término
        record(2004, coord_x="abc"),
        record(2005, coord_x=None),
        record(2006, 9, coord_x=None, coord_y=None, srid=None),
        record(2007, 99),
    ]
    config = setup(tmp_path, records)
    report = run_openrta_publication(config).report
    assert report["tipos"]["46"] == {
        "recibidos": 406,
        "publicados": 402,
        "corregidos": 1,
        "sin_coordenadas": 1,
        "mal_formada": 2,
        "exterior": 1,
        "tipo_desconocido": 0,
    }
    assert report["tipos"]["9"]["sin_coordenadas"] == 1
    assert report["tipos"]["99"]["tipo_desconocido"] == 1
    assert len(report["avisos"]) == 1
    assert report["corregidos"] == [
        {"codigo": "TEST/02001", "categoria": "viviendas-uso-turistico"}
    ]
    fixed = [
        f["properties"]
        for f in features(config, "viviendas-uso-turistico")
        if f["properties"]["coordenada_corregida"]
    ]
    assert [p["coord_y"] for p in fixed] == ["419400025"]


def without(name: str) -> dict[str, Any]:
    data = record(500)
    del data[name]
    return data


@pytest.mark.parametrize(
    ("extra", "message"),
    [
        (record(500, srid="4326"), "srid"),
        (record(500, email="a@example.org"), "contacto"),
        (record(500, phone="000"), "contacto"),
        (record(500, campo_nuevo="x"), "estructura"),
        (without("holder"), "estructura"),
        (record(1), "duplicados"),
        (record(500, coord_x="1,5"), "anómalas"),
    ],
)
def test_publish_fails_without_writing(
    tmp_path: Path, extra: dict[str, Any], message: str
) -> None:
    config = setup(tmp_path, [*base_records(), extra])
    before = snapshot(config.public_dir)
    with pytest.raises(PublishError, match=message):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == before


def test_publish_fails_with_an_empty_category(tmp_path: Path) -> None:
    config = setup(tmp_path, base_records()[1:])
    with pytest.raises(PublishError, match="sin registros"):
        run_openrta_publication(config)


def test_publish_rejects_a_tampered_capture(tmp_path: Path) -> None:
    config = setup(tmp_path, base_records())
    with (config.capture_dir / openrta.RAW_NAME).open("ab") as handle:
        handle.write(b" ")
    with pytest.raises(PublishError, match="SHA-256"):
        run_openrta_publication(config)


def test_sharp_drop_needs_explicit_acceptance(tmp_path: Path) -> None:
    config = setup(tmp_path, base_records(extra=59))  # 60 viviendas
    run_openrta_publication(config)
    published = snapshot(config.public_dir)

    capture(tmp_path, base_records(extra=47))  # 48: pierde justo el 20 %
    run_openrta_publication(config)

    (config.public_dir / "index.json").write_bytes(published["index.json"])
    capture(tmp_path, base_records(extra=46))  # 47: pierde más del 20 %
    before = snapshot(config.public_dir)
    with pytest.raises(PublishError, match="accept-drop"):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == before
    config.accept_drop = True
    assert len(run_openrta_publication(config).layers) == 9


def test_cli_returns_error_code(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    code = main(["publish-openrta", "--capture", str(tmp_path)])
    assert code == 1
    assert "Error:" in capsys.readouterr().err
