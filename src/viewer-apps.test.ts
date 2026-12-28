import { describe, expect, it } from "vitest";
import {
  APLICACIONES,
  COBERTURA_PNOA_CORDOBA,
  ajustarAlBbox,
  bboxValido,
  getAplicacion,
  puntoEnBbox,
  tieneModulo,
  validarAplicaciones,
  type Aplicacion,
} from "./viewer-apps";

function explorador(): Aplicacion {
  const app = getAplicacion("explorador");
  if (!app) {
    throw new Error("Falta el Explorador en el registro.");
  }
  return structuredClone(app);
}

describe("registro de aplicaciones (ADR 0012)", () => {
  it("declara las tres aplicaciones con entradas distintas", () => {
    expect(APLICACIONES.map((app) => app.id)).toEqual([
      "explorador",
      "gemelo-urbano",
      "vista-aerea-3d",
    ]);
    expect(APLICACIONES.map((app) => app.entrada)).toEqual([
      "visor.html",
      "gemelo.html",
      "vista-aerea-3d.html",
    ]);
  });

  it("es coherente con las reglas de composición", () => {
    expect(validarAplicaciones()).toEqual([]);
  });

  it("reparte los módulos según el ADR", () => {
    const [exp, gemelo, aerea] = APLICACIONES;
    for (const app of APLICACIONES) {
      expect(tieneModulo(app, "buscador")).toBe(true);
    }
    expect(exp.vistas).toEqual(["2d"]);
    expect(tieneModulo(exp, "catalogo")).toBe(true);
    expect(tieneModulo(exp, "mediciones-2d")).toBe(true);
    expect(tieneModulo(exp, "lod1")).toBe(false);
    expect(tieneModulo(exp, "pnoa-3d")).toBe(false);

    expect(gemelo.vistas).toEqual(["2d", "3d"]);
    expect(tieneModulo(gemelo, "lod1")).toBe(true);
    expect(tieneModulo(gemelo, "catalogo")).toBe(true);
    expect(tieneModulo(gemelo, "mediciones-2d")).toBe(true);
    expect(tieneModulo(gemelo, "pnoa-3d")).toBe(false);

    expect(aerea.vistas).toEqual(["3d"]);
    expect(tieneModulo(aerea, "pnoa-3d")).toBe(true);
    expect(tieneModulo(aerea, "consulta-pnoa")).toBe(true);
    expect(tieneModulo(aerea, "mapas-base")).toBe(false);
    expect(tieneModulo(aerea, "catalogo")).toBe(false);
    expect(tieneModulo(aerea, "mediciones-2d")).toBe(false);
    expect(aerea.cobertura).toBe(COBERTURA_PNOA_CORDOBA);
  });

  it("resuelve aplicaciones por id y rechaza ids desconocidos", () => {
    expect(getAplicacion("gemelo-urbano")?.nombre).toBe("Gemelo urbano");
    expect(getAplicacion("mediciones")).toBeUndefined();
    expect(getAplicacion(null)).toBeUndefined();
  });

  it("detecta una composición incoherente", () => {
    const dosVistasSinSelector = explorador();
    dosVistasSinSelector.vistas = ["2d", "3d"];
    expect(validarAplicaciones([dosVistasSinSelector]).join(" ")).toContain(
      "selector 2D/3D",
    );

    const lod1ConPnoa = explorador();
    lod1ConPnoa.modulos.push("lod1", "pnoa-3d");
    expect(validarAplicaciones([lod1ConPnoa]).join(" ")).toContain(
      "no pueden convivir",
    );

    const consultaSinMalla = explorador();
    consultaSinMalla.modulos.push("consulta-pnoa");
    expect(validarAplicaciones([consultaSinMalla]).join(" ")).toContain(
      "requiere el módulo PNOA 3D",
    );

    const vistaInicialAjena = explorador();
    vistaInicialAjena.vistaInicial = "3d";
    expect(validarAplicaciones([vistaInicialAjena]).join(" ")).toContain(
      "vista inicial",
    );

    const duplicadas = [explorador(), explorador()];
    expect(validarAplicaciones(duplicadas).join(" ")).toContain("id duplicado");
  });

  it("exige cobertura y vista 3D única a la malla PNOA, sin mapas base", () => {
    const aerea = structuredClone(getAplicacion("vista-aerea-3d")) as Aplicacion;

    const sinCobertura = { ...aerea, cobertura: undefined };
    expect(validarAplicaciones([sinCobertura]).join(" ")).toContain("cobertura");

    const conMapasBase = {
      ...aerea,
      modulos: [...aerea.modulos, "mapas-base" as const],
    };
    expect(validarAplicaciones([conMapasBase]).join(" ")).toContain("mapas base");

    const en2d: Aplicacion = {
      ...aerea,
      vistas: ["2d", "3d"],
      modulos: [...aerea.modulos, "selector-vista"],
    };
    expect(validarAplicaciones([en2d]).join(" ")).toContain("vista 3D única");
  });
});

describe("cobertura de la malla PNOA en Córdoba", () => {
  const { bbox } = COBERTURA_PNOA_CORDOBA;

  it("es un rectángulo válido y contiene el centro de Córdoba", () => {
    expect(bboxValido(bbox)).toBe(true);
    expect(puntoEnBbox([-4.7794, 37.8847], bbox)).toBe(true);
    expect(COBERTURA_PNOA_CORDOBA.bloque).toBe("AND_2025_14021_COR");
    expect(COBERTURA_PNOA_CORDOBA.verificado).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("rechaza rectángulos inválidos", () => {
    expect(bboxValido([1, 1, 0, 2])).toBe(false);
    expect(bboxValido([0, 2, 1, 1])).toBe(false);
    expect(bboxValido([0, 0, Number.NaN, 1])).toBe(false);
    expect(bboxValido([-181, 0, 0, 1])).toBe(false);
  });

  it("deja fuera puntos de otros municipios", () => {
    expect(puntoEnBbox([-6.0, 37.39], bbox)).toBe(false); // Sevilla
    expect(puntoEnBbox([-4.42, 36.72], bbox)).toBe(false); // Málaga
  });

  it("ajusta al borde un punto exterior y respeta uno interior", () => {
    const dentro: [number, number] = [-4.78, 37.88];
    expect(ajustarAlBbox(dentro, bbox)).toEqual(dentro);
    expect(ajustarAlBbox([-6.0, 37.39], bbox)).toEqual([bbox[0], bbox[1]]);
    expect(ajustarAlBbox([-4.78, 40], bbox)).toEqual([-4.78, bbox[3]]);
  });
});
