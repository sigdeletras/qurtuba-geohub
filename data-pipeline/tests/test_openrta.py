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
    empty = {"string": "-", "integer": 0, "number": 0, "list": None}
    data: dict[str, Any] = {n: empty[k] for n, k in CURATED["campos"].items()}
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
        run_openrta_capture(
            CaptureConfig(CATALOG, tmp_path / "out"),
            opener=opener,
            sleep=lambda _: None,
        )
    assert snapshot(tmp_path / "out") == before


SECRET = "NombreReservado"
# Respuestas completas que no son UTF-8 o JSON válido.
INVALID = [
    f'{{"date": "{SECRET}'.encode(),
    b"\xff" + SECRET.encode(),
]


def sequence_opener(
    position: str,
    bad: list[bytes],
    content_type: str = "application/json",
) -> tuple[Any, list[str]]:
    """Devuelve ``bad`` en las primeras respuestas de la petición ``position``."""
    calls: list[str] = []
    pending = list(bad)

    def opener(request: urllib.request.Request, timeout: float) -> Response:
        if request.full_url.endswith("/lastUpdateData"):
            name = "final" if "search" in calls else "inicial"
            good = json.dumps(UPDATE).encode()
        else:
            name, good = "search", payload(base_records())
        calls.append(name)
        if name == position and pending:
            return Response(pending.pop(0), content_type)
        return Response(good)

    return opener, calls


@pytest.mark.parametrize("position", ["inicial", "search", "final"])
@pytest.mark.parametrize("bad", INVALID)
def test_invalid_response_is_downloaded_again(
    tmp_path: Path, capsys: pytest.CaptureFixture[str], position: str, bad: bytes
) -> None:
    waits: list[float] = []
    opener, calls = sequence_opener(position, [bad, bad])
    info = run_openrta_capture(
        CaptureConfig(CATALOG, tmp_path), opener=opener, sleep=waits.append
    )
    assert (tmp_path / openrta.RAW_NAME).read_bytes() == payload(base_records())
    assert info["bytes"] == len(payload(base_records()))
    assert calls.count(position) == 3
    assert waits == [2.0, 4.0]
    log = capsys.readouterr().err
    assert f"intento 2 de 3, {len(bad)} bytes" in log
    assert "application/json" in log and SECRET not in log


@pytest.mark.parametrize(
    ("position", "what"),
    [
        ("inicial", "lastUpdateData"),
        ("search", "La respuesta de búsqueda"),
        ("final", "lastUpdateData"),
    ],
)
def test_always_invalid_response_fails_and_keeps_previous_capture(
    tmp_path: Path, capsys: pytest.CaptureFixture[str], position: str, what: str
) -> None:
    capture(tmp_path, base_records(extra=1))
    before = snapshot(tmp_path / "out")
    opener, calls = sequence_opener(position, INVALID[:1] * 4)
    with pytest.raises(PublishError) as error:
        run_openrta_capture(
            CaptureConfig(CATALOG, tmp_path / "out"),
            opener=opener,
            sleep=lambda _: None,
        )
    assert calls.count(position) == 3
    assert snapshot(tmp_path / "out") == before
    message = str(error.value)
    assert message.startswith(f"{what} no es JSON")
    assert f"intento 3 de 3, {len(INVALID[0])} bytes" in message
    assert "tipo de contenido application/json" in message
    log = capsys.readouterr().err
    assert log.count(f"{what}: respuesta no válida") == 3
    assert SECRET not in message + log


@pytest.mark.parametrize(("budget", "attempts"), [(1.0, 1), (3.0, 2)])
def test_invalid_response_retries_respect_the_deadline(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, budget: float, attempts: int
) -> None:
    monkeypatch.setattr(openrta, "MAX_TOTAL_SECONDS", budget)
    waits: list[float] = []
    opener, calls = sequence_opener("search", INVALID[:1] * 4)
    with pytest.raises(PublishError, match=f"intento {attempts} de 3"):
        run_openrta_capture(
            CaptureConfig(CATALOG, tmp_path), opener=opener, sleep=waits.append
        )
    assert calls.count("search") == attempts
    assert waits == [2.0][: attempts - 1]


@pytest.mark.parametrize(
    "bad",
    [
        b'{"hits": 1}',
        payload(base_records(), total=5000),
        b'{"hits": NaN}',
    ],
)
def test_parsed_or_rejected_response_is_not_retried(tmp_path: Path, bad: bytes) -> None:
    waits: list[float] = []
    opener, calls = sequence_opener("search", [bad])
    with pytest.raises(PublishError):
        run_openrta_capture(
            CaptureConfig(CATALOG, tmp_path), opener=opener, sleep=waits.append
        )
    assert calls.count("search") == 1 and not waits


def test_content_type_from_the_server_is_sanitized(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    opener, _ = sequence_opener(
        "search", INVALID[:1] * 3, "application/x\n::error::inyectado"
    )
    with pytest.raises(PublishError, match="no reconocido") as error:
        run_openrta_capture(
            CaptureConfig(CATALOG, tmp_path), opener=opener, sleep=lambda _: None
        )
    output = str(error.value) + capsys.readouterr().err
    assert "::" not in output and "inyectado" not in output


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
        record(2005, coord_x=None),  # una sola coordenada
        record(2008, coord_x=None, coord_y=None, srid=None),
        record(2006, 9, coord_x=None, coord_y=None, srid=None),
        record(2007, 99),
    ]
    config = setup(tmp_path, records)
    report = run_openrta_publication(config).report
    assert report["tipos"]["46"] == {
        "recibidos": 407,
        "publicados": 402,
        "corregidos": 1,
        "sin_coordenadas": 1,
        "mal_formada": 3,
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
        (record(500, mobile="000"), "contacto"),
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


def test_small_empty_category_is_retired_with_its_file(tmp_path: Path) -> None:
    config = setup(tmp_path, base_records())
    run_openrta_publication(config)
    camp = config.public_dir / "openrta/openrta-cordoba/campamentos-turismo.geojson"
    assert camp.exists()

    capture(tmp_path, [r for r in base_records() if r["object_type_id"] != 3])
    result = run_openrta_publication(config)
    assert result.report["retiradas"] == ["campamentos-turismo"]
    assert any("campamentos-turismo" in a for a in result.report["avisos"])
    assert not camp.exists()
    ids = [r["id"] for r in result.index["datasets"][1]["recursos"]]
    assert len(ids) == 8 and "campamentos-turismo" not in ids


@pytest.mark.parametrize(("previous", "retired"), [(49, True), (50, False)])
def test_empty_category_limit_is_50(
    tmp_path: Path, previous: int, retired: bool
) -> None:
    config = setup(tmp_path, base_records(extra=previous - 1))
    run_openrta_publication(config)
    published = snapshot(config.public_dir)
    capture(tmp_path, base_records()[1:])  # sin viviendas
    if retired:
        assert len(run_openrta_publication(config).layers) == 8
        return
    with pytest.raises(PublishError, match="accept-drop"):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == published
    config.accept_drop = True
    assert len(run_openrta_publication(config).layers) == 8


def test_category_removed_from_the_curated_list_is_not_a_drop(tmp_path: Path) -> None:
    config = setup(tmp_path, base_records(extra=59))
    run_openrta_publication(config)
    index = json.loads((config.public_dir / "index.json").read_bytes())
    old = dict(index["datasets"][1]["recursos"][0], id="retirada", entidades=80)
    index["datasets"][1]["recursos"].append(old)
    (config.public_dir / "index.json").write_text(json.dumps(index), encoding="utf-8")
    stale = config.public_dir / "openrta/openrta-cordoba/retirada.geojson"
    stale.write_text("{}", encoding="utf-8")
    run_openrta_publication(config)
    assert not stale.exists()


def test_all_categories_empty_fails(tmp_path: Path) -> None:
    config = setup(tmp_path, [record(1, 99, coord_x=None, coord_y=None)])
    with pytest.raises(PublishError, match="Ninguna"):
        run_openrta_publication(config)


def test_single_coordinate_is_malformed_and_counts_for_the_limit(
    tmp_path: Path,
) -> None:
    single = record(3000, coord_y="-", srid=None)
    config = setup(tmp_path, [*base_records(extra=100), single])
    report = run_openrta_publication(config).report
    assert report["tipos"]["46"]["mal_formada"] == 1
    assert report["tipos"]["46"]["sin_coordenadas"] == 0

    published = snapshot(config.public_dir)
    capture(tmp_path, [*base_records(), record(3000, coord_x=None)])  # 1 de 10
    with pytest.raises(PublishError, match="anómalas"):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == published


@pytest.mark.parametrize(("fixed", "fails"), [(2, False), (3, True)])
def test_corrected_records_count_for_the_limit(
    tmp_path: Path, fixed: int, fails: bool
) -> None:
    records = base_records(extra=100 - len(TYPES) - fixed) + [
        record(4000 + i, coord_y="419400025") for i in range(fixed)
    ]
    config = setup(tmp_path, records)
    if fails:
        with pytest.raises(PublishError, match="anómalas"):
            run_openrta_publication(config)
    else:
        assert len(run_openrta_publication(config).report["corregidos"]) == fixed


def test_older_capture_needs_explicit_acceptance(tmp_path: Path) -> None:
    config = setup(tmp_path, base_records())
    run_openrta_publication(config)
    published = snapshot(config.public_dir)
    older = {"date": "2030-01-01T10:00:00Z"}
    run_openrta_capture(
        CaptureConfig(CATALOG, tmp_path / "out"),
        opener=opener_for(payload(base_records()), [older, older]),
    )
    with pytest.raises(PublishError, match="accept-older"):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == published
    config.accept_older = True
    assert run_openrta_publication(config).index["datasets"][1]["actualizado"] == (
        "2030-01-01"
    )


@pytest.mark.parametrize(
    ("name", "value"),
    [
        ("tot_gen_places", "4"),
        ("tot_gen_places", 4.0),
        ("tot_gen_places", True),
        ("holder", 5),
        ("coord_x", 343000),
        ("spec_list", "Especialidad"),
        ("spec_list", [1]),
    ],
)
def test_changed_field_type_stops_publication(
    tmp_path: Path, name: str, value: Any
) -> None:
    config = setup(tmp_path, [*base_records(), record(500, **{name: value})])
    before = snapshot(config.public_dir)
    with pytest.raises(PublishError, match=f"«{name}» ya no es de tipo"):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == before


def test_null_is_allowed_in_any_field(tmp_path: Path) -> None:
    config = setup(
        tmp_path, [*base_records(), record(500, holder=None, tot_gen_ua=None)]
    )
    assert len(run_openrta_publication(config).layers) == 9


def test_messages_do_not_echo_a_strange_registration_code(tmp_path: Path) -> None:
    extra = record(500, registration_code="Nombre Apellido", srid="Calle Falsa")
    config = setup(tmp_path, [*base_records(), extra])
    with pytest.raises(PublishError) as error:
        run_openrta_publication(config)
    assert "id=500" in str(error.value)
    assert "Nombre" not in str(error.value) and "Calle" not in str(error.value)


def test_round_trip_tolerance(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    config = setup(tmp_path, base_records())
    before = snapshot(config.public_dir)
    monkeypatch.setattr(openrta, "DECIMALS", 4)  # unos 5 m de error
    with pytest.raises(PublishError, match="ida y vuelta"):
        run_openrta_publication(config)
    assert snapshot(config.public_dir) == before


def test_index_is_written_last(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    config = setup(tmp_path, base_records())
    written: list[str] = []
    original = openrta._atomic_write_bytes

    def spy(path: Path, content: bytes) -> None:
        written.append(path.name)
        original(path, content)

    monkeypatch.setattr(openrta, "_atomic_write_bytes", spy)
    run_openrta_publication(config)
    assert written[-1] == "index.json" and len(written) == 11


@pytest.mark.parametrize(
    "blocked",
    ["casas-rurales.geojson", openrta.REPORT_NAME, "index.json"],
)
def test_write_failure_restores_every_file(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    blocked: str,
) -> None:
    config = setup(tmp_path, base_records())
    run_openrta_publication(config)
    capture(tmp_path, [r for r in base_records(extra=3) if r["object_type_id"] != 3])
    before = snapshot(tmp_path)
    original = openrta._atomic_write_bytes
    failed: list[str] = []

    def failing(path: Path, content: bytes) -> None:
        if path.name == blocked and not failed:
            failed.append(path.name)
            raise PermissionError(13, "Permiso denegado")
        original(path, content)

    monkeypatch.setattr(openrta, "_atomic_write_bytes", failing)
    code = main(
        [
            "publish-openrta",
            "--capture",
            str(config.capture_dir),
            "--public",
            str(config.public_dir),
            "--territory",
            str(config.territory),
        ]
    )
    error = capsys.readouterr().err
    assert code == 1
    assert blocked in error and "Traceback" not in error
    assert snapshot(tmp_path) == before


def test_known_update_skips_the_download(tmp_path: Path) -> None:
    def opener(request: urllib.request.Request, timeout: float) -> Response:
        assert request.full_url.endswith("/lastUpdateData")
        return Response(json.dumps(UPDATE).encode())

    config = CaptureConfig(CATALOG, tmp_path / "out", "2030-01-03T00:30:00+01:00")
    assert run_openrta_capture(config, opener=opener)["sin_cambios"] is True
    assert list((tmp_path / "out").iterdir()) == []


def test_different_known_update_captures(tmp_path: Path) -> None:
    config = CaptureConfig(CATALOG, tmp_path / "out", "2029-12-31T00:00:00Z")
    info = run_openrta_capture(config, opener=opener_for(payload(base_records())))
    assert info["registros"] == 9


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
