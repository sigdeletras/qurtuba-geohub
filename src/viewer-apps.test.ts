import { describe, expect, it } from "vitest";
import { crearEstadoVisor } from "./viewer-capabilities";
import { renderViewerLayout } from "./viewer";
import {
  APLICACIONES,
  COBERTURA_PNOA_CORDOBA,
  COMPOSICION_COMPLETA,
  EXPLORADOR_TRANSITORIO,
  ajustarAlBbox,
  bboxValido,
  construirUrlAplicacion,
  getAplicacion,
  getAplicacionesDisponibles,
  puntoEnBbox,
  resolverAplicacionDeFicha,
  resolverEstadoAplicacion,
  rutaGemeloDesdeEnlaceLegado,
  tieneMenuCapas,
  tieneModulo,
  validarAplicaciones,
  vistasDeComposicion,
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

function aplicacion(id: string): Aplicacion {
  const app = getAplicacion(id);
  if (!app) {
    throw new Error(`Falta ${id} en el registro.`);
  }
  return app;
}

describe("publicación y fichas", () => {
  it("solo publica el Explorador y el Gemelo urbano", () => {
    expect(getAplicacionesDisponibles().map((app) => app.id)).toEqual([
      "explorador",
      "gemelo-urbano",
    ]);
    expect(aplicacion("vista-aerea-3d").estado).toBe("en-preparacion");
  });

  it("resuelve los identificadores antiguos de ficha", () => {
    expect(resolverAplicacionDeFicha("mediciones")?.id).toBe("explorador");
    expect(resolverAplicacionDeFicha("edificios-noroeste")?.id).toBe("gemelo-urbano");
    expect(resolverAplicacionDeFicha("gemelo-urbano")?.id).toBe("gemelo-urbano");
    expect(resolverAplicacionDeFicha("otra")).toBeUndefined();
    expect(resolverAplicacionDeFicha(null)).toBeUndefined();
  });

  it("el Explorador transitorio conserva 3D y PNOA y solo se aparta del definitivo en eso", () => {
    const definitivo = aplicacion("explorador");
    expect(EXPLORADOR_TRANSITORIO.vistas).toEqual(["2d", "3d"]);
    expect(tieneModulo(EXPLORADOR_TRANSITORIO, "pnoa-3d")).toBe(true);
    expect(tieneModulo(EXPLORADOR_TRANSITORIO, "lod1")).toBe(false);
    for (const modulo of definitivo.modulos) {
      expect(tieneModulo(EXPLORADOR_TRANSITORIO, modulo)).toBe(true);
    }
    expect(vistasDeComposicion(definitivo)).toEqual(["2d"]);
    expect(vistasDeComposicion(aplicacion("vista-aerea-3d"))).toEqual(["3d"]);
  });
});

describe("estado inicial por aplicación", () => {
  it("el Gemelo urbano abre en 3D con LOD1 activo y sin PNOA", () => {
    const estado = resolverEstadoAplicacion(aplicacion("gemelo-urbano"), "");
    expect(estado.vista).toBe("3d");
    expect(estado.capaActiva).toEqual({ "pnoa-3d": false, "lod1-noroeste": true });
    expect(estado.capaInicial).toBe("lod1-noroeste");
    expect(estado.mensaje).toBeNull();
  });

  it("el Gemelo urbano respeta la vista y el menú pedidos y los alias de mediciones", () => {
    const gemelo = aplicacion("gemelo-urbano");
    const en2d = resolverEstadoAplicacion(gemelo, "?view=2d&cap=mediciones");
    expect(en2d.vista).toBe("2d");
    expect(en2d.menuInicial).toBe("mediciones");
    expect(resolverEstadoAplicacion(gemelo, "?app=mediciones").menuInicial).toBe(
      "mediciones",
    );
    const invalida = resolverEstadoAplicacion(gemelo, "?view=4d");
    expect(invalida.vista).toBe("3d");
    expect(invalida.mensaje).not.toBeNull();
  });

  it("el Gemelo urbano avisa de las capas y aplicaciones que no reconoce", () => {
    const gemelo = aplicacion("gemelo-urbano");
    const capa = resolverEstadoAplicacion(gemelo, "?capa=pnoa-3d");
    expect(capa.mensaje).toContain("capa solicitada");
    expect(capa.capaActiva).toEqual({ "pnoa-3d": false, "lod1-noroeste": true });
    expect(resolverEstadoAplicacion(gemelo, "?app=explorador").mensaje).toContain(
      "aplicación solicitada",
    );
    // Los alias antiguos y los valores válidos no generan aviso.
    for (const search of [
      "?capa=lod1",
      "?app=mediciones",
      "?app=edificios-noroeste",
      "?view=2d",
    ]) {
      expect(resolverEstadoAplicacion(gemelo, search).mensaje).toBeNull();
    }
  });

  it("el Explorador abre en 2D con PNOA disponible y sin LOD1", () => {
    const estado = resolverEstadoAplicacion(EXPLORADOR_TRANSITORIO, "");
    expect(estado.vista).toBe("2d");
    expect(estado.capaActiva).toEqual({ "pnoa-3d": true, "lod1-noroeste": false });
    expect(estado.capaInicial).toBeUndefined();
    const en3d = resolverEstadoAplicacion(
      EXPLORADOR_TRANSITORIO,
      "?view=3d&cap=mediciones",
    );
    expect(en3d.vista).toBe("3d");
    expect(en3d.menuInicial).toBe("mediciones");
  });

  it("el Explorador definitivo no admite la vista 3D", () => {
    const estado = resolverEstadoAplicacion(aplicacion("explorador"), "?view=3d");
    expect(estado.vista).toBe("2d");
    expect(estado.mensaje).toContain("no está disponible");
    expect(estado.capaActiva["pnoa-3d"]).toBe(false);
  });
});

describe("URL canónica por aplicación", () => {
  it("omite la vista por defecto y añade lo que aplica", () => {
    const gemelo = aplicacion("gemelo-urbano");
    expect(construirUrlAplicacion(gemelo)).toBe("./gemelo.html");
    expect(construirUrlAplicacion(gemelo, { vista: "3d" })).toBe("./gemelo.html");
    expect(construirUrlAplicacion(gemelo, { vista: "2d" })).toBe(
      "./gemelo.html?view=2d",
    );
    expect(
      construirUrlAplicacion(gemelo, { vista: "2d", menuInicial: "mediciones" }),
    ).toBe("./gemelo.html?view=2d&cap=mediciones");
    expect(construirUrlAplicacion(EXPLORADOR_TRANSITORIO)).toBe("./visor.html");
    expect(construirUrlAplicacion(EXPLORADOR_TRANSITORIO, { vista: "3d" })).toBe(
      "./visor.html?view=3d",
    );
    expect(
      construirUrlAplicacion(EXPLORADOR_TRANSITORIO, { menuInicial: "mediciones" }),
    ).toBe("./visor.html?cap=mediciones");
  });
});

describe("enlaces antiguos de visor.html con LOD1", () => {
  it("redirigen al Gemelo urbano conservando vista, mediciones y catálogo", () => {
    expect(rutaGemeloDesdeEnlaceLegado("?capa=lod1&view=3d")).toBe(
      "./gemelo.html?view=3d",
    );
    expect(rutaGemeloDesdeEnlaceLegado("?capa=lod1&view=2d")).toBe(
      "./gemelo.html?view=2d",
    );
    expect(rutaGemeloDesdeEnlaceLegado("?app=edificios-noroeste")).toBe(
      "./gemelo.html",
    );
    expect(rutaGemeloDesdeEnlaceLegado("?cap=edificios-noroeste&view=2d")).toBe(
      "./gemelo.html?view=2d",
    );
    expect(rutaGemeloDesdeEnlaceLegado("?capa=lod1&view=3d&cap=mediciones")).toBe(
      "./gemelo.html?view=3d&cap=mediciones",
    );
    expect(rutaGemeloDesdeEnlaceLegado("?capa=lod1&catalogo=a%2Fb")).toBe(
      "./gemelo.html?catalogo=a%2Fb",
    );
  });

  it("no tocan los enlaces que no piden el LOD1", () => {
    expect(rutaGemeloDesdeEnlaceLegado("")).toBeNull();
    expect(rutaGemeloDesdeEnlaceLegado("?cap=mediciones")).toBeNull();
    expect(rutaGemeloDesdeEnlaceLegado("?app=mediciones&view=3d")).toBeNull();
    expect(rutaGemeloDesdeEnlaceLegado("?catalogo=a%2Fb")).toBeNull();
    expect(rutaGemeloDesdeEnlaceLegado("?capa=otra")).toBeNull();
  });
});

describe("diseño de cada aplicación", () => {
  function maquetar(app: Parameters<typeof renderViewerLayout>[2], search = "") {
    const root = document.createElement("div");
    const estado = resolverEstadoAplicacion(app ?? COMPOSICION_COMPLETA, search);
    renderViewerLayout(root, estado, app);
    return root;
  }

  it("el Gemelo urbano ofrece LOD1 y mediciones 2D, pero no PNOA ni su consulta", () => {
    const root = maquetar(aplicacion("gemelo-urbano"));

    // LOD1 es la razón de ser del Gemelo urbano: no hay menú Capas ni interruptor.
    expect(root.querySelector("[data-layer]")).toBeNull();
    expect(root.querySelector('[aria-controls="menu-capas"]')).toBeNull();
    expect(root.querySelector("#menu-capas")).toBeNull();
    expect(root.querySelector("#layer-pnoa-3d-hint")).toBeNull();
    expect(root.querySelector("#measurement-tools-2d")).not.toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-context")).toBeNull();
    expect(root.querySelector("#lod1-selection")).not.toBeNull();
    expect(root.querySelector("#lod1-stats-panel")).not.toBeNull();
    expect(root.querySelector(".view-switch")).not.toBeNull();
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html?app=gemelo-urbano",
    );
    expect(
      root.querySelector(".viewer-app-sheet-link")?.getAttribute("aria-label"),
    ).toBe("Ficha: Gemelo urbano");
  });

  it("el Explorador no ofrece LOD1 y conserva PNOA y su consulta", () => {
    const root = maquetar(EXPLORADOR_TRANSITORIO);

    expect(root.querySelector('[data-layer="lod1-noroeste"]')).toBeNull();
    expect(root.querySelector('[data-layer="pnoa-3d"]')).not.toBeNull();
    expect(root.querySelector('[aria-controls="menu-capas"]')).not.toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).not.toBeNull();
    expect(root.querySelector("#lod1-selection")).toBeNull();
    expect(root.querySelector("#lod1-stats-panel")).toBeNull();
    expect(root.querySelector("#lod1-panel-toggle")).toBeNull();
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html?app=explorador",
    );
  });

  it("el menú Capas solo existe donde hay una capa opcional (PNOA)", () => {
    expect(tieneMenuCapas(aplicacion("gemelo-urbano"))).toBe(false);
    expect(tieneMenuCapas(aplicacion("explorador"))).toBe(false);
    expect(tieneMenuCapas(EXPLORADOR_TRANSITORIO)).toBe(true);
    expect(tieneMenuCapas(COMPOSICION_COMPLETA)).toBe(true);
  });

  it("la composición completa mantiene el visor previo con todo activable", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor());

    expect(root.querySelector('[data-layer="lod1-noroeste"]')).not.toBeNull();
    expect(root.querySelector('[data-layer="pnoa-3d"]')).not.toBeNull();
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html",
    );
  });
});
