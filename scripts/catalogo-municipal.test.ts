import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolverReferencia } from "../src/catalogo-data";
import {
  comprobarTemas,
  nombreRecurso,
  recursosPublicables,
  REPARTO,
  repartirConjuntos,
} from "./catalogo-municipal.mjs";

const local = {
  id: "a",
  integration_mode: "local_copy",
  license: { status: "verified_by_general_terms" },
  permissions: { redistribute: true },
};
const excluido = {
  id: "b",
  integration_mode: "external_reference",
  license: { status: "verified_by_general_terms", exclusion: "personal_data" },
  permissions: { redistribute: false },
};

describe("recursosPublicables", () => {
  it("omite los recursos con exclusión", () => {
    expect(recursosPublicables({ resources: [local, excluido] })).toEqual([local]);
  });

  it("deja sin recursos un conjunto con todo excluido", () => {
    expect(recursosPublicables({ resources: [excluido] })).toEqual([]);
  });

  it("se detiene ante un recurso no redistribuible sin exclusión", () => {
    const sinPermiso = { ...local, permissions: { redistribute: false } };
    const referencia = { ...excluido, license: { status: "unknown" } };
    for (const recurso of [sinPermiso, referencia]) {
      expect(() => recursosPublicables({ resources: [recurso] })).toThrow(
        "Recurso no redistribuible",
      );
    }
  });
});

describe("nombreRecurso", () => {
  it("limpia el nombre del CKAN", () => {
    expect(nombreRecurso("Localización fuentes (VISUALIZACIÓN)")).toBe("Fuentes");
  });

  it("usa el nombre curado cuando existe", () => {
    expect(nombreRecurso("C.P.A.P.Mayores", "C.P.A. de mayores")).toBe(
      "C.P.A. de mayores",
    );
  });
});

describe("comprobarTemas", () => {
  const temas = [{ id: "uno" }];

  it("acepta temas existentes", () => {
    expect(() => comprobarTemas([{ id: "x", temas: ["uno"] }], temas)).not.toThrow();
  });

  it("falla ante un tema que no está en el índice", () => {
    expect(() => comprobarTemas([{ id: "x", temas: ["uno", "dos"] }], temas)).toThrow(
      "Tema inexistente en x: dos",
    );
  });
});

describe("repartirConjuntos", () => {
  const recurso = (id: string) => ({ ...local, id });
  const conjunto = (id: string, ...ids: string[]) => ({
    id,
    resources: ids.map(recurso),
  });
  const reparto = { mixto: { nuevo: ["b", "a"], previo: ["c"] } };
  const conjuntos = [conjunto("mixto", "a", "b", "c"), conjunto("previo", "p")];

  it("reparte en el orden indicado y añade tras los recursos propios", () => {
    const publicados = repartirConjuntos(conjuntos, reparto);

    expect(publicados.map((p) => [p.id, p.origen.id])).toEqual([
      ["nuevo", "mixto"],
      ["previo", "previo"],
    ]);
    expect(publicados.map((p) => p.recursos.map((r) => r.id))).toEqual([
      ["b", "a"],
      ["p", "c"],
    ]);
  });

  it("falla ante un recurso publicable sin conjunto asignado", () => {
    expect(() =>
      repartirConjuntos([conjunto("mixto", "a", "b", "c", "d")], reparto),
    ).toThrow("Recurso sin conjunto asignado: mixto/d");
  });

  it("falla ante un recurso asignado dos veces", () => {
    expect(() =>
      repartirConjuntos(conjuntos, { mixto: { uno: ["a", "b"], dos: ["c", "a"] } }),
    ).toThrow("Recurso asignado dos veces: mixto/a");
  });

  it("falla ante un recurso asignado que no existe", () => {
    expect(() => repartirConjuntos([conjunto("mixto", "a", "b")], reparto)).toThrow(
      "Recurso asignado que no existe: mixto/c",
    );
  });

  it("publica el registro municipal sin el conjunto mezclado", () => {
    const registro = JSON.parse(
      readFileSync("data-pipeline/sources/ayuntamiento-cordoba/source.json", "utf8"),
    );
    const publicados = repartirConjuntos(registro.sources[0].datasets);

    expect(publicados).toHaveLength(12);
    expect(publicados.reduce((n, p) => n + p.recursos.length, 0)).toBe(35);
    expect(publicados.map((p) => p.id)).not.toContain("movilidad-cartografia");
  });

  it("coincide con las equivalencias de los enlaces antiguos", () => {
    const destinos = Object.entries(REPARTO["movilidad-cartografia"]);
    expect(destinos.flatMap(([, ids]) => ids)).toHaveLength(27);
    for (const [destino, ids] of destinos) {
      for (const id of ids) {
        expect(resolverReferencia(`movilidad-cartografia/${id}`)).toBe(
          `${destino}/${id}`,
        );
      }
    }
  });
});
