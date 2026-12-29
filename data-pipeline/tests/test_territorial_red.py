"""Pruebas de la red a pie con geometrías sintéticas y de la red publicada."""

from __future__ import annotations

import gzip
import hashlib
import json
import math
from pathlib import Path
from typing import Any

import pytest
import red_referencia as referencia
from pyproj import Transformer

from qurtuba_geohub_data.territorial import red
from qurtuba_geohub_data.territorial.publish import PublishError
from qurtuba_geohub_data.territorial.red import (
    CROSSING,
    NODE_NEAR_LINE,
    OVERLAP,
    SHARED_INTERIOR,
    Crossing,
    Network,
    Point,
    RedConfig,
    Tramo,
    build_network,
    main,
    review_sample,
    run_red,
)

LICENSE = {"id": "CC-BY-4.0", "nombre": "CC BY 4.0", "url": "https://example.org"}
TO_LONLAT = Transformer.from_crs(25830, 4258, always_xy=True)
# Origen de las geometrías sintéticas escritas a disco: centro de Córdoba (m).
BASE = (343_000.0, 4_194_000.0)


def tramo(identifier: int, *points: Point, tipo: str = "CALLE") -> Tramo:
    return Tramo(identifier, list(points), tipo)


def edges_of(network: Network, identifier: int) -> list[list[Point]]:
    return [
        e.points
        for e in network.edges
        if network.tramos[e.tramo].id_tramo == identifier
    ]


def components(network: Network) -> int:
    return len(set(network.component.values()))


# --- Escenario 2: extremo en un vértice intermedio ------------------------------


def test_parte_el_tramo_en_el_vertice_donde_termina_otro() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (500, 0), (1000, 0)),
            tramo(2, (500, 0), (500, 700)),
        ]
    )

    assert edges_of(network, 1) == [[(0, 0), (500, 0)], [(500, 0), (1000, 0)]]
    assert network.split_tramos == 1
    assert network.joins == []
    assert components(network) == 1


def test_conserva_los_vertices_intermedios_de_cada_arista() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (100, 50), (200, 0), (300, 50), (400, 0)),
            tramo(2, (200, 0), (200, 900)),
        ]
    )

    assert edges_of(network, 1) == [
        [(0, 0), (100, 50), (200, 0)],
        [(200, 0), (300, 50), (400, 0)],
    ]


# --- Unión de extremos sueltos --------------------------------------------------


def test_une_un_extremo_suelto_a_medio_metro_partiendo_el_otro_tramo() -> None:
    network = build_network(
        [tramo(1, (0, 0), (1000, 0)), tramo(2, (500, 5), (500, 700))]
    )

    assert edges_of(network, 1) == [[(0, 0), (500, 0)], [(500, 0), (1000, 0)]]
    assert edges_of(network, 2) == [[(500, 0), (500, 5), (500, 700)]]
    assert [j.gap for j in network.joins] == [5]
    assert components(network) == 1


def test_no_une_un_extremo_a_mas_de_medio_metro() -> None:
    network = build_network(
        [tramo(1, (0, 0), (1000, 0)), tramo(2, (500, 6), (500, 700))]
    )

    assert network.joins == []
    assert components(network) == 2


def test_dos_extremos_sueltos_proximos_se_unen_una_sola_vez() -> None:
    network = build_network(
        [tramo(1, (0, 0), (1000, 0)), tramo(2, (1003, 0), (2000, 0))]
    )

    assert len(network.joins) == 1
    assert components(network) == 1


def test_un_extremo_suelto_se_une_a_la_linea_mas_cercana() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (1000, 0)),
            tramo(2, (0, 7), (1000, 7)),
            tramo(3, (500, 4), (500, 5), (900, 5)),
        ]
    )

    target = network.tramos[network.joins[0].target].id_tramo
    assert (target, network.joins[0].gap) == (2, 3)


# --- Escenario 3: cruces sin vértice común --------------------------------------


def test_no_conecta_los_cruces_sin_vertice_comun() -> None:
    network = build_network(
        [tramo(1, (0, 0), (1000, 0)), tramo(2, (500, -500), (500, 500))]
    )

    assert len(network.edges) == 2
    assert components(network) == 2
    assert network.crossings == [Crossing(CROSSING, 500, 0, 0, 1)]


def test_no_conecta_un_cruce_con_el_nodo_mas_cercano_a_mas_de_medio_metro() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (1000, 0)),
            tramo(2, (500, -500), (500, 6)),
            tramo(3, (500, 6), (500, 500)),
        ]
    )

    assert network.connections == []
    assert components(network) == 2
    assert [c.category for c in network.crossings] == [CROSSING]


# --- Escenario 9: conexión en nodos y vértices comunes --------------------------


@pytest.mark.parametrize("gap", [0, 1, 5])
def test_conecta_un_nodo_no_suelto_con_el_tramo_que_pasa_a_su_lado(gap: int) -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (1000, 0)),
            tramo(2, (500, -500), (500, gap)),
            tramo(3, (500, gap), (500, 500)),
        ]
    )

    assert network.joins == []
    assert [(c.category, c.gap) for c in network.connections] == [(NODE_NEAR_LINE, gap)]
    assert edges_of(network, 1) == [[(0, 0), (500, gap)], [(500, gap), (1000, 0)]]
    assert components(network) == 1
    assert network.crossings == []


def test_conecta_un_vertice_interior_comun_partiendo_ambos_tramos() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (500, 0), (1000, 0)),
            tramo(2, (500, -500), (500, 0), (500, 500)),
        ]
    )

    assert [c.category for c in network.connections] == [SHARED_INTERIOR]
    assert len(network.edges) == 4
    assert network.split_tramos == 2
    assert components(network) == 1
    assert network.crossings == []


def test_un_vertice_comun_tambien_conecta_un_tercer_tramo_cercano() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (500, 0), (1000, 0)),
            tramo(2, (500, -500), (500, 0), (500, 500)),
            tramo(3, (100, -396), (900, 404)),
        ]
    )

    assert [(c.category, c.a, c.b) for c in network.connections] == [
        (SHARED_INTERIOR, 0, 1),
        (NODE_NEAR_LINE, 0, 2),
    ]
    assert len(network.edges) == 6
    assert components(network) == 1


def test_no_conecta_un_nodo_que_solo_se_acerca_al_desviar_la_linea() -> None:
    # El nodo (400, -6) está a 0,6 m de la línea; al hacerla pasar por (500, -4), a
    # menos de 0,5 m. El umbral se aplica a la separación anterior al desvío.
    network = build_network(
        [
            tramo(1, (0, 0), (1000, 0)),
            tramo(2, (500, -500), (500, -4)),
            tramo(3, (500, -4), (600, -500)),
            tramo(4, (400, -500), (400, -6)),
            tramo(5, (400, -6), (300, -500)),
        ]
    )

    assert [c.node for c in network.connections] == [(500, -4)]
    assert components(network) == 2
    assert network.crossings == [Crossing(NODE_NEAR_LINE, 400, -6, 3, 0)]


def test_senala_las_conexiones_con_puentes_o_tuneles() -> None:
    bridge = tramo(1, (0, 0), (500, 0), (1000, 0))
    bridge.situacion = "PUENTE"
    network = build_network([bridge, tramo(2, (500, -500), (500, 0), (500, 500))])

    assert network.connections[0].levels == ("PUENTE", "SUPERFICIE")
    report = red.build_report(network, b"", 0)
    assert len(report["conexiones_en_nodos"]["con_puente_o_tunel"]) == 1


# --- Escenario 4: tipos excluidos -----------------------------------------------


def test_excluye_autovias_y_enlaces() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (500, 0), (1000, 0)),
            tramo(2, (500, 0), (500, 900), tipo="AUTOVIA"),
            tramo(3, (500, 0), (900, 900), tipo="ENLACE"),
        ]
    )

    assert [t.id_tramo for t in network.tramos] == [1]
    assert network.excluded == {"AUTOVIA": 1, "ENLACE": 1}
    # Un tramo excluido tampoco parte a los demás.
    assert len(network.edges) == 1


# --- Escenario 7: componentes ---------------------------------------------------


def test_conserva_y_marca_los_componentes_no_principales() -> None:
    network = build_network(
        [
            tramo(1, (0, 0), (300, 0)),
            tramo(2, (5000, 0), (6000, 0)),
            tramo(3, (6000, 0), (7000, 0)),
        ]
    )

    assert network.component[(5000, 0)] == network.component[(7000, 0)] == 0
    assert network.component[(0, 0)] == network.component[(300, 0)] == 1


def test_la_longitud_se_redondea_hacia_arriba() -> None:
    network = build_network(
        [tramo(1, (0, 0), (30, 40)), tramo(2, (1000, 0), (1001, 1))]
    )

    assert [e.length for e in network.edges] == [50, 2]


def test_no_depende_del_orden_de_entrada_ni_la_modifica() -> None:
    tramos = [
        tramo(1, (0, 0), (1000, 0)),
        tramo(2, (500, 4), (500, 700)),
        tramo(3, (502, -3), (500, -700)),
    ]
    first, second = build_network(tramos), build_network(tramos[::-1])

    assert first == second
    assert tramos[0].points == [(0, 0), (1000, 0)]


def test_la_muestra_de_revision_es_reproducible() -> None:
    crossings = [Crossing(CROSSING, i, 0, i, i + 1) for i in range(200)]
    crossings += [Crossing(OVERLAP, i, 1, i, i + 1) for i in range(20)]
    sample = review_sample(crossings)

    assert sample == review_sample(crossings)
    assert len(sample) == len(set(sample)) == 50
    assert {c.category for c in sample} == {CROSSING}


# --- Ejecución completa ---------------------------------------------------------


def write_public(public: Path, *lines: tuple[int, str, list[Point]]) -> RedConfig:
    """Catálogo mínimo con tramos dados en metros respecto a ``BASE``."""
    features = [
        {
            "type": "Feature",
            "properties": {
                "id_tramo": identifier,
                "nom_tip_vi": tipo,
                "nom_via": "A-1",
                "situacion": "SUPERFICIE",
            },
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    TO_LONLAT.transform(BASE[0] + x, BASE[1] + y) for x, y in points
                ],
            },
        }
        for identifier, tipo, points in lines
    ]
    content = json.dumps({"type": "FeatureCollection", "features": features}).encode()
    archivo = "data/catalogo/cdau/cdau-callejero/tramo.geojson"
    path = public / archivo
    path.parent.mkdir(parents=True)
    path.write_bytes(content)
    resource = {
        "id": "tramo",
        "archivo": archivo,
        "sha256": hashlib.sha256(content).hexdigest(),
        "entidades": len(features),
    }
    dataset = {
        "id": "cdau-callejero",
        "actualizado": "2026-10-21",
        "licencia": LICENSE,
        "atribucion": "Fuente: CDAU",
        "fuente_url": "https://example.org",
        "productor": "IECA",
        "recursos": [resource],
    }
    config = RedConfig(public, public.parent / "review")
    config.index_path.write_text(json.dumps({"datasets": [dataset]}), encoding="utf-8")
    return config


@pytest.fixture
def config(tmp_path: Path) -> RedConfig:
    return write_public(
        tmp_path / "public",
        (2, "CALLE", [(50, 0), (50, 80)]),
        (1, "CALLE", [(0, 0), (50, 0), (100, 0)]),
        (3, "AUTOVIA", [(0, 0), (0, 900)]),
        (4, "CAMINO", [(20, -30), (20, 30)]),
    )


def assert_nothing_written(config: RedConfig) -> None:
    assert not config.output_path.exists()
    assert not config.review_dir.exists()


def test_genera_la_misma_salida_byte_a_byte(config: RedConfig) -> None:
    first = run_red(config)
    written = config.output_path.read_bytes()
    second = run_red(config)

    assert written == first.content == second.content
    assert config.output_path.read_bytes() == written
    assert b"\r" not in written


def test_declara_procedencia_licencia_parametros_y_recuentos(config: RedConfig) -> None:
    data = json.loads(run_red(config).content)

    assert data["version_esquema"] == 1
    assert data["crs"] == "EPSG:25830"
    assert data["licencia"] == LICENSE
    assert data["atribucion"].startswith("Fuente: CDAU. Producto modificado")
    assert "modificado" in data["modificaciones"]
    assert data["fecha_datos"] == "2026-10-21"
    index = json.loads(config.index_path.read_text(encoding="utf-8"))
    resource = index["datasets"][0]["recursos"][0]
    assert data["origen"]["sha256"] == resource["sha256"]
    assert data["parametros"]["tipos_excluidos"] == ["AUTOVIA", "ENLACE"]
    counts = data["recuentos"]
    assert counts["tramos_incluidos"] == 3
    assert counts["tramos_excluidos"] == {"AUTOVIA": 1, "ENLACE": 0}
    assert counts["tramos_partidos"] == 1
    assert counts["componentes"] == 2
    # 50 + 50 + 80 + 60 m medidos en EPSG:25830, no con el atributo longitud.
    assert counts["longitud_total_dm"] == pytest.approx(2400, abs=8)


def test_escribe_los_cruces_en_wgs84_para_revision(config: RedConfig) -> None:
    run_red(config)
    review = json.loads(
        (config.review_dir / "cruces.geojson").read_text(encoding="utf-8")
    )

    assert len(review["features"]) == 1
    feature = review["features"][0]
    expected = TO_LONLAT.transform(BASE[0] + 20, BASE[1])
    assert feature["geometry"]["coordinates"] == pytest.approx(expected, abs=2e-6)
    properties = feature["properties"]
    assert properties["categoria"] == CROSSING
    assert (properties["id_tramo_a"], properties["id_tramo_b"]) == (1, 4)
    assert (properties["tipo_a"], properties["tipo_b"]) == ("CALLE", "CAMINO")


def test_no_escribe_si_el_sha256_no_coincide(
    config: RedConfig, capsys: pytest.CaptureFixture[str]
) -> None:
    path = config.public_dir / "data/catalogo/cdau/cdau-callejero/tramo.geojson"
    path.write_bytes(path.read_bytes() + b"\n")

    args = ["--public", str(config.public_dir), "--review", str(config.review_dir)]
    assert main(args) == 1
    assert "SHA-256" in capsys.readouterr().err
    assert_nothing_written(config)


def test_no_escribe_si_se_supera_el_presupuesto(
    config: RedConfig, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(red, "MAX_GZIP_BYTES", 100)
    with pytest.raises(PublishError, match="gzip"):
        run_red(config)
    assert_nothing_written(config)


def test_no_escribe_si_la_validacion_de_la_salida_falla(
    config: RedConfig, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(red, "_ceil_length", lambda points: 1)
    with pytest.raises(PublishError, match="incoherente"):
        run_red(config)
    assert_nothing_written(config)


def test_un_fallo_conserva_la_red_anterior(
    config: RedConfig, monkeypatch: pytest.MonkeyPatch
) -> None:
    previous = run_red(config).content
    monkeypatch.setattr(red, "MAX_GZIP_BYTES", 100)
    with pytest.raises(PublishError):
        run_red(config)
    assert config.output_path.read_bytes() == previous


def test_rechaza_geometrias_que_no_son_linestring(tmp_path: Path) -> None:
    config = write_public(tmp_path / "public", (1, "CALLE", [(0, 0), (0, 0)]))
    with pytest.raises(PublishError, match="longitud nula"):
        run_red(config)
    assert_nothing_written(config)


# --- Red publicada --------------------------------------------------------------


@pytest.fixture(scope="module")
def published() -> dict[str, Any]:
    data: dict[str, Any] = json.loads(referencia.NETWORK_PATH.read_bytes())
    return data


def test_la_red_publicada_corresponde_al_catalogo(published: dict[str, Any]) -> None:
    _, resource, _ = red.read_source(RedConfig())
    assert published["origen"]["sha256"] == resource["sha256"]
    size = len(gzip.compress(referencia.NETWORK_PATH.read_bytes(), 9, mtime=0))
    assert size <= red.MAX_GZIP_BYTES


def test_los_pares_aleatorios_corresponden_a_la_red_publicada() -> None:
    fixture = json.loads(referencia.FIXTURE_PATH.read_text(encoding="utf-8"))
    network, digest = referencia.load_reference()
    assert fixture["red_sha256"] == digest, "Regenerar con tests/red_referencia.py"
    assert len(fixture["pares"]) >= 1000
    # Recalcular los 1.060 pares tarda unos 30 s: se comprueba uno de cada diez.
    for row in fixture["pares"][::10]:
        assert network.distance(row[:4]) == pytest.approx(row[4], abs=0.01)


def test_ninguna_distancia_es_menor_que_la_linea_recta() -> None:
    rows = json.loads(referencia.FIXTURE_PATH.read_text(encoding="utf-8"))["pares"]
    reached = [row for row in rows if not isinstance(row[4], str)]
    assert len(reached) > 900
    for row in reached:
        assert math.isfinite(row[4])
        assert row[4] >= referencia.straight_line(row[:4]) - 0.5
