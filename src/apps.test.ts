import { describe, expect, it } from "vitest";
import {
  MEDICIONES,
  configEfectiva,
  construirUrlVisor,
  getAplicacion,
  getAplicacionesDisponibles,
  getGruposDeAplicacion,
  getHerramientasDeAplicacion,
  getVistasDeAplicacion,
  resolverEstadoVisor,
  validarAplicaciones,
  type Aplicacion,
  type Ambito,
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
  it("declara un registro válido y publica solo Mediciones", () => {
    expect(validarAplicaciones()).toEqual([]);
    expect(getAplicacionesDisponibles().map((aplicacion) => aplicacion.id)).toEqual([
      "mediciones",
    ]);
    expect(getAplicacion("mediciones")).toBe(MEDICIONES);
    expect(getVistasDeAplicacion(MEDICIONES)).toEqual(["2d", "3d"]);
    expect(getGruposDeAplicacion(MEDICIONES)).toEqual(["medicion-2d", "pnoa-3d"]);
    expect(getHerramientasDeAplicacion(MEDICIONES)).toHaveLength(7);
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
