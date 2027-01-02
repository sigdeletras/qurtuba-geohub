/**
 * Integración de los filtros por gráficos (spec `gemelo-filtros`, entrega A): el visor
 * entero del Gemelo urbano con un mapa sin WebGL y dos ámbitos de prueba.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderViewer } from "./viewer";
import { PANTALLA_ESTRECHA } from "./viewer-gemelo-dashboard";
import * as lod1 from "./viewer-lod1";
import { GEMELO } from "./viewer-test-support";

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
  on: ReturnType<typeof vi.fn>;
  easeTo: ReturnType<typeof vi.fn>;
  fitBounds: ReturnType<typeof vi.fn>;
};

const LAT = 37.89;

/** Identificador, uso, inmuebles y año de cada edificio. */
const AMBITOS = [
  {
    id: "noroeste",
    nombre: "Noroeste (zona piloto)",
    tipo: "cabecera-distrito",
    lon: -4.8,
    edificios: [
      ["N1", "residential", 1, 1990],
      ["N2", "industrial", 0, 1975],
      ["N3", "industrial", 0, null],
      ["N4", "retail", 5, 2005],
      ["N5", "residential", 30, 2010],
    ],
  },
  {
    id: "santa-cruz",
    nombre: "Santa Cruz",
    tipo: "nucleo-secundario",
    lon: -4.63,
    edificios: [["S1", "residential", 1, 1960]],
  },
] as const;

const REGISTRO = {
  ambitos: AMBITOS.map((ambito) => ({
    id: ambito.id,
    nombre: ambito.nombre,
    tipo: ambito.tipo,
    fuente: "Prueba",
    geojson: `${ambito.id}.geojson`,
    manifest: `${ambito.id}.manifest.json`,
    bbox: [ambito.lon - 0.005, LAT - 0.005, ambito.lon + 0.005, LAT + 0.005],
    edificios: ambito.edificios.length,
    excluidos: 0,
  })),
};

function edificio(
  [id, use, dwellings, construction_year]: readonly [
    string,
    string,
    number,
    number | null,
  ],
  lon: number,
): unknown {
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
      use,
      height_m: 6,
      base_z: 100,
      top_z: 106,
      height_quality: "suficiente",
      footprint_m2: 50,
      volume_m3: 300,
      parts: 1,
      dwellings,
      construction_year,
    },
  };
}

type Opciones = {
  movil?: boolean;
  fallan?: () => readonly string[];
  /** Retiene la respuesta de los datos. */
  espera?: Promise<void>;
};

function servir({ fallan, espera }: Opciones): void {
  const json = (datos: unknown) => new Response(JSON.stringify(datos), { status: 200 });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL) => {
      const url = String(entrada);
      // El catálogo y el enriquecimiento quedan pendientes: no intervienen.
      if (!url.includes("lod1/")) return new Promise<Response>(() => {});
      await espera;
      if (url.endsWith("lod1/ambitos.json")) return json(REGISTRO);
      const ambito = AMBITOS.find((item) => url.endsWith(`lod1/${item.id}.geojson`))!;
      if (fallan?.().includes(ambito.id)) return new Response("", { status: 500 });
      return json({
        type: "FeatureCollection",
        features: ambito.edificios.map((fila) => edificio(fila, ambito.lon)),
      });
    }),
  );
}

function montar(consulta = "", opciones: Opciones = {}) {
  servir(opciones);
  let estrecha = Boolean(opciones.movil);
  const oyentes: Array<() => void> = [];
  vi.stubGlobal(
    "matchMedia",
    vi.fn((css: string) => ({
      get matches() {
        return estrecha && css === PANTALLA_ESTRECHA;
      },
      addEventListener: (_tipo: string, oyente: () => void) => oyentes.push(oyente),
    })),
  );
  const capa = vi.spyOn(lod1, "createLod1Layer");
  window.history.replaceState(null, "", `/gemelo.html?view=2d&${consulta}`);
  const root = document.createElement("div");
  document.body.appendChild(root);
  renderViewer(root, GEMELO);
  const mapa = mapas.creados.at(-1) as Mapa;
  for (const [evento, manejador] of mapa.on.mock.calls) {
    if (evento === "style.load") (manejador as () => void)();
  }
  const el = <T extends HTMLElement = HTMLElement>(selector: string): T =>
    root.querySelector<T>(selector)!;
  const status = el("#viewer-status");
  const barra = (tema: string, categoria: string): HTMLElement =>
    el(`.gemelo-chart[data-tema="${tema}"] [data-categoria="${categoria}"]`);
  const boton = (tema: string, categoria: string): HTMLButtonElement =>
    barra(tema, categoria).querySelector("button")!;
  const lista = (lado: "desde" | "hasta"): HTMLSelectElement =>
    el<HTMLSelectElement>(`[data-decada="${lado}"]`);
  const elegir = (select: HTMLSelectElement, valor: string): void => {
    select.value = valor;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const enlace = (): URLSearchParams => {
    el("#share-toggle").click();
    const url = el<HTMLInputElement>("#share-url").value;
    el("#share-toggle").click();
    return new URL(url).searchParams;
  };
  return {
    root,
    mapa,
    el,
    status,
    barra,
    boton,
    lista,
    elegir,
    enlace,
    fila: el("#gemelo-filtros"),
    select: el<HTMLSelectElement>("#lod1-ambito-select"),
    kpi: (id: string) => el(`.gemelo-kpi[data-kpi="${id}"] strong`).textContent,
    cuenta: () => el("#gemelo-filtros [data-filtros-cuenta]").textContent,
    etiquetas: (): HTMLButtonElement[] =>
      Array.from(root.querySelectorAll(".gemelo-etiqueta")),
    cumplen: () => [...(capa.mock.calls.at(-1)![3]?.destacados ?? [])].sort().join(),
    pulsarEdificio: (id: string) => capa.mock.calls.at(-1)![2](id),
    redimensionar: (valor: boolean) => {
      estrecha = valor;
      for (const oyente of oyentes) oyente();
    },
  };
}

async function abrir(consulta = "", opciones: Opciones = {}) {
  const visor = montar(consulta, opciones);
  await vi.waitFor(() => expect(visor.status.textContent).toContain("LOD1 cargado"), {
    timeout: 10_000,
  });
  return visor;
}

/** Textos anunciados desde este momento. */
function escuchar(status: HTMLElement): () => Promise<string[]> {
  const anuncios: string[] = [];
  new MutationObserver(() => anuncios.push(status.textContent!)).observe(status, {
    childList: true,
  });
  return async () => {
    await Promise.resolve();
    return anuncios;
  };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Gemelo urbano: filtros por gráficos", { timeout: 20_000 }, () => {
  it("marca una barra: recalcula, anuncia una vez y conserva foco y cámara", async () => {
    const visor = await abrir();
    const boton = visor.boton("use", "industrial");
    const tabla = visor.el<HTMLDetailsElement>('[data-tema="use"] details');
    tabla.open = true;
    visor.mapa.fitBounds.mockClear();
    const anuncios = escuchar(visor.status);
    expect(visor.fila.hidden).toBe(true);

    boton.focus();
    boton.click();

    expect(await anuncios()).toEqual(["2 de 5 edificios."]);
    expect(document.activeElement).toBe(boton);
    expect(visor.boton("use", "industrial")).toBe(boton);
    expect(boton.getAttribute("aria-pressed")).toBe("true");
    expect(boton.getAttribute("aria-label")).toBe("Industrial: 2 edificios");
    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.kpi("edificios")).toBe("2");
    expect(visor.el('[data-kpi="edificios"] span').textContent).toBe(
      "de 5 publicados en el ámbito",
    );
    expect(visor.cuenta()).toBe("2 de 5 edificios");
    expect(visor.fila.closest("[aria-live]")).toBeNull();
    expect(tabla.open).toBe(true);
    expect(tabla.querySelector("caption")?.textContent).toContain(
      "no aplica su propio filtro",
    );
    expect(tabla.querySelector("thead")?.textContent).toContain("En el filtro");
    // El gráfico de uso no se filtra a sí mismo; los demás sí.
    expect(visor.barra("use", "residential").dataset.edificios).toBe("2");
    expect(visor.barra("dwellings", "0").dataset.edificios).toBe("2");
    expect(visor.barra("dwellings", "1").dataset.edificios).toBe("0");
    expect(visor.mapa.fitBounds).not.toHaveBeenCalled();
    expect(visor.mapa.easeTo).not.toHaveBeenCalled();
    expect(visor.enlace().get("uso")).toBe("industrial");
    expect(window.location.search).not.toContain("uso");

    boton.click();
    expect(visor.fila.hidden).toBe(true);
    expect(visor.cumplen()).toBe("");
    expect(visor.enlace().has("uso")).toBe(false);
  });

  it("una barra a cero no se marca y el nombre sigue la unidad", async () => {
    const visor = await abrir();
    visor.boton("use", "industrial").click();
    const cero = visor.boton("dwellings", "1");

    expect(cero.getAttribute("aria-disabled")).toBe("true");
    const anuncios = escuchar(visor.status);
    cero.click();
    expect(await anuncios()).toEqual([]);
    expect(cero.getAttribute("aria-pressed")).toBe("false");

    visor.boton("use", "industrial").click();
    visor.el('[data-unidad="inmuebles"]').click();
    expect(visor.boton("dwellings", "7-30").getAttribute("aria-label")).toBe(
      "7–30 inmuebles residenciales: 30 inmuebles",
    );
    // Aunque la unidad dé cero, manda el número de edificios.
    expect(visor.boton("dwellings", "0").hasAttribute("aria-disabled")).toBe(false);
  });

  it("al quitar etiquetas el foco pasa a la siguiente, la anterior o el ámbito", async () => {
    const visor = await abrir();
    visor.boton("use", "residential").click();
    visor.boton("use", "retail").click();
    visor.boton("dwellings", "1").click();
    expect(visor.etiquetas().map((b) => b.getAttribute("aria-label"))).toEqual([
      "Quitar el filtro Residencial",
      "Quitar el filtro Comercio",
      "Quitar el filtro 1 inmueble residencial",
    ]);

    visor.etiquetas()[0]!.click();
    expect(document.activeElement).toBe(visor.etiquetas()[0]);
    visor.etiquetas()[1]!.click();
    expect(document.activeElement).toBe(visor.etiquetas()[0]);
    visor.etiquetas()[0]!.click();
    expect(document.activeElement).toBe(visor.select);
    expect(visor.fila.hidden).toBe(true);

    visor.boton("use", "retail").click();
    visor.el("#gemelo-filtros [data-filtros-quitar]").click();
    expect(visor.fila.hidden).toBe(true);
    expect(document.activeElement).toBe(visor.select);
    expect(visor.status.textContent).toBe("5 de 5 edificios.");
  });

  it("temática, vista y Escape conservan los filtros; cambiar de ámbito los quita", async () => {
    const visor = await abrir();
    visor.boton("use", "industrial").click();

    visor.el('[data-lod1-theme="construction"]').click();
    visor.el('.view-button[data-view="3d"]').click();
    visor.select.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.fila.hidden).toBe(false);
    expect(visor.el("#gemelo-leyenda").hidden).toBe(false);

    visor.elegir(visor.select, "santa-cruz");
    expect(visor.fila.hidden).toBe(true);
    expect(visor.cumplen()).toBe("");
    expect(visor.kpi("edificios")).toBe("1");
    expect(visor.boton("use", "residential").getAttribute("aria-pressed")).toBe(
      "false",
    );
    expect(visor.enlace().has("uso")).toBe(false);
  });

  it("el seleccionado que deja de cumplir conserva la ficha y lo indica", async () => {
    const visor = await abrir();
    const nota = visor.el("#lod1-selection-filtro");
    visor.pulsarEdificio("N1");
    const campos = visor.el("#lod1-selection-fields").firstElementChild;
    expect(nota.hidden).toBe(true);

    visor.boton("use", "industrial").focus();
    visor.boton("use", "industrial").click();

    expect(nota.hidden).toBe(false);
    expect(nota.textContent).toBe("No cumple los filtros activos");
    expect(visor.el("#lod1-selection").hidden).toBe(false);
    expect(visor.el("#lod1-selection-fields").firstElementChild).toBe(campos);
    expect(document.activeElement).toBe(visor.boton("use", "industrial"));

    visor.pulsarEdificio("N2");
    expect(nota.hidden).toBe(true);
    visor.pulsarEdificio("N4");
    expect(nota.hidden).toBe(false);
    // De otro ámbito no se dice nada.
    visor.pulsarEdificio("S1");
    expect(nota.hidden).toBe(true);
  });

  it("las listas de décadas filtran sin recrearse y cuentan los sin año", async () => {
    const visor = await abrir();
    const desde = visor.lista("desde");
    const hasta = visor.lista("hasta");
    const opcion = desde.options[1];
    const sinAnio = visor.el("#gemelo-sin-anio-fuera");
    expect([desde.value, hasta.value]).toEqual(["", ""]);
    expect(sinAnio.hidden).toBe(true);

    desde.focus();
    visor.elegir(desde, "1990");

    expect(document.activeElement).toBe(desde);
    expect(desde.options[1]).toBe(opcion);
    expect([desde.value, hasta.value]).toEqual(["1990", "2010"]);
    expect(visor.cumplen()).toBe("N1,N4,N5");
    expect(sinAnio.textContent).toBe("1 edificio sin año queda fuera del filtro.");
    expect(visor.etiquetas()[0]?.textContent).toBe("1990–2019");
    expect(visor.enlace().get("construccion")).toBe("1990-2019");

    visor.boton("use", "retail").click();
    expect(sinAnio.textContent).toBe("0 edificios sin año quedan fuera del filtro.");

    visor.elegir(hasta, "");
    expect([desde.value, hasta.value]).toEqual(["", ""]);
  });

  it("las barras de década se pulsan con el puntero, no en la estrecha", async () => {
    const visor = await abrir();
    const barra = visor.barra("construction", "1970");
    expect(barra.querySelector("button")).toBeNull();

    barra.click();
    expect(visor.cumplen()).toBe("N2");
    expect(barra.classList.contains("is-marcada")).toBe(true);
    // A cero y sin ser la elegida: no hace nada.
    visor.barra("construction", "1980").click();
    expect(visor.cumplen()).toBe("N2");
    barra.click();
    expect(visor.fila.hidden).toBe(true);

    visor.redimensionar(true);
    barra.click();
    expect(visor.fila.hidden).toBe(true);
  });

  it("sin resultados: ceros, mensaje y gráficos operables", async () => {
    const visor = await abrir("uso=industrial&inmuebles=7-30");

    expect(visor.kpi("edificios")).toBe("0");
    expect(visor.kpi("altura")).toBe("—");
    expect(visor.el('[data-kpi="altura"] span').textContent).toBe("Máxima: —");
    expect(visor.kpi("anio")).toBe("—");
    expect(visor.el("[data-filtros-vacio]").hidden).toBe(false);
    expect(visor.cuenta()).toBe("0 de 5 edificios");
    expect(visor.boton("use", "residential").dataset.categoria).toBeUndefined();
    expect(visor.boton("use", "residential").hasAttribute("aria-disabled")).toBe(false);

    visor.boton("use", "industrial").click();
    expect(visor.cumplen()).toBe("N5");
    expect(visor.el("[data-filtros-vacio]").hidden).toBe(true);
  });

  it("un uso del enlace que no está en el ámbito se ve marcado y se puede quitar", async () => {
    const visor = await abrir("uso=agriculture");
    const boton = visor.boton("use", "agriculture");
    expect(boton.getAttribute("aria-pressed")).toBe("true");
    expect(boton.hasAttribute("aria-disabled")).toBe(false);

    boton.focus();
    boton.click();

    expect(visor.el('[data-categoria="agriculture"]')).toBeNull();
    expect(document.activeElement?.closest('[data-tema="use"]')).not.toBeNull();
  });

  it("el enlace reproduce ámbito y cifras sin mover la cámara de `cam`", async () => {
    const visor = await abrir(
      "cam=-4.8,37.89,15,0,0&uso=retail,residential&inmuebles=1",
    );

    expect(visor.cumplen()).toBe("N1");
    expect(visor.status.textContent).toContain("1 de 5 edificios.");
    expect(visor.mapa.fitBounds).not.toHaveBeenCalled();
    expect(visor.mapa.easeTo).not.toHaveBeenCalled();
    const params = visor.enlace();
    expect(params.get("uso")).toBe("residential,retail");
    expect(params.get("inmuebles")).toBe("1");
  });

  it("ignora y avisa cada parámetro no válido, y aplica los demás", async () => {
    const visor = await abrir("uso=industrial&inmuebles=8-20&construccion=");

    const aviso = visor.el("#viewer-notice").textContent!;
    for (const texto of [
      "El filtro de inmuebles residenciales del enlace no es válido",
      "El filtro de construcción del enlace no es válido",
    ]) {
      expect(aviso).toContain(texto);
      expect(visor.status.textContent).toContain(texto);
    }
    expect(aviso).not.toContain("El filtro de uso");
    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.enlace().has("inmuebles")).toBe(false);
  });

  it.each([
    ["ambito=no-existe&uso=industrial", {}],
    ["ambito=NO_VALIDO&uso=industrial", {}],
    // Sin `ambito`, el enlace se refiere al primero, que no carga.
    ["uso=residential", { fallan: () => ["noroeste"] }],
  ])(
    "con el ámbito no disponible ignora los filtros: %s",
    async (consulta, opciones) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const visor = await abrir(consulta, opciones);

      expect(visor.fila.hidden).toBe(true);
      expect(visor.cumplen()).toBe("");
      expect(visor.el("#viewer-notice").textContent).toContain(
        "Los filtros del enlace se han ignorado",
      );
      expect(visor.status.textContent).toContain("Los filtros del enlace");
      expect(visor.enlace().has("uso")).toBe(false);
    },
  );

  it("antes de cargar, compartir conserva los filtros del enlace", async () => {
    let soltar = (): void => {};
    const espera = new Promise<void>((resolve) => (soltar = resolve));
    const visor = montar("uso=industrial&construccion=1970-1979", { espera });

    await vi.waitFor(() => expect(visor.status.textContent).toBe("Cargando LOD1…"));
    const antes = visor.enlace();
    expect(antes.get("uso")).toBe("industrial");
    expect(antes.get("construccion")).toBe("1970-1979");

    soltar();
    await vi.waitFor(() =>
      expect(visor.status.textContent).toContain("1 de 5 edificios."),
    );
  });

  it("tras un fallo los conserva y el reintento los aplica", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let falla = true;
    const visor = montar("uso=industrial", {
      fallan: () => (falla ? ["noroeste", "santa-cruz"] : []),
    });
    await vi.waitFor(() =>
      expect(visor.root.querySelector("#gemelo-kpis button")).not.toBeNull(),
    );
    expect(visor.enlace().get("uso")).toBe("industrial");

    falla = false;
    visor.el("#gemelo-kpis button").click();

    await vi.waitFor(() => expect(visor.cumplen()).toBe("N2,N3"));
    expect(visor.fila.hidden).toBe(false);
  });

  it("en la estrecha, la fila va en «Resumen» y el aviso sobre el mapa", async () => {
    const visor = await abrir("", { movil: true });
    const aviso = visor.el("#gemelo-filtros-aviso");
    const resumen = visor.el("#gemelo-resumen");
    expect(aviso.hidden).toBe(true);
    expect(resumen.firstElementChild).toBe(visor.fila);

    visor.boton("use", "industrial").click();

    expect(aviso.hidden).toBe(false);
    expect(aviso.querySelector("p")?.textContent).toBe("2 de 5 edificios");
    expect(aviso.closest(".viewer-map-area")).not.toBeNull();

    // El foco se conserva al cambiar de composición.
    visor.etiquetas()[0]!.focus();
    visor.redimensionar(false);
    expect(document.activeElement).toBe(visor.etiquetas()[0]);
    expect(visor.fila.nextElementSibling).toBe(visor.el(".gemelo-principal"));
    visor.redimensionar(true);
    expect(document.activeElement).toBe(visor.etiquetas()[0]);
    expect(resumen.firstElementChild).toBe(visor.fila);
    expect(visor.el(".gemelo-shell").dataset.panel).toBe("ampliado");

    aviso.querySelector("button")!.focus();
    visor.redimensionar(false);
    expect(document.activeElement).toBe(
      visor.el("#gemelo-filtros [data-filtros-quitar]"),
    );

    visor.redimensionar(true);
    aviso.querySelector("button")!.click();
    expect(aviso.hidden).toBe(true);
    expect(document.activeElement).toBe(visor.select);
  });
});
