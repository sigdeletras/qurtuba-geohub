import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Catalogo } from "./catalogo-data";
import { significadoFecha, textoFecha } from "./catalogo-fechas";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

/** Etiquetas y explicaciones aprobadas en la especificación (P4). */
const APROBADOS = {
  municipal: [
    "Ficha municipal modificada",
    "Última modificación de la ficha en el portal municipal. Los datos pueden ser anteriores.",
  ],
  dera: [
    "DERA actualizado",
    "Última actualización de DERA en conjunto. Algunos recursos usan fuentes anteriores: consulta su descripción.",
  ],
  cdau: [
    "Registro más reciente",
    "Fecha del registro más reciente. La fuente no publica una fecha para el conjunto.",
  ],
  espand: [
    "Producto actualizado",
    "Última actualización que indica la página del producto.",
  ],
  openrta: [
    "Datos actualizados",
    "Última actualización de los datos que declara la API de OPEN RTA.",
  ],
} as const;

describe("significado de la fecha", () => {
  it("cada conjunto del índice tiene registrado el significado de su fuente", () => {
    expect(catalogo.datasets).toHaveLength(29);
    for (const { id } of catalogo.datasets) {
      const fuente = /^(dera|cdau|espand|openrta)-/.exec(id)?.[1] ?? "municipal";
      const [etiqueta, explicacion] = APROBADOS[fuente as keyof typeof APROBADOS];
      expect(significadoFecha(id), id).toEqual({ etiqueta, explicacion });
    }
  });

  it("no inventa significado para un conjunto sin registrar", () => {
    expect(significadoFecha("conjunto-nuevo")).toBeNull();
    expect(textoFecha({ id: "conjunto-nuevo", actualizado: "2026-01-02" })).toBe(
      "Actualizado: 02/01/2026",
    );
  });

  it("une etiqueta y fecha, o avisa de que no hay fecha", () => {
    expect(textoFecha({ id: "dera-servicios", actualizado: "2026-06-18" })).toBe(
      "DERA actualizado: 18/06/2026",
    );
    expect(textoFecha({ id: "dera-servicios", actualizado: null })).toBe(
      "Fecha no disponible",
    );
  });
});
