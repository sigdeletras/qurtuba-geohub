import { describe, expect, it } from "vitest";
import {
  calculatePolygonArea,
  centroideUtm30,
  projectCoordinates,
  projectToUtm30,
  puntoEnPoligono,
  type MeasurementCoordinate,
} from "./viewer-geometry";

const cuadrado = (lon: number, lat: number, lado: number): MeasurementCoordinate[] => [
  [lon, lat],
  [lon + lado, lat],
  [lon + lado, lat + lado],
  [lon, lat + lado],
  [lon, lat],
];

const EXTERIOR = cuadrado(-4.8, 37.89, 0.004);
const HUECO = cuadrado(-4.7995, 37.8905, 0.001);
const OTRO = cuadrado(-4.78, 37.9, 0.002);

const centroide = (anillos: MeasurementCoordinate[][]) =>
  centroideUtm30({ type: "Polygon", coordinates: anillos });
/** Media ponderada por área de los centroides de cada anillo; el área negativa resta. */
const ponderado = (partes: [MeasurementCoordinate[], 1 | -1][]) => {
  const pesos = partes.map(
    ([anillo, signo]) => signo * calculatePolygonArea(anillo.slice(0, -1)),
  );
  const total = pesos.reduce((suma, peso) => suma + peso, 0);
  const media = (eje: "x" | "y") =>
    partes.reduce(
      (suma, [anillo], i) => suma + centroide([anillo])[eje] * pesos[i]!,
      0,
    ) / total;
  return { x: media("x"), y: media("y") };
};
const igual = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x, 5);
  expect(a.y).toBeCloseTo(b.y, 5);
};

describe("centroide de la huella en EPSG:25830", () => {
  it("es el centro de un cuadrado", () => {
    const centro = projectToUtm30([-4.798, 37.892]);
    const { x, y } = centroide([EXTERIOR]);

    expect(Math.hypot(x - centro.x, y - centro.y)).toBeLessThan(0.01);
  });

  it("resta los huecos", () => {
    igual(
      centroide([EXTERIOR, HUECO]),
      ponderado([
        [EXTERIOR, 1],
        [HUECO, -1],
      ]),
    );
    // El hueco está al suroeste: el centroide se aleja de él.
    expect(centroide([EXTERIOR, HUECO]).x).toBeGreaterThan(centroide([EXTERIOR]).x);
  });

  it("pondera todas las partes por su área", () => {
    igual(
      centroideUtm30({ type: "MultiPolygon", coordinates: [[EXTERIOR], [OTRO]] }),
      ponderado([
        [EXTERIOR, 1],
        [OTRO, 1],
      ]),
    );
  });

  it("no depende del sentido de los anillos", () => {
    const invertido = (anillo: MeasurementCoordinate[]) => [...anillo].reverse();

    for (const anillos of [
      [invertido(EXTERIOR), HUECO],
      [EXTERIOR, invertido(HUECO)],
      [invertido(EXTERIOR), invertido(HUECO)],
    ]) {
      igual(centroide(anillos), centroide([EXTERIOR, HUECO]));
    }
  });
});

describe("inclusión por cruce de lados", () => {
  // Forma de U: el hueco entre los brazos queda fuera.
  const u = projectCoordinates([
    [-4.8, 37.89],
    [-4.79, 37.89],
    [-4.79, 37.9],
    [-4.793, 37.9],
    [-4.793, 37.893],
    [-4.797, 37.893],
    [-4.797, 37.9],
    [-4.8, 37.9],
  ]);
  const dentro = (punto: MeasurementCoordinate) =>
    puntoEnPoligono(projectToUtm30(punto), u);

  it("admite zonas cóncavas, en cualquier sentido", () => {
    expect(dentro([-4.799, 37.897])).toBe(true);
    expect(dentro([-4.795, 37.891])).toBe(true);
    expect(dentro([-4.795, 37.897])).toBe(false);
    expect(dentro([-4.81, 37.895])).toBe(false);
    expect(puntoEnPoligono(projectToUtm30([-4.799, 37.897]), [...u].reverse())).toBe(
      true,
    );
  });
});
