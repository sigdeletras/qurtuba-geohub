/**
 * Gemelo urbano como dashboard (spec `gemelo-dashboard`, entrega A): cálculo contra los
 * datos publicados y el visor entero con un mapa sin WebGL.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAmbitosRegistry, toAmbitoRef } from "./lod1-ambitos";
import { renderViewer, renderViewerLayout } from "./viewer";
import { crearEstadoVisor } from "./viewer-capabilities";
import {
  PANTALLA_ESTRECHA,
  desplazamientoParaVer,
  paddingDeEncuadre,
  type Caja,
} from "./viewer-gemelo-dashboard";
import * as lod1 from "./viewer-lod1";
import {
  createLod1SelectionPanel,
  describeLod1Building,
  formatLod1AddressRows,
  formatLod1Sections,
  parseLod1Collection,
  type Lod1BuildingFeature,
  type Lod1Collection,
} from "./viewer-lod1";
import {
  summarizeLod1Ambito,
  summarizeLod1Edificios,
  type Lod1ResumenContexto,
} from "./viewer-lod1-stats";
import { EXPLORADOR, GEMELO, VISTA_AEREA } from "./viewer-test-support";

const mapas = vi.hoisted(() => ({ creados: [] as unknown[] }));
vi.mock("maplibre-gl", () => {
  class Control {}
  class Map {
    canvas = document.createElement("canvas");
    constructor() {
      this.canvas.tabIndex = 0;
      mapas.creados.push(this);
    }
    on = vi.fn();
    once = vi.fn();
    off = vi.fn();
    addControl = vi.fn();
    removeControl = vi.fn();
    hasControl = vi.fn(() => true);
    isStyleLoaded = vi.fn(() => false);
    setMinZoom = vi.fn();
    setMaxZoom = vi.fn();
    jumpTo = vi.fn();
    easeTo = vi.fn();
    fitBounds = vi.fn();
    resize = vi.fn();
    project = vi.fn(() => ({ x: 400, y: 300 }));
    getBounds = () => ({
      getWest: () => -180,
      getSouth: () => -90,
      getEast: () => 180,
      getNorth: () => 90,
    });
    getCenter = () => ({ lng: -4.78, lat: 37.88 });
    getZoom = () => 15;
    getBearing = () => 0;
    getPitch = () => 0;
    doubleClickZoom = { enable: vi.fn(), disable: vi.fn() };
    getCanvas = () => this.canvas;
    addSource = vi.fn();
    addLayer = vi.fn();
    removeLayer = vi.fn();
    removeSource = vi.fn();
    moveLayer = vi.fn();
    setLayoutProperty = vi.fn();
    setPaintProperty = vi.fn();
    getSource = () => undefined;
    getLayer = () => undefined;
  }
  return {
    Map,
    AttributionControl: Control,
    NavigationControl: Control,
    ScaleControl: Control,
    Popup: Control,
    Marker: Control,
  };
});

type Mapa = {
  resize: ReturnType<typeof vi.fn>;
  canvas: HTMLCanvasElement;
  on: ReturnType<typeof vi.fn>;
  easeTo: ReturnType<typeof vi.fn>;
  fitBounds: ReturnType<typeof vi.fn>;
  project: ReturnType<typeof vi.fn>;
};

describe("el shell del Gemelo no toca las otras aplicaciones", () => {
  // La instantánea se generó con el marcado anterior al shell del Gemelo.
  it.each([
    ["Explorador", EXPLORADOR, "2d"],
    ["Vista aérea 3D", VISTA_AEREA, "3d"],
  ] as const)("%s conserva su marcado", (_nombre, app, vista) => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista }), app);

    // Sin sangrías ni líneas vacías: no son marcado.
    expect(root.innerHTML.replace(/\s*\n\s*/g, "\n")).toMatchSnapshot();
  });
});

const LOD1_DIR = resolve(process.cwd(), "public/data/lod1");
const leer = (nombre: string): unknown =>
  JSON.parse(readFileSync(resolve(LOD1_DIR, nombre), "utf8"));

function coleccionPublicada(): Lod1Collection {
  const ambitos = parseAmbitosRegistry(leer("ambitos.json")) ?? [];
  return {
    type: "FeatureCollection",
    features: ambitos.flatMap((ambito) =>
      (parseLod1Collection(leer(`${ambito.id}.geojson`))?.features ?? []).map(
        (feature) => ({
          ...feature,
          properties: { ...feature.properties, ambito: toAmbitoRef(ambito) },
        }),
      ),
    ),
  };
}

describe("cifras por tramo de inmuebles (criterio 4)", () => {
  const coleccion = coleccionPublicada();
  const TRAMOS = ["0", "1", "2", "3", "4", "5-7", "8-20", "21-319"];

  it.each([
    [
      "noroeste",
      [83, 651, 41, 22, 35, 89, 289, 160],
      [0, 651, 82, 66, 140, 528, 4516, 9998],
      1370,
      15981,
    ],
    ["santa-cruz", [78, 298, 6, 1, 2, 1, 0, 0], [0, 298, 12, 3, 8, 7, 0, 0], 386, 328],
    ["las-quemadas", [441, 1, 0, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0, 0, 0], 442, 1],
  ])("reproduce la tabla en %s", (id, edificios, inmuebles, total, suma) => {
    const summary = summarizeLod1Ambito(coleccion, id);

    expect(summary.dwellings.map((bin) => bin.categoria)).toEqual(TRAMOS);
    expect(summary.dwellings.map((bin) => bin.count)).toEqual(edificios);
    expect(summary.dwellings.map((bin) => bin.inmuebles)).toEqual(inmuebles);
    expect(summary.edificios).toBe(total);
    expect(summary.dwellingsTotal).toBe(suma);
  });

  it("describe la concentración solo en Noroeste", () => {
    expect(summarizeLod1Ambito(coleccion, "noroeste").concentracion).toEqual({
      edificios: 137,
      inmuebles: 9454,
      porcentaje: 59,
    });
    expect(summarizeLod1Ambito(coleccion, "santa-cruz").concentracion).toBeNull();
    expect(summarizeLod1Ambito(coleccion, "las-quemadas").concentracion).toBeNull();
  });

  it("exige cien edificios con inmuebles y el 30 % en el 10 % mayor", () => {
    const base = coleccion.features[0]!;
    const lista = (inmuebles: number[]): Lod1BuildingFeature[] =>
      inmuebles.map((dwellings) => ({
        ...base,
        properties: { ...base.properties, dwellings },
      }));
    const contexto: Lod1ResumenContexto = {
      dwellingScale: null,
      minYear: null,
      maxYear: null,
    };
    const calcular = (inmuebles: number[]) =>
      summarizeLod1Edificios(lista(inmuebles), contexto).concentracion;
    const concentrados = (total: number): number[] => [
      ...Array<number>(total - 10).fill(1),
      ...Array<number>(10).fill(20),
    ];

    expect(calcular(concentrados(99))).toBeNull();
    expect(calcular(concentrados(100))).toEqual({
      edificios: 10,
      inmuebles: 200,
      porcentaje: 69,
    });
    expect(calcular(Array<number>(200).fill(3))).toBeNull();
  });
});

const portal = (cambios: Record<string, unknown> = {}) => ({
  id_por: 1,
  tipo_portal_pk: "portal",
  nom_via: "CALLE UNO",
  num_por_de: 2,
  ext_desde: null,
  num_por_ha: null,
  ext_hasta: null,
  nom_muni: "Córdoba",
  cod_postal: "14001",
  seccion_ce: "01001",
  txt_app: "EDIFICIO SOL",
  ...cambios,
});

const LON: Record<string, number> = { noroeste: -4.8, "santa-cruz": -4.63 };
const LAT = 37.89;

function edificio(id: string, lon: number, extra: Record<string, unknown> = {}) {
  return {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [lon, LAT],
          [lon + 0.001, LAT],
          [lon + 0.001, LAT + 0.001],
          [lon, LAT],
        ],
      ],
    },
    properties: {
      building_id: id,
      gml_id: `gml-${id}`,
      use: "residential",
      use_label: "Residencial",
      height_m: 6,
      base_z: 100,
      top_z: 106,
      height_quality: "suficiente",
      footprint_m2: 50,
      volume_m3: 300,
      parts: 1,
      dwellings: 1,
      construction_year: 1990,
      ...extra,
    },
  };
}

/** Referencias catastrales de 14 caracteres, como las publicadas. */
const EDIFICIO_N = "1111111UG4911N";
const EDIFICIO_S = "2222222UG4922S";

describe("ficha del edificio (criterio 5)", () => {
  const enriquecido = (): Lod1BuildingFeature =>
    edificio(EDIFICIO_N, -4.8, {
      height_quality: "baja",
      floors: 3,
      units: 4,
      gross_area_m2: 300,
      portales: [portal(), portal({ num_por_de: 4, cod_postal: "14002" })],
      n_portales: 2,
      direccion_resumen: "CALLE UNO 2-4",
      barrio: "Barrio A",
      distrito: "Distrito B",
      barrio_multiple: true,
      barrios: ["Barrio A", "Barrio C"],
      distritos: ["Distrito B"],
    }) as unknown as Lod1BuildingFeature;

  function montar() {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1SelectionPanel(root, { onClose: vi.fn() });
    panel.setEnabled(true);
    return { root, panel };
  }

  it("no pierde ningún dato de las filas de dirección y atributos", () => {
    const { root, panel } = montar();
    const selection = describeLod1Building(enriquecido());
    panel.show(selection);
    if (selection.address.status !== "ready") throw new Error("Sin dirección.");

    const ficha = root.querySelector("#lod1-selection")!;
    const cabecera = ficha.querySelector(".gemelo-ficha-cabecera")!.textContent!;
    const rotulos = Array.from(ficha.querySelectorAll("dt"), (dt) =>
      (dt.querySelector(".lod1-help-trigger") ?? dt).textContent!.trim(),
    );
    const [direccion, ...resto] = formatLod1AddressRows(selection.address);
    expect(cabecera).toContain(direccion!.label);
    expect(cabecera).toContain(direccion!.value);
    const filas = [
      ...formatLod1Sections(selection).flatMap((section) => section.rows),
      ...resto,
    ];
    expect(filas.length).toBeGreaterThanOrEqual(17);
    for (const fila of filas) {
      expect(rotulos).toContain(fila.label);
      expect(ficha.textContent, fila.label).toContain(fila.value);
    }
    expect(ficha.textContent).toContain("Calidad: baja");
    root.remove();
  });

  it("al llegar las direcciones no cierra «Más datos» ni pierde el foco", () => {
    const { root, panel } = montar();
    const completo = enriquecido();
    const pendiente = edificio(EDIFICIO_N, -4.8) as unknown as Lod1BuildingFeature;
    panel.show(describeLod1Building(pendiente));
    const mas = root.querySelector<HTMLDetailsElement>(".gemelo-ficha-mas")!;
    mas.open = true;
    const summary = mas.querySelector<HTMLElement>("summary")!;
    summary.focus();

    panel.update(describeLod1Building(completo));

    expect(root.querySelector(".gemelo-ficha-mas")).toBe(mas);
    expect(mas.open).toBe(true);
    expect(document.activeElement).toBe(summary);
    expect(root.querySelector("#lod1-selection-heading")?.textContent).toContain(
      "Calle Uno",
    );
    root.remove();
  });
});

describe("encuadre que descuenta lo superpuesto (criterio 7)", () => {
  const mapa: Caja = { left: 0, top: 100, right: 800, bottom: 600 };

  it("descuenta la ficha y el panel por el lado que menos quita", () => {
    const ficha = { left: 12, top: 112, right: 332, bottom: 560 };

    expect(paddingDeEncuadre(mapa, [])).toEqual({
      top: 40,
      bottom: 40,
      left: 40,
      right: 40,
    });
    expect(paddingDeEncuadre(mapa, [ficha]).left).toBe(344);
    const panel = { left: 340, top: 112, right: 760, bottom: 200 };
    expect(paddingDeEncuadre(mapa, [ficha, panel])).toMatchObject({
      left: 344,
      top: 112,
    });
  });

  it("no cuenta lo que queda fuera del mapa ni deja sin sitio a la cámara", () => {
    const debajo = { left: 0, top: 610, right: 800, bottom: 900 };
    expect(paddingDeEncuadre(mapa, [debajo]).bottom).toBe(40);

    const enorme = { left: 0, top: 100, right: 790, bottom: 595 };
    const padding = paddingDeEncuadre(mapa, [enorme]);
    expect(800 - padding.left - padding.right).toBeGreaterThanOrEqual(120);
    expect(500 - padding.top - padding.bottom).toBeGreaterThanOrEqual(120);
    expect(paddingDeEncuadre({ left: 0, top: 0, right: 0, bottom: 0 }, [])).toEqual({
      top: 40,
      bottom: 40,
      left: 40,
      right: 40,
    });
  });

  it("solo desplaza la cámara si el edificio queda tapado o fuera", () => {
    const ficha = { left: 12, top: 12, right: 332, bottom: 480 };

    expect(desplazamientoParaVer([500, 250], 800, 500, [ficha])).toBeNull();
    // Tapado: pasa a la derecha de la ficha, sin cambiar de altura.
    expect(desplazamientoParaVer([100, 250], 800, 500, [ficha])).toEqual([-8, 0]);
    expect(desplazamientoParaVer([900, -20], 800, 500, [])).toEqual([376, -226]);
    // Con la tarjeta del buscador junto a la ficha, baja por debajo de las dos.
    const tarjeta = { left: 340, top: 12, right: 730, bottom: 190 };
    expect(desplazamientoParaVer([420, 120], 800, 500, [ficha, tarjeta])).toEqual([
      20, 0,
    ]);
  });
});

type Opciones = {
  vista?: "2d" | "3d";
  consulta?: string;
  /** Las peticiones del LOD1 fallan mientras devuelva `true`. */
  falla?: () => boolean;
  /** Retiene la respuesta del LOD1. */
  espera?: Promise<void>;
};

const REGISTRO = {
  ambitos: [
    ["noroeste", "Noroeste (zona piloto)", "cabecera-distrito"],
    ["santa-cruz", "Santa Cruz", "nucleo-secundario"],
  ].map(([id, nombre, tipo]) => ({
    id,
    nombre,
    tipo,
    fuente: "Prueba",
    geojson: `${id}.geojson`,
    manifest: `${id}.manifest.json`,
    bbox: [LON[id!]! - 0.005, LAT - 0.005, LON[id!]! + 0.005, LAT + 0.005],
    edificios: 1,
    excluidos: 0,
  })),
};

function servir({ falla, espera }: Opciones): void {
  const json = (datos: unknown) => new Response(JSON.stringify(datos), { status: 200 });
  const candidato = (referencia: string) => ({
    id: `01.14.MUN_${referencia}`,
    type: "portal",
    address: `CALLE ${referencia}, Córdoba`,
    muni: "Córdoba",
    muniCode: "14021",
    refCatastral: referencia,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL) => {
      const url = String(entrada);
      const referencia = decodeURIComponent(url).includes("otra")
        ? "9999999UG4999X"
        : EDIFICIO_N;
      if (url.includes("/candidates")) return json([candidato(referencia)]);
      if (url.includes("/find")) {
        return json({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: candidato(
                url.includes("9999999") ? "9999999UG4999X" : EDIFICIO_N,
              ),
              geometry: { type: "Point", coordinates: [-4.8, LAT] },
            },
          ],
        });
      }
      if (!url.includes("lod1/")) return new Promise<Response>(() => {});
      await espera;
      if (falla?.()) return new Response("", { status: 500 });
      if (url.endsWith("lod1/ambitos.json")) return json(REGISTRO);
      const [id, building] = url.includes("santa-cruz")
        ? ["santa-cruz", EDIFICIO_S]
        : ["noroeste", EDIFICIO_N];
      return json({
        type: "FeatureCollection",
        features: [edificio(building, LON[id]!)],
      });
    }),
  );
}

async function abrir(opciones: Opciones = {}) {
  servir(opciones);
  const capa = vi.spyOn(lod1, "createLod1Layer");
  window.history.replaceState(
    null,
    "",
    `/gemelo.html?view=${opciones.vista ?? "2d"}&${opciones.consulta ?? ""}`,
  );
  const root = document.createElement("div");
  document.body.appendChild(root);
  renderViewer(root, GEMELO);
  const mapa = mapas.creados.at(-1) as Mapa;
  root.querySelector("#cordoba-map")!.append(mapa.canvas);
  for (const [evento, manejador] of mapa.on.mock.calls) {
    if (evento === "style.load") (manejador as () => void)();
  }
  const el = <T extends HTMLElement = HTMLElement>(selector: string): T =>
    root.querySelector<T>(selector)!;
  const cargado = () =>
    vi.waitFor(
      () => expect(el("#viewer-status").textContent).toContain("LOD1 cargado"),
      { timeout: 10_000 },
    );
  if (!opciones.falla && !opciones.espera) await cargado();
  const escape = (origen: Element = el("#cordoba-map")): void => {
    origen.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
  };
  return {
    root,
    mapa,
    el,
    cargado,
    escape,
    ficha: el("#lod1-selection"),
    pulsar: (id: string): void => capa.mock.calls.at(-1)![2](id),
    ultimaCapa: () => capa.mock.calls.at(-1)!,
    elegir: (id: string): void => {
      const select = el<HTMLSelectElement>("#lod1-ambito-select");
      select.value = id;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    },
    async buscar(texto: string): Promise<void> {
      el("#viewer-search-toggle").click();
      const input = el<HTMLInputElement>("#viewer-search-input");
      input.value = texto;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitFor(() => el("#viewer-search-option-0").click());
      await vi.waitFor(() =>
        expect(el("#viewer-search-status").textContent).toContain("localizado"),
      );
    },
  };
}

describe("Gemelo urbano como dashboard", { timeout: 20_000 }, () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("ordena el documento como se recorre, con un encabezado por bloque", async () => {
    const { root, el } = await abrir();
    const orden = [
      ".gemelo-header",
      "#lod1-ambito-select",
      ".gemelo-enlaces",
      "#gemelo-indicadores",
      ".gemelo-toolbar",
      ".viewer-tool-stack",
      "#cordoba-map",
      '[data-lod1-action="center"]',
      "#lod1-selection",
      ".gemelo-calidad",
      ".gemelo-graficos",
    ].map((selector) => el(selector));
    for (let i = 1; i < orden.length; i += 1) {
      expect(
        orden[i - 1]!.compareDocumentPosition(orden[i]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(root.querySelectorAll("h1")).toHaveLength(1);
    for (const bloque of [
      "#gemelo-indicadores",
      ".gemelo-mapa",
      ".gemelo-calidad",
      ".gemelo-graficos",
    ]) {
      expect(el(bloque).querySelector("h2")).not.toBeNull();
    }
    expect(root.querySelector(".viewer-shell")).toBeNull();
  });

  it("colorea con una sola temática, sin perder el foco ni cerrar las tablas", async () => {
    const visor = await abrir();
    const boton = visor.el<HTMLButtonElement>('[data-lod1-theme="dwellings"]');
    const tabla = visor.el<HTMLDetailsElement>(
      '.gemelo-chart[data-tema="use"] details',
    );
    tabla.open = true;
    visor.el<HTMLButtonElement>('[data-unidad="inmuebles"]').click();
    boton.focus();

    boton.click();

    expect(visor.ultimaCapa()[3]?.colorMode).toBe("dwellings");
    expect(
      visor.root.querySelectorAll('[data-lod1-theme][aria-pressed="true"]'),
    ).toEqual(expect.objectContaining({ length: 1 }));
    expect(visor.el("#viewer-status").textContent).toBe(
      "Temática del mapa: Inmuebles residenciales.",
    );
    expect(document.activeElement).toBe(boton);
    expect(tabla.open).toBe(true);

    visor.elegir("santa-cruz");

    expect(tabla.open).toBe(true);
    expect(boton.getAttribute("aria-pressed")).toBe("true");
    expect(visor.el('[data-unidad="inmuebles"]').getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(visor.el("#viewer-status").textContent).toBe(
      "Vista centrada en Santa Cruz.",
    );
  });

  it("abre una herramienta cada vez, y Escape la cierra antes que la ficha", async () => {
    const visor = await abrir();
    visor.pulsar(EDIFICIO_N);
    const mapaBase = visor.el("#basemap-toggle");
    visor.el("#viewer-search-toggle").click();
    mapaBase.click();
    expect(visor.el("#viewer-search-panel").hidden).toBe(true);
    expect(visor.el("#basemap-panel").hidden).toBe(false);

    visor.escape();
    expect(visor.el("#basemap-panel").hidden).toBe(true);
    expect(visor.ficha.hidden).toBe(false);

    visor.escape(document.body);
    expect(visor.ficha.hidden).toBe(true);
  });

  it("Escape en una ayuda solo cierra la ayuda", async () => {
    const visor = await abrir();
    visor.pulsar(EDIFICIO_N);
    const ayuda = visor.el(".lod1-help-trigger");
    ayuda.focus();
    const burbuja = visor.el(".lod1-help-tooltip");
    expect(burbuja.hidden).toBe(false);

    visor.escape(ayuda);

    expect(burbuja.hidden).toBe(true);
    expect(visor.ficha.hidden).toBe(false);
  });

  it("Escape con una medición en curso no cierra la ficha", async () => {
    const visor = await abrir();
    visor.pulsar(EDIFICIO_N);
    visor.el('[aria-controls="menu-mediciones"]').click();
    const medir = visor.el("[data-measure-mode]");
    medir.click();
    expect(medir.getAttribute("aria-pressed")).toBe("true");

    visor.escape();

    expect(medir.getAttribute("aria-pressed")).toBe("false");
    expect(visor.ficha.hidden).toBe(false);
  });

  it("desde el buscador abre la ficha por referencia y devuelve el foco al cerrar", async () => {
    const visor = await abrir({ vista: "3d" });
    await visor.buscar("calle uno");
    const boton = visor.el<HTMLButtonElement>(".viewer-search-ficha");
    expect(boton.textContent).toBe("Ver ficha del edificio");
    expect(visor.ficha.hidden).toBe(true);

    boton.focus();
    boton.click();

    expect(visor.ficha.hidden).toBe(false);
    expect(visor.ultimaCapa()[1]).toBe(EDIFICIO_N);
    expect(document.activeElement).toBe(visor.el("#lod1-selection-heading"));

    visor.el('[data-lod1-action="close"]').click();
    expect(visor.ficha.hidden).toBe(true);
    expect(document.activeElement).toBe(boton);
  });

  it("no ofrece la ficha para una referencia sin edificio publicado", async () => {
    const visor = await abrir({ vista: "3d" });

    await visor.buscar("otra calle");

    expect(visor.root.querySelector(".viewer-search-ficha")).toBeNull();
  });

  it("ofrece la ficha de un resultado anterior cuando termina la carga", async () => {
    let soltar = (): void => {};
    const espera = new Promise<void>((done) => {
      soltar = done;
    });
    const visor = await abrir({ vista: "3d", espera });
    await visor.buscar("calle uno");
    expect(visor.root.querySelector(".viewer-search-ficha")).toBeNull();
    expect(visor.el("#gemelo-indicadores").textContent).toContain("Cargando datos");
    expect(visor.root.querySelector(".gemelo-kpi")).toBeNull();

    soltar();
    await visor.cargado();

    expect(visor.root.querySelector(".viewer-search-ficha")).not.toBeNull();
  });

  it("cerrada una ficha abierta desde el mapa, el foco va al lienzo", async () => {
    const visor = await abrir();
    visor.pulsar(EDIFICIO_N);
    const cerrar = visor.el('[data-lod1-action="close"]');
    cerrar.focus();

    cerrar.click();

    expect(document.activeElement).toBe(visor.mapa.canvas);
  });

  it("informa del fallo en los indicadores y reintenta sin recargar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let caido = true;
    const visor = await abrir({ falla: () => caido });
    const reintentar = await vi.waitFor(() => {
      const boton = visor.root.querySelector<HTMLButtonElement>(".gemelo-error button");
      expect(boton).not.toBeNull();
      return boton!;
    });
    expect(visor.root.querySelector(".gemelo-kpi")).toBeNull();
    expect(visor.el<HTMLSelectElement>("#lod1-ambito-select").disabled).toBe(true);
    // El mapa base y las herramientas siguen disponibles.
    visor.el("#basemap-toggle").click();
    expect(visor.el("#basemap-panel").hidden).toBe(false);

    caido = false;
    reintentar.focus();
    reintentar.click();

    expect(document.activeElement).toBe(visor.el("#gemelo-indicadores"));
    await visor.cargado();
    expect(visor.el('[data-kpi="edificios"] strong').textContent).toBe("1");
    expect(document.activeElement).toBe(visor.el("#gemelo-indicadores"));
    expect(visor.el<HTMLSelectElement>("#lod1-ambito-select").disabled).toBe(false);
  });

  it("centra descontando la ficha y mueve la cámara si tapa el edificio", async () => {
    const visor = await abrir();
    const caja = (left: number, top: number, right: number, bottom: number) =>
      ({
        left,
        top,
        right,
        bottom,
        width: right - left,
        height: bottom - top,
      }) as DOMRect;
    visor.el("#cordoba-map").getBoundingClientRect = () => caja(0, 0, 800, 600);
    visor.ficha.getBoundingClientRect = () => caja(12, 12, 332, 560);
    visor.mapa.project.mockReturnValue({ x: 100, y: 300 });

    visor.pulsar(EDIFICIO_N);

    expect(visor.mapa.easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: [-8, 0] }),
    );
    expect(visor.mapa.easeTo.mock.calls.at(-1)![0]).not.toHaveProperty("padding");

    visor.mapa.fitBounds.mockClear();
    visor.el('[data-lod1-action="center"]').click();
    expect(visor.mapa.fitBounds.mock.calls[0]![1]).toMatchObject({
      padding: { left: 344, right: 40, top: 40, bottom: 40 },
    });

    visor.mapa.easeTo.mockClear();
    visor.mapa.project.mockReturnValue({ x: 600, y: 300 });
    visor.pulsar(EDIFICIO_N);
    expect(visor.mapa.easeTo).not.toHaveBeenCalled();
  });
});

/** `matchMedia` que emite `change` al entrar o salir de la composición estrecha. */
function simularPantalla(inicial: boolean) {
  let estrecha = inicial;
  const oyentes = new Set<() => void>();
  vi.stubGlobal("matchMedia", (consulta: string) => {
    const esEstrecha = consulta === PANTALLA_ESTRECHA;
    return {
      get matches() {
        return esEstrecha && estrecha;
      },
      addEventListener: (_tipo: string, oyente: () => void) => {
        if (esEstrecha) oyentes.add(oyente);
      },
      removeEventListener: () => {},
    };
  });
  return (valor: boolean): void => {
    estrecha = valor;
    for (const oyente of oyentes) oyente();
  };
}

describe("composición estrecha (criterios 8, 9 y 10)", { timeout: 20_000 }, () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function estrecha(opciones: Opciones = {}) {
    const cambiar = simularPantalla(true);
    const visor = await abrir(opciones);
    const shell = visor.el(".gemelo-shell");
    return {
      ...visor,
      cambiar,
      estado: (): string => `${shell.dataset.vista} ${shell.dataset.panel}`,
      herramientas: visor.el<HTMLButtonElement>(".gemelo-herramientas-toggle"),
      ampliar: visor.el<HTMLButtonElement>("[data-panel-ampliar]"),
      elegirHerramienta(selector: string): void {
        visor.el(".gemelo-herramientas-toggle").click();
        visor.el(selector).click();
      },
    };
  }

  const sinIdsRepetidos = (root: HTMLElement): void => {
    const ids = Array.from(root.querySelectorAll("[id]"), (nodo) => nodo.id);
    expect(new Set(ids).size).toBe(ids.length);
  };

  it("usa la misma condición en CSS, con el móvil apaisado incluido", () => {
    const css = readFileSync(resolve("src/style.css"), "utf8").replace(/\s+/g, " ");

    expect(PANTALLA_ESTRECHA).toContain("(max-height: 500px) and (pointer: coarse)");
    expect(css).toContain(`@media ${PANTALLA_ESTRECHA} {`);
  });

  it("ajusta el mapa al recolocar los bloques, antes de cargar los edificios", () => {
    simularPantalla(true);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    const root = document.createElement("div");
    document.body.appendChild(root);

    renderViewer(root, GEMELO);

    expect((mapas.creados.at(-1) as Mapa).resize).toHaveBeenCalled();
  });

  it("empieza plegado en «Resumen», con indicadores y calidad en el panel", async () => {
    const visor = await estrecha();
    const resumen = visor.el("#gemelo-resumen");

    expect(visor.estado()).toBe("resumen plegado");
    // La fila de filtros va delante, oculta mientras no hay filtros.
    const filtros = visor.el("#gemelo-filtros");
    expect(resumen.firstElementChild).toBe(filtros);
    expect(filtros.hidden).toBe(true);
    expect(filtros.nextElementSibling).toBe(visor.el("#gemelo-indicadores"));
    expect(resumen.lastElementChild).toBe(visor.el(".gemelo-calidad"));
    expect(visor.ampliar.textContent).toBe("Ampliar");
    expect(visor.ampliar.getAttribute("aria-expanded")).toBe("false");
    // El menú de enlaces sigue al botón que lo abre.
    expect(visor.el(".gemelo-menu").nextElementSibling).toBe(
      visor.el("#gemelo-enlaces"),
    );
    sinIdsRepetidos(visor.root);
  });

  it("al seleccionar muestra «Edificio» ampliado y cierra la herramienta", async () => {
    const visor = await estrecha();
    visor.elegirHerramienta("#basemap-toggle");
    const caja = (bottom: number) =>
      ({ left: 0, top: 0, right: 375, bottom, width: 375, height: bottom }) as DOMRect;
    visor.el("#cordoba-map").getBoundingClientRect = () => caja(280);
    visor.mapa.project.mockReturnValue({ x: 100, y: 270 });

    visor.pulsar(EDIFICIO_N);

    expect(visor.estado()).toBe("edificio ampliado");
    expect(visor.el("#basemap-panel").hidden).toBe(true);
    // Espera a los demás manejadores del clic antes de mover la cámara.
    await Promise.resolve();
    expect(visor.mapa.easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: [-87.5, 92] }),
    );
  });

  it("cambiar de vista o plegar no borra selección, ámbito ni temática", async () => {
    const visor = await estrecha();
    visor.el('[data-tematica="construction"]').click();
    visor.pulsar(EDIFICIO_N);

    visor.el('[data-panel-vista="resumen"]').click();
    visor.ampliar.click();

    expect(visor.estado()).toBe("resumen plegado");
    expect(visor.ficha.hidden).toBe(false);
    expect(visor.ultimaCapa()[1]).toBe(EDIFICIO_N);
    expect(visor.ultimaCapa()[3]?.colorMode).toBe("construction");
    expect(visor.el<HTMLSelectElement>("#lod1-ambito-select").value).toBe("noroeste");

    visor.el('[data-panel-vista="edificio"]').click();
    visor.ampliar.click();
    visor.el('[data-lod1-action="close"]').click();

    // Cerrar la ficha vuelve a «Resumen» y conserva el tamaño del panel.
    expect(visor.estado()).toBe("resumen ampliado");
    expect(visor.ficha.hidden).toBe(true);
  });

  it("abrir una herramienta pliega el panel, y ampliarlo la cierra", async () => {
    const visor = await estrecha();
    visor.ampliar.click();
    visor.herramientas.click();
    expect(visor.estado()).toBe("resumen plegado");
    expect(visor.herramientas.getAttribute("aria-expanded")).toBe("true");

    visor.el("#basemap-toggle").click();
    expect(visor.herramientas.getAttribute("aria-expanded")).toBe("false");

    visor.ampliar.click();
    expect(visor.el("#basemap-panel").hidden).toBe(true);
    expect(visor.estado()).toBe("resumen ampliado");

    visor.el("#viewer-search-toggle").click();
    expect(visor.estado()).toBe("resumen plegado");
  });

  it("lleva el foco al panel elegido y de vuelta a «Herramientas»", async () => {
    const visor = await estrecha();
    const panel = visor.el("#basemap-panel");

    visor.elegirHerramienta("#basemap-toggle");
    expect(document.activeElement).toBe(panel);

    panel.querySelector<HTMLElement>(".panel-close")!.click();
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(visor.herramientas);

    visor.elegirHerramienta('[aria-controls="menu-mediciones"]');
    expect(document.activeElement).toBe(visor.el("#menu-mediciones"));
    visor.escape(visor.el("#menu-mediciones"));
    expect(visor.el("#menu-mediciones").hidden).toBe(true);
    expect(document.activeElement).toBe(visor.herramientas);

    visor.elegirHerramienta('.view-button[data-view="3d"]');
    expect(visor.herramientas.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(visor.herramientas);
  });

  it("Escape cierra el menú o la herramienta antes que la ficha", async () => {
    const visor = await estrecha();
    visor.pulsar(EDIFICIO_N);
    visor.herramientas.click();

    visor.escape(visor.herramientas);
    expect(visor.herramientas.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(visor.herramientas);
    expect(visor.ficha.hidden).toBe(false);

    visor.elegirHerramienta("#share-toggle");
    visor.escape(document.body);
    expect(visor.el("#share-panel").hidden).toBe(true);
    expect(visor.ficha.hidden).toBe(false);

    const menu = visor.el<HTMLButtonElement>(".gemelo-menu");
    menu.click();
    visor.escape(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(visor.ficha.hidden).toBe(false);

    visor.escape(document.body);
    expect(visor.ficha.hidden).toBe(true);
    // Abrir la herramienta había plegado el panel; cerrar la ficha lo conserva.
    expect(visor.estado()).toBe("resumen plegado");
  });

  it("el selector cambia a la vez gráfico y mapa, y anuncia una vez", async () => {
    const visor = await estrecha();
    const boton = visor.el<HTMLButtonElement>('[data-tematica="dwellings"]');
    const anuncios: string[] = [];
    const status = visor.el("#viewer-status");
    new MutationObserver(() => anuncios.push(status.textContent!)).observe(status, {
      childList: true,
    });
    visor.ampliar.click();
    boton.focus();

    boton.click();
    boton.click();
    await Promise.resolve();

    expect(visor.ultimaCapa()[3]?.colorMode).toBe("dwellings");
    expect(document.activeElement).toBe(boton);
    expect(boton.getAttribute("aria-pressed")).toBe("true");
    expect(visor.root.querySelectorAll('[data-tematica][aria-pressed="true"]')).toEqual(
      expect.objectContaining({ length: 1 }),
    );
    expect(visor.el('[data-lod1-theme="dwellings"]').getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(anuncios).toEqual(["Temática del mapa: Inmuebles residenciales."]);
  });

  it("al cruzar los 740 px conserva estado y foco, sin duplicar nada", async () => {
    const cambiar = simularPantalla(false);
    const visor = await abrir();
    const shell = visor.el(".gemelo-shell");
    const indicadores = visor.el("#gemelo-indicadores");
    const calidad = visor.el(".gemelo-calidad");
    const orden = (): string[] =>
      Array.from(shell.querySelectorAll("*"), (nodo) => nodo.outerHTML.split(">")[0]!);
    const ancha = orden().length;
    visor.el<HTMLButtonElement>('[data-unidad="inmuebles"]').click();
    const verEnElMapa = visor.el<HTMLButtonElement>('[data-lod1-theme="dwellings"]');
    verEnElMapa.click();
    verEnElMapa.focus();

    cambiar(true);

    expect(shell.dataset.vista).toBe("resumen");
    expect(shell.dataset.panel).toBe("ampliado");
    expect(document.activeElement).toBe(visor.el('[data-tematica="dwellings"]'));
    expect(indicadores.parentElement).toBe(visor.el("#gemelo-resumen"));
    sinIdsRepetidos(visor.root);
    expect(orden()).toHaveLength(ancha);

    cambiar(false);

    expect(document.activeElement).toBe(verEnElMapa);
    const filtros = visor.el("#gemelo-filtros");
    expect(indicadores.nextElementSibling).toBe(filtros);
    expect(filtros.nextElementSibling).toBe(visor.el(".gemelo-principal"));
    expect(calidad).toBe(visor.el(".gemelo-principal").lastElementChild);
    expect(visor.el(".gemelo-ambito").nextElementSibling).toBe(
      visor.el("#gemelo-enlaces"),
    );
    expect(visor.ultimaCapa()[3]?.colorMode).toBe("dwellings");
    expect(visor.el('[data-unidad="inmuebles"]').getAttribute("aria-pressed")).toBe(
      "true",
    );

    // Con un edificio seleccionado y el foco en las herramientas.
    visor.pulsar(EDIFICIO_N);
    visor.el("#basemap-toggle").focus();

    cambiar(true);

    expect(shell.dataset.vista).toBe("edificio");
    expect(shell.dataset.panel).toBe("ampliado");
    expect(document.activeElement).toBe(visor.el(".gemelo-herramientas-toggle"));

    cambiar(false);

    expect(document.activeElement).toBe(visor.el("#basemap-toggle"));
    expect(visor.ficha.hidden).toBe(false);
  });

  it("una herramienta abierta sigue abierta, con el panel plegado", async () => {
    const cambiar = simularPantalla(false);
    const visor = await abrir();
    visor.pulsar(EDIFICIO_N);
    visor.el("#basemap-toggle").click();

    cambiar(true);

    expect(visor.el("#basemap-panel").hidden).toBe(false);
    expect(visor.el(".gemelo-shell").dataset.panel).toBe("plegado");
  });

  describe("selección con una pulsación en el mapa", () => {
    /** El edificio se selecciona al soltar; el `click` llega después. */
    async function pulsacion() {
      const visor = await estrecha();
      vi.useFakeTimers();
      const emitir = (tipo: string, destino: Element = visor.mapa.canvas): void => {
        destino.dispatchEvent(new MouseEvent(tipo, { bubbles: true }));
      };
      return {
        ...visor,
        emitir,
        soltarSobre(edificio: string): void {
          emitir("pointerdown");
          emitir("pointerup");
          visor.pulsar(edificio);
        },
      };
    }

    afterEach(() => {
      vi.useRealTimers();
    });

    it("no mueve nada hasta que llega su click, y entonces selecciona", async () => {
      const visor = await pulsacion();
      const clickEnMapa = vi.fn(() => visor.estado());
      visor.mapa.canvas.addEventListener("click", clickEnMapa);

      visor.soltarSobre(EDIFICIO_N);
      expect(visor.estado()).toBe("resumen plegado");
      expect(visor.ficha.hidden).toBe(true);

      visor.emitir("click");
      // El mapa atiende el click con la composición que se pulsó.
      expect(clickEnMapa).toHaveReturnedWith("resumen plegado");
      expect(visor.estado()).toBe("edificio ampliado");
      expect(visor.ficha.hidden).toBe(false);
      expect(visor.el("#viewer-status").textContent).toContain(EDIFICIO_N);
    });

    it("selecciona aunque el click no llegue", async () => {
      const visor = await pulsacion();

      visor.soltarSobre(EDIFICIO_N);
      vi.advanceTimersByTime(500);

      expect(visor.estado()).toBe("edificio ampliado");
    });

    it("no amplía el panel en mitad de una segunda pulsación", async () => {
      const visor = await pulsacion();

      visor.soltarSobre(EDIFICIO_N);
      vi.advanceTimersByTime(300);
      visor.emitir("pointerdown");
      vi.advanceTimersByTime(1000);
      expect(visor.estado()).toBe("resumen plegado");

      visor.emitir("pointerup");
      visor.emitir("click");
      expect(visor.estado()).toBe("edificio ampliado");
    });

    describe("doble toque", () => {
      async function conToque() {
        const visor = await pulsacion();
        const bajar = (destino: Element, x: number, tipo = "touch"): void => {
          const evento = new MouseEvent("pointerdown", {
            bubbles: true,
            clientX: x,
            clientY: 100,
          });
          Object.defineProperty(evento, "pointerType", { value: tipo });
          destino.dispatchEvent(evento);
        };
        const recibido = vi.fn();
        for (const tipo of ["pointerdown", "pointerup", "click"]) {
          visor.mapa.canvas.addEventListener(tipo, recibido);
        }
        bajar(visor.mapa.canvas, 100);
        visor.emitir("pointerup");
        visor.pulsar(EDIFICIO_N);
        visor.emitir("click");
        expect(visor.estado()).toBe("edificio ampliado");
        recibido.mockClear();
        return { ...visor, bajar, recibido };
      }

      it("descarta el segundo toque, también sobre el panel", async () => {
        const visor = await conToque();

        vi.advanceTimersByTime(90);
        visor.bajar(visor.mapa.canvas, 105);
        visor.emitir("pointerup");
        visor.emitir("click");
        expect(visor.recibido).not.toHaveBeenCalled();

        vi.advanceTimersByTime(90);
        visor.bajar(visor.ampliar, 105);
        visor.emitir("click", visor.ampliar);
        expect(visor.estado()).toBe("edificio ampliado");
      });

      it("atiende un toque posterior, uno en otro sitio y el ratón", async () => {
        const visor = await conToque();

        visor.bajar(visor.mapa.canvas, 180);
        expect(visor.recibido).toHaveBeenCalledTimes(1);

        const otro = await conToque();
        vi.advanceTimersByTime(600);
        otro.bajar(otro.mapa.canvas, 100);
        expect(otro.recibido).toHaveBeenCalledTimes(1);

        const raton = await conToque();
        raton.bajar(raton.mapa.canvas, 100, "mouse");
        expect(raton.recibido).toHaveBeenCalledTimes(1);
      });
    });

    it("una pulsación fuera del mapa no retrasa la selección", async () => {
      const visor = await pulsacion();

      // Un arrastre anterior en el mapa, sin click, tampoco deja la espera activa.
      visor.emitir("pointerdown");
      visor.emitir("pointerup");
      visor.emitir("pointerdown", visor.ampliar);
      visor.emitir("pointerup", visor.ampliar);
      visor.pulsar(EDIFICIO_N);

      expect(visor.estado()).toBe("edificio ampliado");
    });
  });

  it("midiendo, seleccionar no cambia el tamaño del mapa", async () => {
    const visor = await estrecha();
    visor.elegirHerramienta('[aria-controls="menu-mediciones"]');
    visor.el('[data-measure-mode="distance"]').click();

    visor.pulsar(EDIFICIO_N);

    expect(visor.estado()).toBe("edificio plegado");
  });

  it("el error de carga queda a la vista con el panel plegado", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const visor = await estrecha({ falla: () => true });
    visor.el('[data-panel-vista="edificio"]').click();

    await vi.waitFor(
      () => expect(visor.root.querySelector(".gemelo-error button")).not.toBeNull(),
      { timeout: 10_000 },
    );

    expect(visor.estado()).toBe("resumen plegado");
    expect(visor.el(".gemelo-error").closest("#gemelo-resumen")).not.toBeNull();
  });
});
