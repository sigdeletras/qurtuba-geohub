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

  it("falla si un dataset municipal usa el prefijo reservado", () => {
    expect(() =>
      conservarDera(anterior, [], [dataset("dera-hidrografia", [])]),
    ).toThrow("prefijo reservado");
    expect(() => conservarDera(anterior, [], [dataset("cdau-callejero", [])])).toThrow(
      "prefijo reservado",
    );
  });
});
