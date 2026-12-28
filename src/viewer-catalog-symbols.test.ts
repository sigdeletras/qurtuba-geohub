import { describe, expect, it } from "vitest";
import {
  datosEtiquetas,
  imagenPunto,
  imagenTrama,
  puntoInterior,
  TRAMAS,
} from "./viewer-catalog-symbols";

const anillo = (puntos: [number, number][]): GeoJSON.Position[] => [
  ...puntos,
  puntos[0]!,
];
const cuadrado = (x: number, y: number, l: number): GeoJSON.Position[] =>
  anillo([
    [x, y],
    [x + l, y],
    [x + l, y + l],
    [x, y + l],
  ]);

describe("imágenes de simbología", () => {
  it("genera un mosaico por trama con huecos y color", () => {
    for (const { id } of TRAMAS) {
      const { width, height, data } = imagenTrama(id, "#ff0000");
      expect(data).toHaveLength(width * height * 4);
      const pintados = data.filter((v, i) => i % 4 === 3 && v === 255).length;
      expect(pintados).toBeGreaterThan(0);
      if (id !== "solido") expect(pintados).toBeLessThan(width * height);
    }
  });

  it("dibuja relleno en el centro, borde fuera y esquinas transparentes", () => {
    const base = {
      radio: 8,
      relleno: "#ff0000",
      contorno: "#0000ff",
      opacidadRelleno: 0.5,
      opacidadContorno: 1,
    };
    for (const forma of ["circulo", "cuadrado", "triangulo", "rombo"] as const) {
      const { width, data } = imagenPunto({ ...base, forma });
      const centro = (Math.floor(width / 2) * width + Math.floor(width / 2)) * 4;
      expect([...data.slice(centro, centro + 4)]).toEqual([255, 0, 0, 128]);
      expect(data[3]).toBe(0);
      expect(data.some((v, i) => i % 4 === 2 && v === 255)).toBe(true);
    }
  });
});

describe("punto de etiqueta", () => {
  it("cae dentro de un polígono cóncavo cuyo centro de caja queda fuera", () => {
    const u = anillo([
      [0, 0],
      [3, 0],
      [3, 3],
      [2, 3],
      [2, 1],
      [1, 1],
      [1, 3],
      [0, 3],
    ]);
    const [x, y] = puntoInterior({ type: "Polygon", coordinates: [u] })!;
    expect(y < 1 || x < 1 || x > 2).toBe(true);
    expect(x > 0 && x < 3 && y > 0 && y < 3).toBe(true);
  });

  it("evita los huecos y elige la parte mayor de un multipolígono", () => {
    const [x, y] = puntoInterior({
      type: "Polygon",
      coordinates: [cuadrado(0, 0, 10), cuadrado(3, 3, 4)],
    })!;
    expect(x > 3 && x < 7 && y > 3 && y < 7).toBe(false);
    const mayor = puntoInterior({
      type: "MultiPolygon",
      coordinates: [[cuadrado(0, 0, 1)], [cuadrado(20, 20, 5)]],
    })!;
    expect(mayor[0]).toBeGreaterThan(20);
  });

  it("reduce a texto la envoltura HTML guardada como objeto", () => {
    const geometry: GeoJSON.Point = { type: "Point", coordinates: [1, 1] };
    const entidad = (value: string): GeoJSON.Feature => ({
      type: "Feature",
      properties: { description: { "@type": "html", value } },
      geometry,
    });
    const { features } = datosEtiquetas(
      {
        type: "FeatureCollection",
        features: [entidad("<b>Centro</b>"), entidad('<img src="x.png">')],
      },
      "description",
    );
    expect(features.map((f) => f.properties!._etiqueta)).toEqual(["Centro"]);
  });

  it("conserva líneas y puntos, reduce polígonos y omite vacíos", () => {
    const entidad = (nombre: unknown, geometry: GeoJSON.Geometry): GeoJSON.Feature => ({
      type: "Feature",
      properties: { nombre },
      geometry,
    });
    const punto: GeoJSON.Point = { type: "Point", coordinates: [1, 1] };
    const { features } = datosEtiquetas(
      {
        type: "FeatureCollection",
        features: [
          entidad("<b>Río</b>", {
            type: "LineString",
            coordinates: [
              [0, 0],
              [1, 1],
            ],
          }),
          entidad("Zona", { type: "Polygon", coordinates: [cuadrado(0, 0, 2)] }),
          entidad("x".repeat(80), punto),
          entidad("", punto),
          entidad(null, punto),
        ],
      },
      "nombre",
    );
    expect(features.map((f) => f.properties!._tipo)).toEqual([
      "linea",
      "area",
      "punto",
    ]);
    expect(features[0]!.properties!._etiqueta).toBe("Río");
    expect(features[1]!.geometry.type).toBe("Point");
    expect(String(features[2]!.properties!._etiqueta)).toHaveLength(61);
  });
});
