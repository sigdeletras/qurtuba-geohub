"""Cálculo de referencia de distancias por la red a pie, independiente del navegador.

Localiza los puntos por fuerza bruta (todos los segmentos, sin índice espacial) y
resuelve los caminos con ``heapq``. Genera pares origen-destino aleatorios con semilla
fija para contrastar ``src/red-peatonal.ts``. No son recorridos de referencia: no
dicen nada sobre si la red representa bien la ciudad.

Regenerar tras cambiar la red::

    uv run --directory data-pipeline python tests/red_referencia.py
"""

from __future__ import annotations

import hashlib
import heapq
import json
import math
import random
from pathlib import Path
from typing import Any

import numpy as np
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[2]
NETWORK_PATH = ROOT / "public" / "data" / "red" / "cdau-peatonal.json"
FIXTURE_PATH = Path(__file__).parent / "fixtures" / "red" / "pares-aleatorios.json"
SEED = 225
NEAR_PAIRS = 1000
FAR_PAIRS = 60
MAX_ACCESS_M = 50.0
NO_NETWORK_ORIGIN = "sin-red-cercana:origen"
NO_NETWORK_DESTINATION = "sin-red-cercana:destino"
UNREACHABLE = "no-alcanzable"

_TO_UTM = Transformer.from_crs(4258, 25830, always_xy=True)
_TO_LONLAT = Transformer.from_crs(25830, 4258, always_xy=True)


class Reference:
    def __init__(self, data: dict[str, Any]) -> None:
        ox, oy = data["origen_coordenadas"]
        nodes = [
            ((x + ox) / 10, (y + oy) / 10)
            for x, y in zip(data["nodos"]["x"], data["nodos"]["y"], strict=True)
        ]
        edges = data["aristas"]
        self.graph: dict[int, list[tuple[int, float]]] = {}
        self.ends: list[tuple[int, int, float]] = []
        self.lines: list[list[tuple[float, float]]] = []
        starts, stops, owners, offsets = [], [], [], []
        cursor = 0
        for e, (a, b, dm, inner) in enumerate(
            zip(
                edges["desde"],
                edges["hasta"],
                edges["longitud"],
                edges["n_intermedios"],
                strict=True,
            )
        ):
            line = [nodes[a]]
            for _ in range(inner):
                dx, dy = edges["intermedios"][cursor : cursor + 2]
                line.append((line[-1][0] + dx / 10, line[-1][1] + dy / 10))
                cursor += 2
            line.append(nodes[b])
            self.lines.append(line)
            self.ends.append((a, b, dm / 10))
            self.graph.setdefault(a, []).append((b, dm / 10))
            self.graph.setdefault(b, []).append((a, dm / 10))
            along = 0.0
            for p, q in zip(line, line[1:], strict=False):
                starts.append(p)
                stops.append(q)
                owners.append(e)
                offsets.append(along)
                along += math.dist(p, q)
        self.start = np.array(starts)
        self.delta = np.array(stops) - self.start
        self.square = (self.delta**2).sum(axis=1)
        self.owner = owners
        self.offset = offsets

    def snap(self, lon: float, lat: float) -> tuple[int, float, float] | None:
        """Arista, posición a lo largo y acceso; ``None`` a más de 50 m."""
        point = np.array(_TO_UTM.transform(lon, lat))
        t = ((point - self.start) * self.delta).sum(axis=1) / self.square
        t = np.clip(t, 0, 1)
        gaps = np.hypot(*(self.start + self.delta * t[:, None] - point).T)
        i = int(gaps.argmin())
        if gaps[i] > MAX_ACCESS_M:
            return None
        along = self.offset[i] + float(t[i]) * math.sqrt(self.square[i])
        return self.owner[i], along, float(gaps[i])

    def distance(self, pair: list[float]) -> float | str:
        origin, destination = self.snap(*pair[:2]), self.snap(*pair[2:4])
        if origin is None:
            return NO_NETWORK_ORIGIN
        if destination is None:
            return NO_NETWORK_DESTINATION
        # Grafo ampliado con dos nodos virtuales: origen (-1) y destino (-2).
        (eo, so, go), (ed, sd, gd) = origin, destination
        ao, bo, lo = self.ends[eo]
        ad, bd, ld = self.ends[ed]
        exits: dict[int, list[float]] = {}
        exits.setdefault(ad, []).append(sd + gd)
        exits.setdefault(bd, []).append(ld - sd + gd)
        queue = [(go + so, ao), (go + lo - so, bo)]
        if eo == ed:
            queue.append((go + abs(so - sd) + gd, -2))
        heapq.heapify(queue)
        done: set[int] = set()
        while queue:
            cost, node = heapq.heappop(queue)
            if node == -2:
                return cost
            if node in done:
                continue
            done.add(node)
            for extra in exits.get(node, ()):
                heapq.heappush(queue, (cost + extra, -2))
            for other, weight in self.graph[node]:
                if other not in done:
                    heapq.heappush(queue, (cost + weight, other))
        return UNREACHABLE


def load_reference() -> tuple[Reference, str]:
    content = NETWORK_PATH.read_bytes()
    return Reference(json.loads(content)), hashlib.sha256(content).hexdigest()


def random_pairs(reference: Reference) -> list[list[float]]:
    """Pares cerca de la red (la mitad a menos de 1,5 km entre sí) y algunos lejos."""
    rng = random.Random(SEED)
    weights = [length for _, _, length in reference.ends]
    middles = np.array([line[len(line) // 2] for line in reference.lines])

    def near(edge: int, low: float, high: float) -> tuple[float, float]:
        line = reference.lines[edge]
        i = rng.randrange(len(line) - 1)
        t, angle, radius = (
            rng.random(),
            rng.uniform(0, math.tau),
            rng.uniform(low, high),
        )
        x = line[i][0] + t * (line[i + 1][0] - line[i][0]) + radius * math.cos(angle)
        y = line[i][1] + t * (line[i + 1][1] - line[i][1]) + radius * math.sin(angle)
        lon, lat = _TO_LONLAT.transform(x, y)
        return round(lon, 7), round(lat, 7)

    pairs: list[list[float]] = []
    for number in range(NEAR_PAIRS + FAR_PAIRS):
        low, high = (0, 45) if number < NEAR_PAIRS else (40, 400)
        origin = rng.choices(range(len(weights)), weights)[0]
        if number % 2:
            gaps = np.hypot(*(middles - middles[origin]).T)
            destination = rng.choice(np.flatnonzero(gaps < 1500).tolist())
        else:
            destination = rng.choices(range(len(weights)), weights)[0]
        pairs.append([*near(origin, low, high), *near(destination, low, high)])
    return pairs


def straight_line(pair: list[float]) -> float:
    return math.dist(_TO_UTM.transform(*pair[:2]), _TO_UTM.transform(*pair[2:4]))


def main() -> None:
    reference, digest = load_reference()
    rows = []
    for pair in random_pairs(reference):
        result = reference.distance(pair)
        rows.append([*pair, round(result, 3) if isinstance(result, float) else result])
    header = {
        "descripcion": "Pares aleatorios [lon1, lat1, lon2, lat2, metros o estado]",
        "generador": "data-pipeline/tests/red_referencia.py",
        "semilla": SEED,
        "red_sha256": digest,
    }
    text = json.dumps(header, ensure_ascii=False, indent=1)[:-2]
    text += ',\n "pares": [\n'
    text += ",\n".join(f"  {json.dumps(row)}" for row in rows) + "\n ]\n}\n"
    FIXTURE_PATH.parent.mkdir(parents=True, exist_ok=True)
    FIXTURE_PATH.write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(rows)} pares escritos en {FIXTURE_PATH}")


if __name__ == "__main__":
    main()
