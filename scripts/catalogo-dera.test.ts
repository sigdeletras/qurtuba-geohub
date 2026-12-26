import { describe, expect, it } from "vitest";
import { conservarDera } from "./catalogo-dera.mjs";

const tema = (id: string) => ({ id, nombre: id, descripcion: "", icono: id, inspire: "" });
const dataset = (id: string, temas: string[]) => ({ id, temas, recursos: [] });

const anterior = {
  temas: [tema("movilidad-transporte"), tema("hidrografia"), tema("huerfano")],
  datasets: [
    dataset("movilidad-cartografia", ["movilidad-transporte"]),
    dataset("dera-hidrografia", ["hidrografia"]),
    dataset("dera-transportes", ["movilidad-transporte"]),
  ],
};

describe("conservarDera", () => {
  it("añade los datasets dera-* y solo los temas que usan", () => {
    const resultado = conservarDera(
      anterior,
      [tema("movilidad-transporte")],
      [dataset("movilidad-cartografia", ["movilidad-transporte"])],
    );
    expect(resultado.datasets.map((d: { id: string }) => d.id)).toEqual([
      "movilidad-cartografia",
      "dera-hidrografia",
      "dera-transportes",
    ]);
    expect(resultado.temas.map((t: { id: string }) => t.id)).toEqual([
      "movilidad-transporte",
      "hidrografia",
    ]);
  });

  it("no duplica un tema regenerado y funciona sin índice anterior", () => {
    const temas = [tema("hidrografia")];
    const ids = conservarDera(anterior, temas, []).temas.map((t: { id: string }) => t.id);
    expect(ids).toEqual(["hidrografia", "movilidad-transporte"]);
    expect(conservarDera(null, temas, [])).toEqual({ temas, datasets: [] });
  });

  it("falla si un dataset municipal usa el prefijo reservado", () => {
    expect(() => conservarDera(anterior, [], [dataset("dera-hidrografia", [])])).toThrow(
      "prefijo reservado",
    );
  });
});
