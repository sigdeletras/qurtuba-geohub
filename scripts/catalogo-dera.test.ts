import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { conservarDera } from "./catalogo-dera.mjs";

const tema = (id: string) => ({
  id,
  nombre: id,
  descripcion: "",
  icono: id,
  inspire: "",
});
const dataset = (id: string, temas: string[]) => ({ id, temas, recursos: [] });

const anterior = {
  temas: [
    tema("movilidad-transporte"),
    tema("hidrografia"),
    tema("callejero-direcciones"),
    tema("huerfano"),
  ],
  datasets: [
    dataset("movilidad-cartografia", ["movilidad-transporte"]),
    dataset("dera-hidrografia", ["hidrografia"]),
    dataset("dera-transportes", ["movilidad-transporte"]),
    dataset("cdau-callejero", ["callejero-direcciones"]),
  ],
};

describe("conservarDera", () => {
  it("añade los datasets dera-* y cdau-* y solo los temas que usan", () => {
    const resultado = conservarDera(
      anterior,
      [tema("movilidad-transporte")],
      [dataset("movilidad-cartografia", ["movilidad-transporte"])],
    );
    expect(resultado.datasets.map((d: { id: string }) => d.id)).toEqual([
      "movilidad-cartografia",
      "dera-hidrografia",
      "dera-transportes",
      "cdau-callejero",
    ]);
    expect(resultado.temas.map((t: { id: string }) => t.id)).toEqual([
      "movilidad-transporte",
      "hidrografia",
      "callejero-direcciones",
    ]);
  });

  it("no duplica un tema regenerado y funciona sin índice anterior", () => {
    const temas = [tema("hidrografia")];
    const ids = conservarDera(anterior, temas, []).temas.map(
      (t: { id: string }) => t.id,
    );
    expect(ids).toEqual([
      "hidrografia",
      "movilidad-transporte",
      "callejero-direcciones",
    ]);
    expect(conservarDera(null, temas, [])).toEqual({ temas, datasets: [] });
  });

  it("conserva los datasets espand-*", () => {
    const resultado = conservarDera(
      {
        temas: [tema("economia-actividad")],
        datasets: [dataset("espand-cordoba", ["economia-actividad"])],
      },
      [],
      [],
    );
    expect(resultado.datasets.map((d: { id: string }) => d.id)).toEqual([
      "espand-cordoba",
    ]);
    expect(resultado.temas.map((t: { id: string }) => t.id)).toEqual([
      "economia-actividad",
    ]);
  });

  it("conserva los datasets openrta-* y su temática", () => {
    const resultado = conservarDera(
      {
        temas: [tema("turismo")],
        datasets: [dataset("openrta-cordoba", ["turismo"])],
      },
      [],
      [],
    );
    expect(resultado.datasets.map((d: { id: string }) => d.id)).toEqual([
      "openrta-cordoba",
    ]);
    expect(resultado.temas.map((t: { id: string }) => t.id)).toEqual(["turismo"]);
  });

  it("falla si un dataset municipal usa el prefijo reservado", () => {
    expect(() =>
      conservarDera(anterior, [], [dataset("dera-hidrografia", [])]),
    ).toThrow("prefijo reservado");
    expect(() => conservarDera(anterior, [], [dataset("cdau-callejero", [])])).toThrow(
      "prefijo reservado",
    );
  });
});

describe("lista curada de DERA", () => {
  type Conjunto = {
    id: string;
    titulo: string;
    descripcion: string;
    temas: string[];
    color: string;
  };
  const leer = (ruta: string) => JSON.parse(readFileSync(ruta, "utf8"));
  const comunes = ({ id, titulo, descripcion, temas, color }: Conjunto) => ({
    id,
    titulo,
    descripcion,
    temas,
    color,
  });

  it("corresponde con los conjuntos dera-* publicados en el índice", () => {
    const curada = leer("data-pipeline/sources/dera/catalogo.json");
    const publicados = leer("public/data/catalogo/index.json").datasets.filter(
      (d: Conjunto) => d.id.startsWith("dera-"),
    );

    expect(
      publicados.map((d: Conjunto & { recursos: { id: string }[] }) => ({
        ...comunes(d),
        recursos: d.recursos.map((r) => r.id),
      })),
    ).toEqual(
      curada.datasets.map((d: Conjunto & { capas: { id: string }[] }) => ({
        ...comunes(d),
        recursos: d.capas.map((c) => c.id.toLowerCase().replaceAll("_", "-")),
      })),
    );
  });
});
