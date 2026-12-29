"""Red a pie derivada de los tramos del CDAU (``public/data/red/cdau-peatonal.json``).

Lee el ``tramo.geojson`` publicado (verificado por SHA-256 contra el índice del
catálogo), lo proyecta a EPSG:25830 y construye un grafo: excluye los tipos de vía no
transitables, une extremos sueltos cercanos a otra línea, hace pasar por cada nodo los
tramos que están a ≤ 0,5 m de él y parte los tramos en los nodos (extremos de tramo y
vértices compartidos). Los cruces sin vértice común y sin un nodo a ≤ 0,5 m no se
conectan; se escriben aparte para su revisión.

Todo el cálculo se hace con coordenadas enteras en decímetros. La longitud de cada
arista se redondea hacia arriba: así ninguna distancia por red puede quedar por debajo
de la distancia en línea recta entre los mismos nodos.

Todo se calcula y valida en memoria antes de escribir: si algo falla no se escribe
ningún fichero. No se modifica el catálogo.
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import math
import random
import sys
from collections import Counter
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
import shapely
from pyproj import Transformer

from .extract import pipeline_version
from .publish import (
    DECIMALS,
    PublishError,
    _atomic_write_bytes,
    _read_json,
    _reject_constant,
    _require,
)

Point = tuple[int, int]

SCHEMA_VERSION = 1
# El CDAU es EPSG:4258 y se publica como EPSG:4326 con desplazamiento nulo. Se
# proyecta desde 4258 para aplicar solo la proyección UTM, igual que
# ``projectToUtm30`` en el navegador, sin que pyproj elija un cambio de datum.
GEOGRAPHIC_CRS = "EPSG:4258"
NETWORK_CRS = "EPSG:25830"
UNITS_PER_M = 10
DATASET_ID = "cdau-callejero"
RESOURCE_ID = "tramo"
EXCLUDED_TYPES = ("AUTOVIA", "ENLACE")
JOIN_TOLERANCE_M = 0.5
MAX_GZIP_BYTES = 1_500_000
SAMPLE_SIZE = 50
SAMPLE_SEED = 225
SURFACE = "SUPERFICIE"
OTHER_LEVELS = {"PUENTE", "TUNEL"}
MODIFIED_NOTICE = "Producto modificado por Qurtuba GeoHub."

DATA_PIPELINE_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_PUBLIC = DATA_PIPELINE_ROOT.parent / "public"
DEFAULT_REVIEW = DATA_PIPELINE_ROOT / "out" / "red"
OUTPUT_NAME = "data/red/cdau-peatonal.json"

CROSSING = "cruce_sin_vertice"
NODE_NEAR_LINE = "nodo_junto_a_linea"
SHARED_INTERIOR = "vertice_interior_compartido"
OVERLAP = "solape"


@dataclass
class RedConfig:
    public_dir: Path = DEFAULT_PUBLIC
    review_dir: Path = DEFAULT_REVIEW

    @property
    def index_path(self) -> Path:
        return self.public_dir / "data" / "catalogo" / "index.json"

    @property
    def output_path(self) -> Path:
        return self.public_dir / OUTPUT_NAME


@dataclass
class Tramo:
    """Tramo del CDAU con vértices enteros en decímetros (EPSG:25830)."""

    id_tramo: int
    points: list[Point]
    tipo: str = ""
    via: str = ""
    situacion: str = SURFACE


@dataclass(frozen=True)
class Edge:
    start: Point
    end: Point
    inner: tuple[Point, ...]
    length: int
    tramo: int
    """Posición del tramo de origen en la lista de tramos."""

    @property
    def points(self) -> list[Point]:
        return [self.start, *self.inner, self.end]


@dataclass(frozen=True)
class Join:
    """Extremo suelto unido a otro tramo."""

    loose: int
    target: int
    end: Point
    at: Point
    gap: float


@dataclass(frozen=True)
class Connection:
    """Tramo conectado en un nodo que ya existía a ≤ 0,5 m o en un vértice común."""

    category: str
    node: Point
    a: int
    """Primer tramo que ya pasaba por el nodo."""
    b: int
    """Tramo conectado."""
    gap: float
    levels: tuple[str, ...]
    """Situaciones distintas de todos los tramos del nodo."""


@dataclass(frozen=True)
class Crossing:
    """Contacto geométrico entre dos tramos que la red NO conecta."""

    category: str
    x: float
    y: float
    a: int
    b: int


@dataclass
class Network:
    tramos: list[Tramo]
    edges: list[Edge]
    nodes: list[Point]
    component: dict[Point, int]
    joins: list[Join]
    connections: list[Connection]
    excluded: dict[str, int]
    split_tramos: int
    crossings: list[Crossing] = field(default_factory=list)


@dataclass
class RedResult:
    network: Network
    content: bytes
    gzip_bytes: int
    report: dict[str, Any]


# --------------------------------------------------------------------------- #
# Lectura
# --------------------------------------------------------------------------- #


def read_source(config: RedConfig) -> tuple[dict[str, Any], dict[str, Any], bytes]:
    """Devuelve dataset, recurso y contenido verificado de los tramos publicados."""
    index = _read_json(config.index_path, "index.json")
    datasets = [d for d in index.get("datasets", []) if d.get("id") == DATASET_ID]
    _require(len(datasets) == 1, f"index.json: falta el dataset {DATASET_ID}.")
    resources = [
        r for r in datasets[0].get("recursos", []) if r.get("id") == RESOURCE_ID
    ]
    _require(len(resources) == 1, f"{DATASET_ID}: falta el recurso {RESOURCE_ID}.")
    dataset, resource = datasets[0], resources[0]
    for key in ("actualizado", "licencia", "atribucion", "fuente_url", "productor"):
        _require(bool(dataset.get(key)), f"{DATASET_ID}: falta «{key}» en el índice.")
    path = config.public_dir / str(resource["archivo"])
    try:
        content = path.read_bytes()
    except OSError as exc:
        raise PublishError(f"No se puede leer {path}: {exc}") from exc
    actual = hashlib.sha256(content).hexdigest()
    _require(
        actual == resource.get("sha256"),
        f"SHA-256 de {path.name} distinto del índice "
        f"({actual} != {resource.get('sha256')}).",
    )
    return dataset, resource, content


def _dedupe(points: Iterable[Point]) -> list[Point]:
    result: list[Point] = []
    for point in points:
        if not result or result[-1] != point:
            result.append(point)
    return result


def project_tramos(content: bytes, expected: int) -> list[Tramo]:
    """Proyecta las entidades a EPSG:25830 en decímetros, ordenadas por id_tramo."""
    try:
        features = json.loads(content, parse_constant=_reject_constant)["features"]
    except (ValueError, KeyError, TypeError) as exc:
        raise PublishError(f"Los tramos no son un GeoJSON válido: {exc}") from exc
    _require(
        len(features) == expected,
        f"{len(features)} tramos leídos; el índice declara {expected}.",
    )
    transformer = Transformer.from_crs(GEOGRAPHIC_CRS, NETWORK_CRS, always_xy=True)
    tramos: list[Tramo] = []
    for feature in features:
        properties, geometry = feature["properties"], feature["geometry"]
        identifier = properties.get("id_tramo")
        _require(isinstance(identifier, int), "Hay tramos sin id_tramo entero.")
        _require(
            geometry is not None and geometry["type"] == "LineString",
            f"Tramo {identifier}: se esperaba un LineString.",
        )
        lonlat = np.asarray(geometry["coordinates"], dtype=float)
        _require(
            lonlat.ndim == 2 and lonlat.shape[0] >= 2 and lonlat.shape[1] == 2,
            f"Tramo {identifier}: coordenadas no válidas.",
        )
        x, y = transformer.transform(lonlat[:, 0], lonlat[:, 1])
        _require(
            bool(np.isfinite(x).all() and np.isfinite(y).all()),
            f"Tramo {identifier}: coordenadas fuera del ámbito de {NETWORK_CRS}.",
        )
        points = _dedupe(
            (round(float(px) * UNITS_PER_M), round(float(py) * UNITS_PER_M))
            for px, py in zip(x, y, strict=True)
        )
        _require(
            len(points) >= 2,
            f"Tramo {identifier}: longitud nula tras redondear a 1 dm.",
        )
        tramos.append(
            Tramo(
                id_tramo=identifier,
                points=points,
                tipo=str(properties.get("nom_tip_vi") or ""),
                via=str(properties.get("nom_via") or ""),
                situacion=str(properties.get("situacion") or ""),
            )
        )
    tramos.sort(key=lambda t: t.id_tramo)
    _require(
        len({t.id_tramo for t in tramos}) == len(tramos), "Hay id_tramo repetidos."
    )
    return tramos


# --------------------------------------------------------------------------- #
# Construcción del grafo
# --------------------------------------------------------------------------- #


def polyline_length(points: Sequence[Point]) -> float:
    """Longitud exacta (dm) de una polilínea de vértices enteros."""
    return math.fsum(
        math.sqrt((bx - ax) ** 2 + (by - ay) ** 2)
        for (ax, ay), (bx, by) in zip(points, points[1:], strict=False)
    )


def _ceil_length(points: Sequence[Point]) -> int:
    # El margen solo evita que una longitud entera (p. ej. 3-4-5) suba 1 dm por el
    # error de coma flotante.
    return math.ceil(polyline_length(points) - 1e-6)


def _nearest_on(points: Sequence[Point], p: Point) -> tuple[float, int, Point]:
    """Distancia, segmento y punto más cercano de una polilínea, redondeado a 1 dm."""
    best = (math.inf, 0, points[0])
    for i, ((ax, ay), (bx, by)) in enumerate(zip(points, points[1:], strict=False)):
        dx, dy = bx - ax, by - ay
        t = ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy)
        t = min(1.0, max(0.0, t))
        x, y = ax + t * dx, ay + t * dy
        distance = math.hypot(p[0] - x, p[1] - y)
        if distance < best[0]:
            best = (distance, i, (round(x), round(y)))
    return best


def _tree(tramos: Sequence[Tramo]) -> Any:
    return shapely.STRtree([shapely.LineString(t.points) for t in tramos])


def join_loose_ends(tramos: list[Tramo]) -> list[Join]:
    """Une cada extremo suelto con el tramo más cercano a ≤ 0,5 m (modifica la lista).

    Un extremo es suelto si ningún otro vértice de la red ocupa su posición. La
    proyección se inserta como vértice en el tramo de destino y el tramo suelto se
    prolonga hasta ella. El orden es el de ``id_tramo`` y, dentro de cada tramo,
    primero el inicio; los empates se resuelven por ``id_tramo``.
    """
    tolerance = JOIN_TOLERANCE_M * UNITS_PER_M
    count = Counter(p for t in tramos for p in t.points)
    tree = _tree(tramos)
    joins: list[Join] = []
    for position, tramo in enumerate(tramos):
        for at_start in (True, False):
            end = tramo.points[0 if at_start else -1]
            if count[end] > 1:
                continue
            # Margen: los tramos ya prolongados o con vértices insertados se
            # separan de la geometría indexada menos de 0,6 m.
            candidates = tree.query(
                shapely.Point(end), predicate="dwithin", distance=tolerance + 6
            )
            best: tuple[float, int, int, Point] | None = None
            for other in sorted(int(c) for c in candidates):
                if other == position:
                    continue
                gap, segment, at = _nearest_on(tramos[other].points, end)
                if gap <= tolerance and (best is None or gap < best[0]):
                    best = (gap, other, segment, at)
            if best is None:
                continue
            gap, other, segment, at = best
            target = tramos[other].points
            if at not in (target[segment], target[segment + 1]):
                target.insert(segment + 1, at)
                count[at] += 1
            if at != end:
                tramo.points.insert(0 if at_start else len(tramo.points), at)
                count[at] += 1
            joins.append(Join(position, other, end, at, gap))
    return joins


def find_nodes(tramos: Sequence[Tramo]) -> set[Point]:
    """Extremos de tramo y vértices comunes a dos o más tramos."""
    nodes = {p for t in tramos for p in (t.points[0], t.points[-1])}
    uses = Counter(p for t in tramos for p in set(t.points))
    return nodes | {p for p, count in uses.items() if count > 1}


def connect_at_nodes(tramos: list[Tramo]) -> list[Connection]:
    """Conecta en cada nodo los tramos situados a ≤ 0,5 m (modifica la lista).

    El nodo se inserta como vértice en el tramo que no pasa por él, que se desvía como
    máximo esa distancia. No crea nodos nuevos. La separación se mide antes de desviar
    ninguna línea: así el resultado no depende del orden y ninguna conexión supera el
    umbral por acumulación. Los contactos que aparezcan solo por el desvío no se
    conectan; ``find_crossings`` los señala.
    """
    tolerance = JOIN_TOLERANCE_M * UNITS_PER_M
    ends = {p for t in tramos for p in (t.points[0], t.points[-1])}
    nodes = sorted(find_nodes(tramos))
    users: dict[Point, list[int]] = {p: [] for p in nodes}
    for position, tramo in enumerate(tramos):
        for p in set(tramo.points):
            if p in users:
                users[p].append(position)

    def connection(category: str, node: Point, b: int, gap: float) -> Connection:
        others = [u for u in users[node] if u != b]
        levels = tuple(sorted({tramos[u].situacion for u in (*others, b)}))
        return Connection(category, node, min(others), b, gap, levels)

    result = [
        connection(SHARED_INTERIOR, node, other, 0)
        for node in nodes
        if node not in ends
        for other in sorted(users[node])[1:]
    ]
    found = _tree(tramos).query(
        shapely.points(nodes), predicate="dwithin", distance=tolerance
    )
    pairs = [
        (nodes[n], other)
        for n, other in sorted(zip(*(axis.tolist() for axis in found), strict=True))
        if nodes[n] not in tramos[other].points
    ]
    gaps = [_nearest_on(tramos[other].points, node)[0] for node, other in pairs]
    for (node, other), gap in zip(pairs, gaps, strict=True):
        _, segment, _ = _nearest_on(tramos[other].points, node)
        tramos[other].points.insert(segment + 1, node)
        result.append(connection(NODE_NEAR_LINE, node, other, gap))
        users[node].append(other)
    return result


def split_edges(tramos: Sequence[Tramo]) -> tuple[list[Edge], int]:
    """Parte los tramos en cada nodo."""
    nodes = find_nodes(tramos)
    edges: list[Edge] = []
    split = 0
    for position, tramo in enumerate(tramos):
        points = tramo.points
        cuts = [
            i for i, p in enumerate(points) if i in (0, len(points) - 1) or p in nodes
        ]
        split += len(cuts) > 2
        for first, last in zip(cuts, cuts[1:], strict=False):
            piece = points[first : last + 1]
            edges.append(
                Edge(
                    piece[0],
                    piece[-1],
                    tuple(piece[1:-1]),
                    _ceil_length(piece),
                    position,
                )
            )
    return edges, split


def find_components(edges: Sequence[Edge]) -> dict[Point, int]:
    """Componente de cada nodo; 0 es el de mayor longitud."""
    parent: dict[Point, Point] = {}

    def root(p: Point) -> Point:
        parent.setdefault(p, p)
        while parent[p] != p:
            parent[p] = parent[parent[p]]
            p = parent[p]
        return p

    for edge in edges:
        a, b = root(edge.start), root(edge.end)
        if a != b:
            parent[max(a, b)] = min(a, b)
    lengths: Counter[Point] = Counter()
    for edge in edges:
        lengths[root(edge.start)] += edge.length
    order = sorted(lengths, key=lambda r: (-lengths[r], r))
    rank = {r: i for i, r in enumerate(order)}
    return {p: rank[root(p)] for p in list(parent)}


def find_crossings(tramos: Sequence[Tramo], edges: Sequence[Edge]) -> list[Crossing]:
    """Contactos entre tramos distintos que la red no conecta, por categoría.

    - ``cruce_sin_vertice``: se cruzan lejos (> 0,5 m) de cualquier nodo de ambos.
    - ``solape``: comparten un trecho sin nodos comunes que lo delimiten.
    - ``nodo_junto_a_linea``: un nodo quedó a ≤ 0,5 m de un tramo que no pasa por él
      solo porque ``connect_at_nodes`` desvió ese tramo.
    """
    tolerance = JOIN_TOLERANCE_M * UNITS_PER_M
    found: list[Crossing] = []
    lines = np.array([shapely.LineString(e.points) for e in edges], dtype=object)
    tree = shapely.STRtree(lines)

    node_set = {p for e in edges for p in (e.start, e.end)}
    nodes = sorted(node_set)
    owner: dict[Point, int] = {}
    vertices = [set(t.points) for t in tramos]
    for edge in edges:
        for p in (edge.start, edge.end):
            owner[p] = min(owner.get(p, edge.tramo), edge.tramo)
    near: dict[tuple[int, Point], None] = {}
    pairs = tree.query(shapely.points(nodes), predicate="dwithin", distance=tolerance)
    for n, e in sorted(zip(*(axis.tolist() for axis in pairs), strict=True)):
        node, tramo = nodes[n], edges[e].tramo
        if node not in vertices[tramo] and (tramo, node) not in near:
            near[(tramo, node)] = None
            found.append(Crossing(NODE_NEAR_LINE, node[0], node[1], owner[node], tramo))

    left, right = tree.query(lines, predicate="intersects")
    seen: set[tuple[str, int, int, float, float]] = set()
    for i, j in sorted(zip(left.tolist(), right.tolist(), strict=True)):
        a, b = edges[i], edges[j]
        if i >= j or a.tramo == b.tramo:
            continue
        ends = {a.start, a.end, b.start, b.end}
        common = vertices[a.tramo] & vertices[b.tramo] & node_set
        for part in shapely.get_parts(shapely.intersection(lines[i], lines[j])):
            # Un contacto a ≤ 0,5 m de un nodo común ya está conectado; en un solape,
            # han de estarlo sus dos extremos.
            if all(
                any(math.dist(p, xy) <= tolerance for p in common)
                for xy in (part.coords[0], part.coords[-1])
            ):
                continue
            if part.geom_type != "Point":
                middle = part.interpolate(0.5, normalized=True)
                x, y, category = middle.x, middle.y, OVERLAP
            else:
                x, y = part.x, part.y
                if any(
                    math.dist(p, (x, y)) <= tolerance
                    and ((a.tramo, p) in near or (b.tramo, p) in near)
                    for p in ends
                ):
                    continue  # ya registrado como nodo_junto_a_linea
                category = CROSSING
            first, second = sorted((a.tramo, b.tramo))
            key = (category, first, second, round(x, 3), round(y, 3))
            if key not in seen:
                seen.add(key)
                found.append(Crossing(category, x, y, first, second))
    found.sort(key=lambda c: (c.category, c.a, c.b, c.x, c.y))
    return found


def build_network(tramos: Sequence[Tramo]) -> Network:
    """Construye la red a partir de tramos proyectados. No modifica la entrada."""
    excluded = {name: 0 for name in EXCLUDED_TYPES}
    included: list[Tramo] = []
    for tramo in sorted(tramos, key=lambda t: t.id_tramo):
        if tramo.tipo in excluded:
            excluded[tramo.tipo] += 1
        else:
            included.append(
                Tramo(
                    tramo.id_tramo,
                    list(tramo.points),
                    tramo.tipo,
                    tramo.via,
                    tramo.situacion,
                )
            )
    _require(bool(included), "No queda ningún tramo tras las exclusiones.")
    joins = join_loose_ends(included)
    connections = connect_at_nodes(included)
    edges, split = split_edges(included)
    component = find_components(edges)
    return Network(
        tramos=included,
        edges=edges,
        nodes=sorted(component),
        component=component,
        joins=joins,
        connections=connections,
        excluded=excluded,
        split_tramos=split,
        crossings=find_crossings(included, edges),
    )


# --------------------------------------------------------------------------- #
# Serialización
# --------------------------------------------------------------------------- #


def network_counts(network: Network) -> dict[str, Any]:
    by_component: Counter[int] = Counter()
    for edge in network.edges:
        by_component[network.component[edge.start]] += edge.length
    total = sum(by_component.values())
    connected = Counter(c.category for c in network.connections)
    return {
        "tramos_incluidos": len(network.tramos),
        "tramos_excluidos": dict(network.excluded),
        "tramos_partidos": network.split_tramos,
        "uniones_extremos": len(network.joins),
        "conexiones_nodo_junto_a_linea": connected[NODE_NEAR_LINE],
        "conexiones_vertice_compartido": connected[SHARED_INTERIOR],
        "nodos": len(network.nodes),
        "aristas": len(network.edges),
        "componentes": len(by_component),
        "longitud_total_dm": total,
        "longitud_componente_principal_dm": by_component[0],
    }


def serialize(
    network: Network, dataset: dict[str, Any], resource: dict[str, Any]
) -> bytes:
    """JSON determinista. Los arrays de vértices son incrementos desde ``desde``."""
    index = {p: i for i, p in enumerate(network.nodes)}
    origin = (min(p[0] for p in network.nodes), min(p[1] for p in network.nodes))
    deltas: list[int] = []
    for edge in network.edges:
        previous = edge.start
        for point in edge.inner:
            deltas += (point[0] - previous[0], point[1] - previous[1])
            previous = point
    head: dict[str, Any] = {
        "version_esquema": SCHEMA_VERSION,
        "titulo": "Red a pie derivada de los tramos del CDAU",
        "fuente": dataset["productor"],
        "fuente_url": dataset["fuente_url"],
        "atribucion": f"{dataset['atribucion']}. {MODIFIED_NOTICE}",
        "modificaciones": (
            "Producto modificado a partir de la fuente: proyección a EPSG:25830, "
            "redondeo a 1 dm, exclusión de tipos de vía, unión de extremos sueltos, "
            "conexión de tramos con nodos cercanos y partición de tramos en nodos."
        ),
        "licencia": dataset["licencia"],
        "fecha_datos": dataset["actualizado"],
        "origen": {"archivo": resource["archivo"], "sha256": resource["sha256"]},
        "generador": f"qurtuba-geohub-data {pipeline_version()}",
        "crs": NETWORK_CRS,
        "unidad": "dm",
        "parametros": {
            "tipos_excluidos": list(EXCLUDED_TYPES),
            "tolerancia_union_m": JOIN_TOLERANCE_M,
            "redondeo_longitud": "hacia arriba",
        },
        "recuentos": network_counts(network),
        "origen_coordenadas": list(origin),
    }
    arrays = {
        "nodos": {
            "x": [p[0] - origin[0] for p in network.nodes],
            "y": [p[1] - origin[1] for p in network.nodes],
            "componente": [network.component[p] for p in network.nodes],
        },
        "aristas": {
            "desde": [index[e.start] for e in network.edges],
            "hasta": [index[e.end] for e in network.edges],
            "longitud": [e.length for e in network.edges],
            "id_tramo": [network.tramos[e.tramo].id_tramo for e in network.edges],
            "n_intermedios": [len(e.inner) for e in network.edges],
            "intermedios": deltas,
        },
    }
    text = json.dumps(head, ensure_ascii=False, indent=1)[:-2]
    for name, group in arrays.items():
        rows = ",\n".join(
            f'  "{key}": {json.dumps(values, separators=(",", ":"))}'
            for key, values in group.items()
        )
        text += f',\n "{name}": {{\n{rows}\n }}'
    return (text + "\n}\n").encode("utf-8")


def _validate_content(content: bytes, network: Network) -> None:
    """Decodifica el fichero y comprueba que describe exactamente la red."""
    data = json.loads(content, parse_constant=_reject_constant)
    ox, oy = data["origen_coordenadas"]
    nodes = [
        (x + ox, y + oy)
        for x, y in zip(data["nodos"]["x"], data["nodos"]["y"], strict=True)
    ]
    group = data["aristas"]
    cursor = 0
    count = 0
    for edge, a, b, length, identifier, inner in zip(
        network.edges,
        group["desde"],
        group["hasta"],
        group["longitud"],
        group["id_tramo"],
        group["n_intermedios"],
        strict=True,
    ):
        points = [nodes[a]]
        for _ in range(inner):
            dx, dy = group["intermedios"][cursor : cursor + 2]
            points.append((points[-1][0] + dx, points[-1][1] + dy))
            cursor += 2
        points.append(nodes[b])
        exact = polyline_length(points)
        _require(
            points == edge.points
            and identifier == network.tramos[edge.tramo].id_tramo
            and -1e-5 <= length - exact < 1
            and length > 0,
            f"Arista {count} (tramo {identifier}) incoherente tras serializar.",
        )
        _require(
            data["nodos"]["componente"][a] == data["nodos"]["componente"][b],
            f"Arista {count}: une dos componentes distintos.",
        )
        count += 1
    _require(cursor == len(group["intermedios"]), "Sobran vértices intermedios.")
    _require(
        set(group["desde"]) | set(group["hasta"]) == set(range(len(nodes))),
        "Hay nodos sin aristas.",
    )


# --------------------------------------------------------------------------- #
# Informe y ficheros de revisión
# --------------------------------------------------------------------------- #


def _review_geojson(
    network: Network, items: Sequence[tuple[Crossing, dict[str, Any]]]
) -> bytes:
    """Puntos en WGS84 con los datos de los dos tramos y propiedades adicionales."""
    transformer = Transformer.from_crs(NETWORK_CRS, GEOGRAPHIC_CRS, always_xy=True)
    features = []
    for item, extra in items:
        lon, lat = transformer.transform(item.x / UNITS_PER_M, item.y / UNITS_PER_M)
        properties: dict[str, Any] = {"categoria": item.category, **extra}
        for suffix, position in (("a", item.a), ("b", item.b)):
            tramo = network.tramos[position]
            properties[f"id_tramo_{suffix}"] = tramo.id_tramo
            properties[f"tipo_{suffix}"] = tramo.tipo
            properties[f"via_{suffix}"] = tramo.via
            properties[f"situacion_{suffix}"] = tramo.situacion
        features.append(
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [round(lon, DECIMALS), round(lat, DECIMALS)],
                },
                "properties": properties,
            }
        )
    rows = ",\n".join(
        json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in features
    )
    text = f'{{"type":"FeatureCollection","features":[\n{rows}\n]}}\n'
    return text.encode("utf-8")


def _crossings_geojson(network: Network, crossings: Sequence[Crossing]) -> bytes:
    return _review_geojson(network, [(c, {}) for c in crossings])


def _connections_geojson(network: Network) -> bytes:
    return _review_geojson(
        network,
        [
            (
                Crossing(c.category, *c.node, c.a, c.b),
                {
                    "separacion_m": round(c.gap / UNITS_PER_M, 3),
                    "situaciones": ", ".join(c.levels),
                },
            )
            for c in network.connections
        ],
    )


def review_sample(crossings: Sequence[Crossing]) -> list[Crossing]:
    """Muestra aleatoria reproducible de los cruces sin vértice común."""
    pool = [c for c in crossings if c.category == CROSSING]
    if len(pool) <= SAMPLE_SIZE:
        return pool
    chosen = random.Random(SAMPLE_SEED).sample(range(len(pool)), SAMPLE_SIZE)
    return [pool[i] for i in sorted(chosen)]


def build_report(network: Network, content: bytes, gzip_bytes: int) -> dict[str, Any]:
    lengths: Counter[int] = Counter()
    for edge in network.edges:
        lengths[network.component[edge.start]] += edge.length
    exact = math.fsum(polyline_length(e.points) for e in network.edges)
    total = sum(lengths.values())
    roads = Counter(
        (t.tipo, t.via) for t in network.tramos if t.via.startswith(("A-", "E-"))
    )
    nodes = set(network.nodes)
    inner_level = sorted(
        t.id_tramo
        for t in network.tramos
        if t.situacion in OTHER_LEVELS and any(p in nodes for p in t.points[1:-1])
    )
    join_level = [
        [network.tramos[j.loose].id_tramo, network.tramos[j.target].id_tramo]
        for j in network.joins
        if {network.tramos[j.loose].situacion, network.tramos[j.target].situacion}
        & OTHER_LEVELS
    ]
    categories = Counter(c.category for c in network.crossings)
    pairs = {(c.a, c.b) for c in network.crossings if c.category == CROSSING}
    return {
        "salida": {
            "bytes": len(content),
            "bytes_gzip": gzip_bytes,
            "sha256": hashlib.sha256(content).hexdigest(),
        },
        "recuentos": network_counts(network),
        "porcentaje_componente_principal": round(100 * lengths[0] / total, 2),
        "componentes_mayores_m": [
            round(length / UNITS_PER_M, 1) for _, length in sorted(lengths.items())
        ][:10],
        "exceso_por_redondeo_porcentaje": round(100 * (total - exact) / exact, 4),
        "uniones": {
            "total": len(network.joins),
            "separacion_maxima_m": round(
                max((j.gap for j in network.joins), default=0) / UNITS_PER_M, 3
            ),
            "con_puente_o_tunel": join_level,
        },
        "conexiones_en_nodos": {
            "separacion_maxima_m": round(
                max((c.gap for c in network.connections), default=0) / UNITS_PER_M, 3
            ),
            "con_puente_o_tunel": [
                {
                    "categoria": c.category,
                    "id_tramo_nodo": network.tramos[c.a].id_tramo,
                    "via_nodo": network.tramos[c.a].via,
                    "id_tramo_conectado": network.tramos[c.b].id_tramo,
                    "via_conectada": network.tramos[c.b].via,
                    "situaciones": list(c.levels),
                }
                for c in network.connections
                if OTHER_LEVELS & set(c.levels)
            ],
        },
        "puentes_o_tuneles_partidos": inner_level,
        "contactos_no_conectados": {
            name: categories[name] for name in (CROSSING, NODE_NEAR_LINE, OVERLAP)
        },
        "pares_de_tramos_sin_vertice_comun": len(pairs),
        "tipos_restantes": dict(
            sorted(Counter(t.tipo for t in network.tramos).items())
        ),
        "vias_A_o_E_incluidas": [
            {"tipo": tipo, "via": via, "tramos": n}
            for (tipo, via), n in sorted(roads.items())
        ],
    }


# --------------------------------------------------------------------------- #
# Orquestación
# --------------------------------------------------------------------------- #


def run_red(config: RedConfig) -> RedResult:
    dataset, resource, source = read_source(config)
    network = build_network(project_tramos(source, int(resource["entidades"])))
    content = serialize(network, dataset, resource)
    _validate_content(content, network)
    gzip_bytes = len(gzip.compress(content, compresslevel=9, mtime=0))
    _require(
        gzip_bytes <= MAX_GZIP_BYTES,
        f"La red ocupa {gzip_bytes} B con gzip; el máximo es {MAX_GZIP_BYTES} B.",
    )
    report = build_report(network, content, gzip_bytes)
    review = {
        "informe.json": (
            json.dumps(report, ensure_ascii=False, indent=2) + "\n"
        ).encode("utf-8"),
        "conexiones.geojson": _connections_geojson(network),
        "cruces.geojson": _crossings_geojson(network, network.crossings),
        "muestra-cruces.geojson": _crossings_geojson(
            network, review_sample(network.crossings)
        ),
    }
    # Escritura: solo tras validar todo. La red se sustituye la última.
    for name, data in review.items():
        _atomic_write_bytes(config.review_dir / name, data)
    _atomic_write_bytes(config.output_path, content)
    return RedResult(network, content, gzip_bytes, report)


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="qurtuba-build-red",
        description="Genera la red a pie a partir de los tramos CDAU publicados.",
    )
    parser.add_argument("--public", type=Path, default=DEFAULT_PUBLIC)
    parser.add_argument(
        "--review",
        type=Path,
        default=DEFAULT_REVIEW,
        help="Directorio del informe y los GeoJSON de revisión (no se publican).",
    )
    args = parser.parse_args(argv)
    config = RedConfig(args.public, args.review)
    try:
        result = run_red(config)
    except (PublishError, OSError) as exc:  # OSError: p. ej. fichero abierto en QGIS
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result.report, ensure_ascii=False, indent=2))
    print(f"Red escrita en {config.output_path}; revisión en {config.review_dir}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
