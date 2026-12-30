// @vitest-environment node
// Entorno sin DOM: el módulo debe poder ejecutarse en un Web Worker.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  computeRedReach,
  loadRedPeatonal,
  locateOnRed,
  parseRedPeatonal,
  redDistanceTo,
  type RedPeatonal,
  type RedReach,
} from "./red-peatonal";
import { projectToUtm30, type MeasurementCoordinate } from "./viewer-measurements-2d";

const BASE: MeasurementCoordinate = [-4.78, 37.88];
const base = projectToUtm30(BASE);
/** Origen de coordenadas de la red sintética, en decímetros. */
const ORIGIN = [Math.round(base.x * 10), Math.round(base.y * 10)];

/** Longitud/latitud de un punto dado en metros respecto al origen sintético. */
function at(x: number, y: number): MeasurementCoordinate {
  const target = { x: ORIGIN[0] / 10 + x, y: ORIGIN[1] / 10 + y };
  let [lon, lat] = BASE;
  for (let i = 0; i < 8; i += 1) {
    const here = projectToUtm30([lon, lat]);
    lon += (target.x - here.x) / 87_900;
    lat += (target.y - here.y) / 111_000;
  }
  return [lon, lat];
}

type EdgeInput = [from: number, to: number, inner?: [number, number][]];

/** Fichero sintético; coordenadas en metros. */
function redFile(
  nodes: [x: number, y: number, component: number][],
  edges: EdgeInput[],
) {
  const inner: number[] = [];
  const length = edges.map(([from, to, middle = []]) => {
    const line = [nodes[from], ...middle, nodes[to]].map(([x, y]) => [x * 10, y * 10]);
    let total = 0;
    line.slice(1).forEach(([x, y], i) => {
      total += Math.hypot(x - line[i][0], y - line[i][1]);
      if (i < middle.length) {
        inner.push(x - line[i][0], y - line[i][1]);
      }
    });
    return Math.ceil(total - 1e-6);
  });
  return {
    version_esquema: 1,
    crs: "EPSG:25830",
    unidad: "dm",
    atribucion: "Fuente: CDAU",
    fecha_datos: "2026-10-21",
    origen_coordenadas: ORIGIN,
    nodos: {
      x: nodes.map(([x]) => x * 10),
      y: nodes.map(([, y]) => y * 10),
      componente: nodes.map(([, , component]) => component),
    },
    aristas: {
      desde: edges.map(([from]) => from),
      hasta: edges.map(([, to]) => to),
      longitud: length,
      id_tramo: edges.map((_, i) => 1000 + i),
      n_intermedios: edges.map(([, , middle = []]) => middle.length),
      intermedios: inner,
    },
  };
}

/**
 * Calle recta de 0 a 1.000 m con un nodo en 400, un ramal en «L» de 600 m desde ese
 * nodo y una calle aislada 300 m al sur.
 */
function sampleFile() {
  return redFile(
    [
      [0, 0, 0],
      [400, 0, 0],
      [1000, 0, 0],
      [700, 300, 0],
      [0, -300, 1],
      [1000, -300, 1],
    ],
    [
      [0, 1],
      [1, 2],
      [1, 3, [[400, 300]]],
      [4, 5],
    ],
  );
}

function calculated(reach: RedReach) {
  if (reach.estado !== "calculado") {
    throw new Error(`Se esperaba un cálculo y se obtuvo ${reach.estado}.`);
  }
  return reach;
}

function meters(
  red: RedPeatonal,
  from: MeasurementCoordinate,
  to: MeasurementCoordinate,
): number {
  const result = redDistanceTo(red, computeRedReach(red, from), to);
  if (result.estado !== "alcanzable") {
    throw new Error(`Destino ${result.estado}.`);
  }
  return result.distanceM;
}

describe("carga de la red a pie", () => {
  it("rechaza otra versión de esquema u otro CRS", () => {
    expect(() => parseRedPeatonal({ ...sampleFile(), version_esquema: 2 })).toThrow(
      /versión de esquema 2/,
    );
    expect(() => parseRedPeatonal({ ...sampleFile(), crs: "EPSG:4326" })).toThrow(
      /CRS EPSG:4326/,
    );
    expect(() => parseRedPeatonal({ ...sampleFile(), unidad: "m" })).toThrow(/unidad/);
  });

  it("rechaza contenido incoherente", () => {
    const wrongNode = sampleFile();
    wrongNode.aristas.hasta[0] = 99;
    expect(() => parseRedPeatonal(wrongNode)).toThrow(/nodo inexistente/);

    const wrongLength = sampleFile();
    wrongLength.aristas.longitud[0] = 3000;
    expect(() => parseRedPeatonal(wrongLength)).toThrow(/longitud de la arista 0/);

    const missingVertex = sampleFile();
    missingVertex.aristas.intermedios.pop();
    expect(() => parseRedPeatonal(missingVertex)).toThrow(/vértices intermedios/);

    const wrongComponent = sampleFile();
    wrongComponent.nodos.componente[1] = 1;
    expect(() => parseRedPeatonal(wrongComponent)).toThrow(/componentes distintos/);

    expect(() => parseRedPeatonal(null)).toThrow(/raíz/);
  });

  it("informa de un error HTTP", async () => {
    const missing = async () => new Response("", { status: 404 });
    await expect(loadRedPeatonal("./red.json", missing)).rejects.toThrow(/404/);
    const ok = async () => new Response(JSON.stringify(sampleFile()));
    expect((await loadRedPeatonal("./red.json", ok)).edgeCount).toBe(4);
  });
});

describe("distancias por la red a pie", () => {
  const red = parseRedPeatonal(sampleFile());

  it("proyecta el origen sobre la arista, no sobre el nodo más cercano", () => {
    const location = locateOnRed(red, at(250, 30));

    expect(location?.edge).toBe(0);
    expect(location?.alongM).toBeCloseTo(250, 2);
    expect(location?.accessM).toBeCloseTo(30, 2);
    // 30 de acceso + 150 hasta el nodo + 100 por la otra arista + 20 de acceso.
    expect(meters(red, at(250, 30), at(500, -20))).toBeCloseTo(300, 2);
  });

  it("sitúa puntos sobre una arista con vértices intermedios", () => {
    const location = locateOnRed(red, at(500, 310));

    expect(location?.edge).toBe(2);
    expect(location?.alongM).toBeCloseTo(400, 2);
    expect(meters(red, at(400, 100), at(500, 300))).toBeCloseTo(300, 2);
  });

  it("mide dentro de una misma arista sin pasar por sus nodos", () => {
    expect(meters(red, at(100, 0), at(180, 0))).toBeCloseTo(80, 2);
  });

  it("devuelve «sin red cercana» a más de 50 m", () => {
    expect(locateOnRed(red, at(250, -49.9))).not.toBeNull();
    expect(locateOnRed(red, at(250, -50.1))).toBeNull();

    const reach = computeRedReach(red, at(250, -50.1));
    expect(reach).toEqual({ estado: "sin-red-cercana" });
    expect(redDistanceTo(red, reach, at(250, 0))).toEqual({
      estado: "sin-red-cercana",
      extremo: "origen",
    });
    expect(redDistanceTo(red, computeRedReach(red, at(250, 0)), at(250, -60))).toEqual({
      estado: "sin-red-cercana",
      extremo: "destino",
    });
    // Fuera del huso 30N no hay red, pero tampoco un error.
    expect(computeRedReach(red, [2.17, 41.38])).toEqual({ estado: "sin-red-cercana" });
  });

  it("devuelve «no alcanzable» en un componente no conectado", () => {
    const reach = computeRedReach(red, at(250, 0));

    expect(redDistanceTo(red, reach, at(250, -300))).toEqual({
      estado: "no-alcanzable",
    });
  });

  it("no da distancia más allá del límite", () => {
    const reach = computeRedReach(red, at(0, 0), 500);

    expect(redDistanceTo(red, reach, at(499, 0)).estado).toBe("alcanzable");
    expect(redDistanceTo(red, reach, at(501, 0))).toEqual({
      estado: "fuera-de-limite",
    });
    expect(() => computeRedReach(red, at(0, 0), -1)).toThrow(RangeError);
    expect(() => computeRedReach(red, [NaN, 37])).toThrow(RangeError);
  });

  it("devuelve los tramos de arista alcanzados, incluidos los parciales", () => {
    const { stretches } = calculated(computeRedReach(red, at(300, 20), 220));

    expect(stretches.map(({ edge, idTramo, complete }) => [edge, idTramo, complete]))
      // prettier-ignore
      .toEqual([
        [0, 1000, false],
        [1, 1001, false],
        [2, 1002, false],
      ]);
    // 200 m de red: de 100 a 400 en la primera y 100 m en las que salen del nodo.
    expect(stretches[0].fromM).toBeCloseTo(100, 2);
    expect(stretches[0].toM).toBe(400);
    expect(stretches[1].fromM).toBe(0);
    expect(stretches[1].toM).toBeCloseTo(100, 2);
    expect(stretches[2].toM).toBeCloseTo(100, 2);
  });

  it("alcanza solo un trecho interior si el límite no llega a los nodos", () => {
    const { stretches } = calculated(computeRedReach(red, at(200, 0), 50));

    expect(stretches).toHaveLength(1);
    expect(stretches[0].fromM).toBeCloseTo(150, 2);
    expect(stretches[0].toM).toBeCloseTo(250, 2);
    expect(calculated(computeRedReach(red, at(200, 30), 20)).stretches).toEqual([]);
  });

  it("alcanza una arista desde ambos extremos sin cubrir su centro", () => {
    // Anillo: arista corta de 100 m y arista larga de 900 m entre los mismos nodos.
    const ring = parseRedPeatonal(
      redFile(
        [
          [0, 0, 0],
          [100, 0, 0],
        ],
        [
          [0, 1],
          [
            0,
            1,
            [
              [0, 400],
              [100, 400],
            ],
          ],
        ],
      ),
    );
    const reach = calculated(computeRedReach(ring, at(50, 0), 150));

    expect(reach.stretches.map((s) => [s.edge, s.complete])).toEqual([
      [0, true],
      [1, false],
      [1, false],
    ]);
    expect(reach.stretches[1].toM).toBeCloseTo(100, 2);
    expect(reach.stretches[2].fromM).toBeCloseTo(800, 2);
    expect(calculated(computeRedReach(ring, at(50, 0))).stretches).toHaveLength(2);
  });
});

describe("red publicada", () => {
  const read = (path: string) =>
    JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8")) as unknown;
  const red = parseRedPeatonal(read("public/data/red/cdau-peatonal.json"));
  const { pares } = read("data-pipeline/tests/fixtures/red/pares-aleatorios.json") as {
    pares: [number, number, number, number, number | string][];
  };

  it("coincide con el Dijkstra de referencia en Python y nunca baja de la recta", () => {
    expect(pares.length).toBeGreaterThanOrEqual(1000);
    let reachable = 0;
    for (const [lon1, lat1, lon2, lat2, expected] of pares) {
      const from: MeasurementCoordinate = [lon1, lat1];
      const to: MeasurementCoordinate = [lon2, lat2];
      // El límite solo ahorra tiempo: un resultado mayor saldría «fuera-de-limite».
      const limit = typeof expected === "number" ? expected + 10 : Infinity;
      const result = redDistanceTo(red, computeRedReach(red, from, limit), to);
      if (result.estado !== "alcanzable") {
        const extremo = result.estado === "sin-red-cercana" ? `:${result.extremo}` : "";
        expect(`${result.estado}${extremo}`).toBe(expected);
        continue;
      }
      reachable += 1;
      expect(Math.abs(result.distanceM - Number(expected))).toBeLessThanOrEqual(1);
      const a = projectToUtm30(from);
      const b = projectToUtm30(to);
      const straight = Math.hypot(b.x - a.x, b.y - a.y);
      expect(result.distanceM).toBeGreaterThanOrEqual(straight - 0.5);
    }
    expect(reachable).toBeGreaterThan(900);
  }, 60_000);

  it("el corte por distancia no cambia los resultados dentro del límite", () => {
    for (const [lon1, lat1, lon2, lat2, expected] of pares.slice(0, 200)) {
      const reach = computeRedReach(red, [lon1, lat1], 2000);
      const result = redDistanceTo(red, reach, [lon2, lat2]);
      if (typeof expected === "number" && expected < 1999) {
        expect(result.estado).toBe("alcanzable");
      } else if (typeof expected === "number" && expected > 2001) {
        expect(result.estado).toBe("fuera-de-limite");
      }
      if (result.estado === "alcanzable") {
        expect(result.distanceM).toBeCloseTo(Number(expected), 1);
      }
    }
  });
});
