import { describe, expect, it } from "vitest";
import {
  EDIFICIOS_NOROESTE,
  HERRAMIENTAS,
  MEDICIONES,
  configEfectiva,
  construirUrlVisor,
  getAplicacion,
  getAplicacionesDisponibles,
  getHerramientasDeAplicacion,
  getHerramientasDeMenu,
  getMenusDeAplicacion,
  getVistasDeAplicacion,
  resolverEstadoVisor,
  validarAplicaciones,
  type Aplicacion,
  type Ambito,
  type MenuHerramientas,
} from "./apps";

function crearAplicacion(overrides: Partial<Aplicacion> = {}): Aplicacion {
  return {
    ...MEDICIONES,
    id: "prueba",
    nombre: "Prueba",
    herramientas: [...MEDICIONES.herramientas],
    vistas: { ...MEDICIONES.vistas },
    ...overrides,
  };
}

describe("registro de aplicaciones", () => {
  it("declara un registro válido y publica las aplicaciones disponibles", () => {
    expect(validarAplicaciones()).toEqual([]);
    expect(getAplicacionesDisponibles().map((aplicacion) => aplicacion.id)).toEqual([
      "mediciones",
      "edificios-noroeste",
    ]);
    expect(getAplicacion("mediciones")).toBe(MEDICIONES);
    expect(getVistasDeAplicacion(MEDICIONES)).toEqual(["2d", "3d"]);
    expect(getMenusDeAplicacion(MEDICIONES, "2d")).toEqual([
      { id: "mediciones", etiqueta: "Mediciones" },
    ]);
    expect(getMenusDeAplicacion(MEDICIONES, "3d")).toEqual([
      { id: "mediciones", etiqueta: "Mediciones" },
    ]);
    expect(getHerramientasDeMenu(MEDICIONES, "mediciones", "2d")).toHaveLength(4);
    expect(getHerramientasDeMenu(MEDICIONES, "mediciones", "3d")).toHaveLength(1);
    expect(getHerramientasDeAplicacion(MEDICIONES)).toHaveLength(7);
  });

  it("registra el piloto LOD1 con su menú de edificios y recurso 3D", () => {
    expect(getAplicacion("edificios-noroeste")).toBe(EDIFICIOS_NOROESTE);
    expect(getVistasDeAplicacion(EDIFICIOS_NOROESTE)).toEqual(["2d", "3d"]);
    expect(EDIFICIOS_NOROESTE.vistaInicial).toBe("3d");
    expect(EDIFICIOS_NOROESTE.recurso3d).toBe("lod1");
    expect(getMenusDeAplicacion(EDIFICIOS_NOROESTE, "3d")).toEqual([
      { id: "edificios", etiqueta: "Edificios" },
    ]);
    expect(getMenusDeAplicacion(EDIFICIOS_NOROESTE, "2d")).toEqual([
      { id: "edificios", etiqueta: "Edificios" },
    ]);
    expect(getHerramientasDeMenu(EDIFICIOS_NOROESTE, "edificios", "3d")).toHaveLength(
      1,
    );
    expect(getHerramientasDeMenu(EDIFICIOS_NOROESTE, "edificios", "2d")).toHaveLength(
      1,
    );
    expect(getHerramientasDeAplicacion(EDIFICIOS_NOROESTE)).toHaveLength(3);
  });

  it("admite una aplicación de una sola vista", () => {
    const aplicacion = crearAplicacion({
      herramientas: ["vista-3d", "pnoa-coordinate"],
      vistaInicial: "3d",
      vistas: { "3d": MEDICIONES.vistas["3d"] },
    });

    expect(validarAplicaciones([aplicacion])).toEqual([]);
    expect(getVistasDeAplicacion(aplicacion)).toEqual(["3d"]);
  });

  it("rechaza una aplicación sin herramientas de operación", () => {
    const aplicacion = crearAplicacion({
      herramientas: ["vista-2d"],
      vistaInicial: "2d",
      vistas: { "2d": MEDICIONES.vistas["2d"] },
    });

    expect(validarAplicaciones([aplicacion])).toContain(
      "La aplicación prueba necesita al menos una herramienta de operación.",
    );
  });

  it("rechaza herramientas incompatibles con las vistas declaradas", () => {
    const aplicacion = crearAplicacion({
      herramientas: ["vista-2d", "coordinate", "pnoa-coordinate"],
      vistaInicial: "2d",
      vistas: { "2d": MEDICIONES.vistas["2d"] },
    });

    expect(validarAplicaciones([aplicacion])).toContain(
      "La herramienta pnoa-coordinate no es compatible con las vistas de prueba.",
    );
  });

  it("rechaza herramientas de operación sin menú o con un menú inexistente", () => {
    const sinMenu = HERRAMIENTAS.map((herramienta) =>
      herramienta.id === "coordinate"
        ? { ...herramienta, menu: undefined }
        : herramienta,
    );
    const menuInexistente = HERRAMIENTAS.map((herramienta) =>
      herramienta.id === "distance"
        ? {
            ...herramienta,
            menu: "capas" as unknown as MenuHerramientas,
          }
        : herramienta,
    );

    expect(validarAplicaciones([MEDICIONES], sinMenu)).toContain(
      "La herramienta de operación coordinate no declara un menú.",
    );
    expect(validarAplicaciones([MEDICIONES], menuInexistente)).toContain(
      "La herramienta distance usa un menú inexistente: capas.",
    );
  });

  it("rechaza un menú sin herramientas para las vistas de la aplicación", () => {
    const aplicacion = crearAplicacion({
      herramientas: ["vista-2d", "pnoa-coordinate"],
      vistaInicial: "2d",
      vistas: { "2d": MEDICIONES.vistas["2d"] },
    });

    expect(validarAplicaciones([aplicacion])).toContain(
      "El menú mediciones de prueba no tiene herramientas para sus vistas.",
    );
  });

  it("rechaza configuraciones de zoom incoherentes", () => {
    const aplicacion = crearAplicacion({
      vistas: {
        "2d": { ...MEDICIONES.vistas["2d"], zoom: 20, zoomMax: 10 },
      },
    });

    expect(validarAplicaciones([aplicacion])).toContain(
      "La configuración de la vista 2d de prueba no es válida.",
    );
  });

  it("rechaza ámbitos distintos del municipal en esta entrega", () => {
    const aplicacion = crearAplicacion({
      ambito: { tipo: "area" } as unknown as Ambito,
    });

    expect(validarAplicaciones([aplicacion])).toContain(
      "El ámbito de prueba no está soportado en esta entrega; solo se admite el ámbito municipal.",
    );
  });

  it("combina la configuración del shell con la de la aplicación", () => {
    const aplicacion = crearAplicacion({
      vistas: {
        "2d": { zoom: 14, zoomMin: 12, zoomMax: 16 },
      },
    });
    const config = configEfectiva(aplicacion, "2d");

    expect(config.zoom).toBe(14);
    expect(config.zoomMin).toBe(12);
    expect(config.zoomMax).toBe(16);
    expect(config.centro).toEqual([-4.7794, 37.8882]);
  });
});

describe("estado del visor", () => {
  it("abre Explorar cuando no hay aplicación", () => {
    expect(resolverEstadoVisor("")).toEqual({
      aplicacion: null,
      vista: "2d",
      mensaje: null,
    });
    expect(resolverEstadoVisor("?view=3d")).toEqual({
      aplicacion: null,
      vista: "3d",
      mensaje: null,
    });
  });

  it("abre la aplicación y la vista solicitadas", () => {
    const estado = resolverEstadoVisor("?app=mediciones&view=3d");

    expect(estado.aplicacion).toBe(MEDICIONES);
    expect(estado.vista).toBe("3d");
    expect(estado.mensaje).toBeNull();
  });

  it("vuelve a Explorar si la aplicación no existe o no está disponible", () => {
    const estado = resolverEstadoVisor("?app=desconocida&view=3d");

    expect(estado.aplicacion).toBeNull();
    expect(estado.vista).toBe("3d");
    expect(estado.mensaje).toContain("no está disponible");
  });

  it("usa la vista inicial cuando la vista solicitada no es válida", () => {
    const estado = resolverEstadoVisor("?app=mediciones&view=1x");

    expect(estado.aplicacion).toBe(MEDICIONES);
    expect(estado.vista).toBe("2d");
  });
});

describe("URLs del visor", () => {
  it("construye URLs estables para Explorar y para una aplicación", () => {
    expect(construirUrlVisor(null, "2d")).toBe("./visor.html");
    expect(construirUrlVisor(null, "3d")).toBe("./visor.html?view=3d");
    expect(construirUrlVisor(MEDICIONES, "2d")).toBe(
      "./visor.html?app=mediciones&view=2d",
    );
    expect(construirUrlVisor(MEDICIONES, "3d")).toBe(
      "./visor.html?app=mediciones&view=3d",
    );
  });
});
