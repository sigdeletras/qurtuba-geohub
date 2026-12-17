import { describe, expect, it } from "vitest";
import {
  CAPAS,
  EDIFICIOS_NOROESTE,
  HERRAMIENTAS,
  LOD1_DATUM_NOTE,
  MEDICIONES,
  MENSAJES,
  PNOA_UNAVAILABLE_MESSAGE,
  activarCapaExclusiva,
  capaActivaEnVista,
  capaDisponibleEnVista,
  configEfectiva,
  construirUrlVisor,
  crearEstadoVisor,
  getCapacidad,
  getCapacidadPorCapa,
  getCapacidadesDisponibles,
  getCapa,
  getHerramientasDeCapacidad,
  getHerramientasDeMenu,
  getMenusDeCapacidad,
  getVistasDeCapacidad,
  resolverEstadoVisor,
  urlFichaCapacidad,
  urlVisorCapacidad,
  validarCapacidades,
  type Ambito,
  type Capacidad,
  type MenuHerramientas,
} from "./viewer-capabilities";

function crearCapacidad(overrides: Partial<Capacidad> = {}): Capacidad {
  return {
    ...MEDICIONES,
    id: "prueba" as Capacidad["id"],
    nombre: "Prueba",
    herramientas: [...MEDICIONES.herramientas],
    vistas: { ...MEDICIONES.vistas },
    ...overrides,
  };
}

describe("registro de capacidades y capas", () => {
  it("declara un registro válido y publica las capacidades disponibles", () => {
    expect(validarCapacidades()).toEqual([]);
    expect(getCapacidadesDisponibles().map((capacidad) => capacidad.id)).toEqual([
      "mediciones",
      "edificios-noroeste",
    ]);
    expect(getCapacidad("mediciones")).toBe(MEDICIONES);
    expect(getVistasDeCapacidad(MEDICIONES)).toEqual(["2d", "3d"]);
    expect(getMenusDeCapacidad(MEDICIONES, "2d")).toEqual([
      { id: "mediciones", etiqueta: "Mediciones" },
    ]);
    expect(getMenusDeCapacidad(MEDICIONES, "3d")).toEqual([
      { id: "mediciones", etiqueta: "Mediciones" },
    ]);
    expect(getHerramientasDeMenu(MEDICIONES, "mediciones", "2d")).toHaveLength(4);
    expect(getHerramientasDeMenu(MEDICIONES, "mediciones", "3d")).toHaveLength(1);
    expect(getHerramientasDeCapacidad(MEDICIONES)).toHaveLength(7);
  });

  it("declara las capas PNOA 3D y LOD1 con controles propios", () => {
    expect(CAPAS.map((capa) => capa.id)).toEqual(["pnoa-3d", "lod1-noroeste"]);
    expect(getCapa("pnoa-3d")).toMatchObject({
      vistas: ["3d"],
      activaPorDefecto: true,
      cargaBajoDemanda: true,
    });
    expect(getCapa("lod1-noroeste")).toMatchObject({
      vistas: ["2d", "3d"],
      activaPorDefecto: false,
      cargaBajoDemanda: true,
    });
    expect(capaDisponibleEnVista("pnoa-3d", "2d")).toBe(false);
    expect(capaDisponibleEnVista("pnoa-3d", "3d")).toBe(true);
    expect(capaDisponibleEnVista("lod1-noroeste", "2d")).toBe(true);
    expect(
      capaActivaEnVista("pnoa-3d", "2d", {
        "pnoa-3d": true,
        "lod1-noroeste": false,
      }),
    ).toBe(false);
    expect(
      capaActivaEnVista("pnoa-3d", "3d", {
        "pnoa-3d": true,
        "lod1-noroeste": false,
      }),
    ).toBe(true);
    const capaActiva = { "pnoa-3d": true, "lod1-noroeste": false };
    activarCapaExclusiva(capaActiva, "lod1-noroeste", true);
    expect(capaActiva).toEqual({ "pnoa-3d": false, "lod1-noroeste": true });
    activarCapaExclusiva(capaActiva, "pnoa-3d", true);
    expect(capaActiva).toEqual({ "pnoa-3d": true, "lod1-noroeste": false });
    activarCapaExclusiva(capaActiva, "pnoa-3d", false);
    expect(capaActiva).toEqual({ "pnoa-3d": false, "lod1-noroeste": false });
  });

  it("registra el piloto LOD1 como capacidad asociada a su capa", () => {
    expect(getCapacidad("edificios-noroeste")).toBe(EDIFICIOS_NOROESTE);
    expect(getCapacidadPorCapa("lod1-noroeste")).toBe(EDIFICIOS_NOROESTE);
    expect(getVistasDeCapacidad(EDIFICIOS_NOROESTE)).toEqual(["2d", "3d"]);
    expect(EDIFICIOS_NOROESTE.vistaInicial).toBe("3d");
    expect(EDIFICIOS_NOROESTE.capa).toBe("lod1-noroeste");
    expect(getMenusDeCapacidad(EDIFICIOS_NOROESTE, "3d")).toEqual([
      { id: "edificios", etiqueta: "Edificios" },
    ]);
    expect(getHerramientasDeMenu(EDIFICIOS_NOROESTE, "edificios", "3d")).toHaveLength(
      1,
    );
    expect(getHerramientasDeCapacidad(EDIFICIOS_NOROESTE)).toHaveLength(3);
  });

  it("mantiene los avisos de datum y disponibilidad PNOA", () => {
    expect(LOD1_DATUM_NOTE).toContain("Datum vertical sin verificar");
    expect(LOD1_DATUM_NOTE).toContain("no se combina con las teselas 3D PNOA");
    expect(LOD1_DATUM_NOTE).toContain("sin co-registro vertical");
    expect(LOD1_DATUM_NOTE).toContain("mediciones combinadas");
    expect(PNOA_UNAVAILABLE_MESSAGE).toContain("Teselas 3D PNOA");
    expect(EDIFICIOS_NOROESTE.contenidoFicha.limitaciones).toContain(LOD1_DATUM_NOTE);
    expect(MEDICIONES.contenidoFicha.limitaciones.join(" ")).toContain(
      "valor bruto del servicio",
    );
  });

  it("admite una capacidad de una sola vista", () => {
    const capacidad = crearCapacidad({
      herramientas: ["vista-3d", "pnoa-coordinate"],
      vistaInicial: "3d",
      vistas: { "3d": MEDICIONES.vistas["3d"] },
    });

    expect(validarCapacidades([capacidad])).toEqual([]);
    expect(getVistasDeCapacidad(capacidad)).toEqual(["3d"]);
  });

  it("rechaza una capacidad sin herramientas de operación", () => {
    const capacidad = crearCapacidad({
      herramientas: ["vista-2d"],
      vistaInicial: "2d",
      vistas: { "2d": MEDICIONES.vistas["2d"] },
    });

    expect(validarCapacidades([capacidad])).toContain(
      "La capacidad prueba necesita al menos una herramienta de operación.",
    );
  });

  it("rechaza herramientas incompatibles con las vistas declaradas", () => {
    const capacidad = crearCapacidad({
      herramientas: ["vista-2d", "coordinate", "pnoa-coordinate"],
      vistaInicial: "2d",
      vistas: { "2d": MEDICIONES.vistas["2d"] },
    });

    expect(validarCapacidades([capacidad])).toContain(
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

    expect(validarCapacidades([MEDICIONES], CAPAS, sinMenu)).toContain(
      "La herramienta de operación coordinate no declara un menú.",
    );
    expect(validarCapacidades([MEDICIONES], CAPAS, menuInexistente)).toContain(
      "La herramienta distance usa un menú inexistente: capas.",
    );
  });

  it("rechaza un menú sin herramientas para las vistas de la capacidad", () => {
    const capacidad = crearCapacidad({
      herramientas: ["vista-2d", "pnoa-coordinate"],
      vistaInicial: "2d",
      vistas: { "2d": MEDICIONES.vistas["2d"] },
    });

    expect(validarCapacidades([capacidad])).toContain(
      "El menú mediciones de prueba no tiene herramientas para sus vistas.",
    );
  });

  it("rechaza configuraciones de zoom incoherentes", () => {
    const capacidad = crearCapacidad({
      vistas: {
        "2d": { ...MEDICIONES.vistas["2d"], zoom: 20, zoomMax: 10 },
      },
    });

    expect(validarCapacidades([capacidad])).toContain(
      "La configuración de la vista 2d de prueba no es válida.",
    );
  });

  it("rechaza capacidades asociadas a una capa inexistente", () => {
    const capacidad = crearCapacidad({
      capa: "capa-inexistente" as Capacidad["capa"],
    });

    expect(validarCapacidades([capacidad])).toContain(
      "La capacidad prueba usa una capa inexistente: capa-inexistente.",
    );
  });

  it("rechaza ámbitos distintos del municipal en esta entrega", () => {
    const capacidad = crearCapacidad({
      ambito: { tipo: "area" } as unknown as Ambito,
    });

    expect(validarCapacidades([capacidad])).toContain(
      "El ámbito de prueba no está soportado en esta entrega; solo se admite el ámbito municipal.",
    );
  });

  it("resuelve la configuración del shell o del piloto según la capa inicial", () => {
    expect(configEfectiva(null, "2d")).toMatchObject({
      centro: [-4.7794, 37.8882],
      zoom: 12.5,
      pitch: 0,
      bearing: 0,
    });
    expect(configEfectiva(null, "3d")).toMatchObject({
      centro: [-4.7794, 37.8882],
      zoom: 15.5,
      pitch: 55,
      bearing: -18,
    });
    expect(configEfectiva("lod1-noroeste", "2d")).toMatchObject({
      centro: [-4.79519, 37.8915],
      zoom: 14.6,
    });
    expect(configEfectiva("lod1-noroeste", "3d")).toMatchObject({
      centro: [-4.79519, 37.8915],
      zoom: 15.1,
      pitch: 55,
      bearing: 18,
    });
  });
});

describe("estado del visor", () => {
  it("abre Explorar limpio por defecto con PNOA activo y LOD1 inactivo", () => {
    expect(crearEstadoVisor()).toEqual({
      vista: "2d",
      capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
      capaInicial: undefined,
      menuInicial: undefined,
      mensaje: null,
    });
    expect(
      crearEstadoVisor({
        vista: "3d",
        capaActiva: { "pnoa-3d": true, "lod1-noroeste": true },
      }).capaActiva,
    ).toEqual({ "pnoa-3d": false, "lod1-noroeste": true });
    expect(resolverEstadoVisor("")).toEqual({
      vista: "2d",
      capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
      capaInicial: undefined,
      menuInicial: undefined,
      mensaje: null,
    });
    expect(resolverEstadoVisor("?view=3d")).toMatchObject({
      vista: "3d",
      capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
      mensaje: null,
    });
  });

  it("resuelve URLs canónicas de capacidades y capas", () => {
    expect(resolverEstadoVisor("?cap=mediciones")).toMatchObject({
      vista: "2d",
      menuInicial: "mediciones",
      capaInicial: undefined,
      mensaje: null,
    });
    expect(resolverEstadoVisor("?view=3d&cap=mediciones")).toMatchObject({
      vista: "3d",
      menuInicial: "mediciones",
    });
    expect(resolverEstadoVisor("?capa=lod1&view=3d")).toMatchObject({
      vista: "3d",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
      capaInicial: "lod1-noroeste",
      mensaje: null,
    });
    expect(resolverEstadoVisor("?capa=lod1")).toMatchObject({
      vista: "3d",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
      capaInicial: "lod1-noroeste",
    });
    expect(resolverEstadoVisor("?capa=lod1&view=2d")).toMatchObject({
      vista: "2d",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
      capaInicial: "lod1-noroeste",
    });
    expect(resolverEstadoVisor("?capa=lod1&view=3d&cap=mediciones")).toMatchObject({
      vista: "3d",
      menuInicial: "mediciones",
      capaInicial: "lod1-noroeste",
    });
    expect(resolverEstadoVisor("?view=3d&capa=lod1")).toMatchObject({
      vista: "3d",
      capaInicial: "lod1-noroeste",
    });
  });

  it("normaliza los alias heredados de app a parámetros canónicos", () => {
    expect(resolverEstadoVisor("?app=mediciones")).toMatchObject({
      vista: "2d",
      menuInicial: "mediciones",
      mensaje: null,
    });
    expect(resolverEstadoVisor("?app=mediciones&view=3d")).toMatchObject({
      vista: "3d",
      menuInicial: "mediciones",
    });
    expect(resolverEstadoVisor("?app=edificios-noroeste")).toMatchObject({
      vista: "3d",
      capaInicial: "lod1-noroeste",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
    });
    expect(resolverEstadoVisor("?app=edificios-noroeste&view=2d")).toMatchObject({
      vista: "2d",
      capaInicial: "lod1-noroeste",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
    });
    expect(resolverEstadoVisor("?cap=edificios-noroeste")).toMatchObject({
      vista: "3d",
      capaInicial: "lod1-noroeste",
    });
  });

  it("vuelve a Explorar con mensaje si la capacidad o capa no está disponible", () => {
    const appInvalida = resolverEstadoVisor("?app=desconocida&view=3d");
    expect(appInvalida).toMatchObject({
      vista: "3d",
      capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
      mensaje: MENSAJES.capacidadNoDisponible,
    });
    expect(resolverEstadoVisor("?cap=desconocida").mensaje).toBe(
      MENSAJES.capacidadNoDisponible,
    );
    const capaInvalida = resolverEstadoVisor("?capa=desconocida");
    expect(capaInvalida).toMatchObject({
      vista: "2d",
      capaInicial: undefined,
      mensaje: MENSAJES.capaNoDisponible,
    });
  });

  it("usa la vista inicial cuando la vista solicitada no es válida", () => {
    expect(resolverEstadoVisor("?app=mediciones&view=1x")).toMatchObject({
      vista: "2d",
      menuInicial: "mediciones",
      mensaje: MENSAJES.vistaNoValida("2d"),
    });
    expect(resolverEstadoVisor("?capa=lod1&view=1x")).toMatchObject({
      vista: "3d",
      capaInicial: "lod1-noroeste",
      mensaje: MENSAJES.vistaNoValida("3d"),
    });
  });
});

describe("URLs del visor", () => {
  it("construye URLs canónicas con orden estable", () => {
    expect(construirUrlVisor()).toBe("./visor.html");
    expect(construirUrlVisor({ vista: "2d" })).toBe("./visor.html");
    expect(construirUrlVisor({ vista: "3d" })).toBe("./visor.html?view=3d");
    expect(construirUrlVisor({ menuInicial: "mediciones" })).toBe(
      "./visor.html?cap=mediciones",
    );
    expect(construirUrlVisor({ vista: "3d", menuInicial: "mediciones" })).toBe(
      "./visor.html?view=3d&cap=mediciones",
    );
    expect(construirUrlVisor({ capaInicial: "lod1-noroeste", vista: "3d" })).toBe(
      "./visor.html?capa=lod1&view=3d",
    );
    expect(construirUrlVisor({ capaInicial: "lod1-noroeste", vista: "2d" })).toBe(
      "./visor.html?capa=lod1&view=2d",
    );
    expect(
      construirUrlVisor({
        capaInicial: "lod1-noroeste",
        vista: "3d",
        menuInicial: "mediciones",
      }),
    ).toBe("./visor.html?capa=lod1&view=3d&cap=mediciones");
  });

  it("ofrece enlaces canónicos de visor y ficha por capacidad", () => {
    expect(urlVisorCapacidad("mediciones")).toBe("./visor.html?cap=mediciones");
    expect(urlVisorCapacidad("edificios-noroeste")).toBe(
      "./visor.html?capa=lod1&view=3d",
    );
    expect(urlVisorCapacidad("desconocida")).toBe("./visor.html");
    expect(urlFichaCapacidad("mediciones")).toBe("./ficha.html?app=mediciones");
    expect(urlFichaCapacidad("edificios-noroeste")).toBe(
      "./ficha.html?app=edificios-noroeste",
    );
  });
});
