import { describe, expect, it } from "vitest";
import {
  comprobarTemas,
  nombreRecurso,
  recursosPublicables,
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
