/**
 * Integración del ámbito de análisis (spec `gemelo-ambito-analisis`): el visor entero
 * del Gemelo urbano con un mapa sin WebGL y tres ámbitos de prueba.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderViewer } from "./viewer";
import { PANTALLA_ESTRECHA } from "./viewer-gemelo-dashboard";
import * as lod1 from "./viewer-lod1";
import * as stats from "./viewer-lod1-stats";
import { GEMELO } from "./viewer-test-support";

type Caja = [number, number, number, number];

const mapas = vi.hoisted(() => ({ creados: [] as unknown[] }));
vi.mock("maplibre-gl", () => {
  class Control {}
  class Map {
    encuadre: [number, number, number, number] = [-180, -90, 180, 90];
    constructor() {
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
    getBounds = () => ({
      getWest: () => this.encuadre[0],
      getSouth: () => this.encuadre[1],
      getEast: () => this.encuadre[2],
      getNorth: () => this.encuadre[3],
    });
    getCenter = () => ({ lng: -4.78, lat: 37.88 });
    getZoom = () => 15;
    getBearing = () => 0;
    getPitch = () => 0;
    doubleClickZoom = { enable: vi.fn(), disable: vi.fn() };
    getCanvas = () => ({ style: {} });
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
  encuadre: Caja;
  on: ReturnType<typeof vi.fn>;
  easeTo: ReturnType<typeof vi.fn>;
  fitBounds: ReturnType<typeof vi.fn>;
};

const AMBITOS = [
  {
    id: "noroeste",
    nombre: "Noroeste (zona piloto)",
    tipo: "cabecera-distrito",
    lon: -4.8,
    edificios: ["N1", "N2"],
    excluidos: 7,
  },
  {
    id: "santa-cruz",
    nombre: "Santa Cruz",
    tipo: "nucleo-secundario",
    lon: -4.63,
    edificios: ["S1"],
    excluidos: 1,
  },
  {
    id: "las-quemadas",
    nombre: "Pol. Ind. Las Quemadas",
    tipo: "poligono-industrial",
    lon: -4.71,
    edificios: ["Q1", "Q2", "Q3"],
    excluidos: 4,
  },
] as const;

const LAT = 37.89;

function caja(lon: number): Caja {
  return [lon - 0.005, LAT - 0.005, lon + 0.005, LAT + 0.005];
}

function edificio(id: string, lon: number): unknown {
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
      height_m: 6,
      base_z: 100,
      top_z: 106,
      height_quality: "baja",
      footprint_m2: 50,
      volume_m3: 300,
      parts: 1,
      dwellings: 1,
      construction_year: 1990,
    },
  };
}

const REGISTRO = {
  ambitos: AMBITOS.map((ambito) => ({
    id: ambito.id,
    nombre: ambito.nombre,
    tipo: ambito.tipo,
    fuente: "Prueba",
    geojson: `${ambito.id}.geojson`,
    manifest: `${ambito.id}.manifest.json`,
    bbox: caja(ambito.lon),
    edificios: ambito.edificios.length,
    excluidos: ambito.excluidos,
  })),
};

/** El catálogo y el enriquecimiento quedan pendientes: no intervienen. */
function servir(fallan: readonly string[]): void {
  const respuesta = (datos: unknown) =>
    Promise.resolve(new Response(JSON.stringify(datos), { status: 200 }));
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      if (url.endsWith("lod1/ambitos.json")) return respuesta(REGISTRO);
      const ambito = AMBITOS.find((item) => url.endsWith(`lod1/${item.id}.geojson`));
      if (!ambito) return new Promise(() => {});
      if (fallan.includes(ambito.id)) {
        return Promise.resolve(new Response("", { status: 500 }));
      }
      return respuesta({
        type: "FeatureCollection",
        features: ambito.edificios.map((id) => edificio(id, ambito.lon)),
      });
    }),
  );
}

async function abrir(
  consulta = "",
  opciones: { fallan?: string[]; movil?: boolean } = {},
) {
  servir(opciones.fallan ?? []);
  vi.stubGlobal(
    "matchMedia",
    vi.fn((css: string) => ({
      matches: Boolean(opciones.movil) && css === PANTALLA_ESTRECHA,
    })),
  );
  const capa = vi.spyOn(lod1, "createLod1Layer");
  window.history.replaceState(null, "", `/gemelo.html?view=2d&${consulta}`);
  const root = document.createElement("div");
  document.body.appendChild(root);
  renderViewer(root, GEMELO);
  const mapa = mapas.creados.at(-1) as Mapa;
  const emitir = (evento: string): void => {
    for (const [nombre, manejador] of mapa.on.mock.calls) {
      if (nombre === evento) (manejador as () => void)();
    }
  };
  emitir("style.load");
  const elemento = <T extends HTMLElement = HTMLElement>(selector: string): T =>
    root.querySelector<T>(selector)!;
  const status = elemento("#viewer-status");
  await vi.waitFor(() => expect(status.textContent).toContain("LOD1 cargado"), {
    timeout: 10_000,
  });
  const select = elemento<HTMLSelectElement>("#lod1-ambito-select");
  const elegir = (id: string): void => {
    select.value = id;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const ultimaCapa = () => capa.mock.calls.at(-1)!;
  const pulsarEdificio = (id: string): void => ultimaCapa()[2](id);
  const enlace = (): URLSearchParams => {
    elemento("#share-toggle").click();
    const url = elemento<HTMLInputElement>("#share-url").value;
    elemento("#share-toggle").click();
    return new URL(url).searchParams;
  };
  return {
    root,
    mapa,
    emitir,
    elemento,
    status,
    select,
    elegir,
    ultimaCapa,
    pulsarEdificio,
    enlace,
    /** Cifra del indicador «Edificios»: el universo del ámbito activo. */
    universo: () => elemento('.gemelo-kpi[data-kpi="edificios"] strong').textContent,
    aviso: () => elemento("#lod1-frame-warning"),
  };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Gemelo urbano: ámbito de análisis", { timeout: 20_000 }, () => {
  it("abre con el primer ámbito, sus indicadores y sin mover el foco", async () => {
    const visor = await abrir();

    expect(visor.select.value).toBe("noroeste");
    expect(visor.universo()).toBe("2");
    expect(document.activeElement).toBe(document.body);
    expect(visor.ultimaCapa()[3]?.ambitoId).toBe("noroeste");
    // Sin `cam`, encuadra el ámbito al terminar la carga, sin animación.
    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
    expect(visor.mapa.fitBounds.mock.calls[0]![1]).toMatchObject({ duration: 0 });
    expect(visor.enlace().has("ambito")).toBe(false);
  });

  it("en pantalla estrecha, al seleccionar muestra «Edificio» ampliado", async () => {
    const visor = await abrir("", { movil: true });
    const shell = visor.elemento(".gemelo-shell");

    visor.pulsarEdificio("N1");

    expect(visor.elemento("#lod1-selection").hidden).toBe(false);
    expect(shell.dataset.vista).toBe("edificio");
    expect(shell.dataset.panel).toBe("ampliado");
  });

  it("al cambiar de ámbito centra, actualiza, atenúa y limpia la selección", async () => {
    const visor = await abrir("tema=construction");
    visor.pulsarEdificio("N1");
    visor.select.focus();
    visor.mapa.fitBounds.mockClear();
    const anuncios: string[] = [];
    new MutationObserver(() => anuncios.push(visor.status.textContent!)).observe(
      visor.status,
      { childList: true },
    );

    visor.elegir("santa-cruz");
    await Promise.resolve();

    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
    const [limites, opciones] = visor.mapa.fitBounds.mock.calls[0]!;
    expect(limites).toEqual([
      [caja(-4.63)[0], caja(-4.63)[1]],
      [caja(-4.63)[2], caja(-4.63)[3]],
    ]);
    // Sin `essential`, MapLibre omite la animación con movimiento reducido.
    expect(opciones).not.toHaveProperty("essential");
    expect(visor.universo()).toBe("1");
    expect(visor.ultimaCapa()[1]).toBeNull();
    expect(visor.ultimaCapa()[3]).toMatchObject({
      ambitoId: "santa-cruz",
      colorMode: "construction",
      extruded: false,
    });
    expect(visor.elemento("#lod1-selection-fields").childElementCount).toBe(0);
    expect(anuncios).toEqual(["Vista centrada en Santa Cruz."]);
    // Solo la región de estado anuncia: los indicadores no son otra.
    expect(visor.elemento("#gemelo-kpis").closest("[aria-live]")).toBeNull();
    expect(document.activeElement).toBe(visor.select);
    expect(visor.enlace().get("ambito")).toBe("santa-cruz");

    visor.elemento('[data-lod1-action="center"]').click();
    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(2);
  });

  it("mover el mapa o cambiar de vista no recalcula ni redibuja las cifras", async () => {
    const calculo = vi.spyOn(stats, "summarizeLod1Ambito");
    const visor = await abrir();
    const kpi = visor.elemento("#gemelo-kpis").firstElementChild;
    calculo.mockClear();

    visor.mapa.encuadre = caja(-4.63);
    visor.emitir("moveend");
    visor.emitir("zoomend");
    visor.elemento('.view-button[data-view="3d"]').click();

    expect(calculo).not.toHaveBeenCalled();
    expect(visor.elemento("#gemelo-kpis").firstElementChild).toBe(kpi);
    expect(visor.universo()).toBe("2");
  });

  it("avisa fuera del ámbito aunque se vean otros y con la ficha cerrada", async () => {
    const visor = await abrir();
    expect(visor.elemento("#lod1-selection").hidden).toBe(true);

    visor.mapa.encuadre = caja(-4.63);
    visor.emitir("moveend");
    expect(visor.aviso().hidden).toBe(false);
    expect(visor.aviso().textContent).toContain("Centrar en el ámbito");
    expect(visor.aviso().closest("#lod1-selection")).toBeNull();
    expect(visor.select.value).toBe("noroeste");

    visor.mapa.encuadre = caja(-4.8);
    visor.emitir("moveend");
    expect(visor.aviso().hidden).toBe(true);
  });

  it("un edificio de otro ámbito abre su ficha sin cambiar el ámbito", async () => {
    const calculo = vi.spyOn(stats, "summarizeLod1Ambito");
    const visor = await abrir();
    calculo.mockClear();

    visor.pulsarEdificio("S1");

    expect(visor.elemento("#lod1-selection-fields").textContent).toContain(
      "Santa Cruz · núcleo secundario",
    );
    expect(visor.select.value).toBe("noroeste");
    expect(visor.ultimaCapa()[1]).toBe("S1");
    expect(visor.ultimaCapa()[3]?.ambitoId).toBe("noroeste");
    expect(calculo).not.toHaveBeenCalled();
  });

  it("Escape cierra la ficha con el foco en el mapa o en la ficha", async () => {
    const visor = await abrir();
    const escape = () => new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
    const ficha = visor.elemento("#lod1-selection");

    for (const origen of ["#cordoba-map", "#lod1-selection-fields"]) {
      visor.pulsarEdificio("N1");
      expect(ficha.hidden).toBe(false);
      visor.elemento(origen).dispatchEvent(escape());
      expect(ficha.hidden).toBe(true);
      expect(visor.ultimaCapa()[1]).toBeNull();
    }
  });

  it("`ambito` sin `cam` activa y centra ese ámbito", async () => {
    const visor = await abrir("ambito=santa-cruz");

    expect(visor.select.value).toBe("santa-cruz");
    expect(visor.universo()).toBe("1");
    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
    // La cámara aún no ha llegado: no se avisa hasta `moveend`.
    expect(visor.aviso().hidden).toBe(true);
  });

  it("`ambito` con `cam` activa el ámbito y respeta la cámara", async () => {
    const visor = await abrir("ambito=santa-cruz&cam=-4.8,37.89,15,0,0");

    expect(visor.select.value).toBe("santa-cruz");
    expect(visor.mapa.fitBounds).not.toHaveBeenCalled();
    expect(visor.mapa.easeTo).not.toHaveBeenCalled();
  });

  it("un `ambito` desconocido abre el primero y lo avisa", async () => {
    const visor = await abrir("ambito=no-existe");

    expect(visor.select.value).toBe("noroeste");
    expect(visor.status.textContent).toContain(
      "El ámbito del enlace no está disponible.",
    );
    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
    expect(visor.enlace().has("ambito")).toBe(false);
  });

  it("si falla el primero, abre el siguiente, lo centra y lo escribe en el enlace", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const visor = await abrir("", { fallan: ["noroeste"] });

    expect([...visor.select.options].map((option) => option.value)).toEqual([
      "santa-cruz",
      "las-quemadas",
    ]);
    expect(visor.elemento("#lod1-ambitos-notice").textContent).toContain("Noroeste");
    expect(visor.select.value).toBe("santa-cruz");
    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
    expect(visor.enlace().get("ambito")).toBe("santa-cruz");
  });

  it("con el primero caído y `cam`, no centra", async () => {
    const visor = await abrir("cam=-4.8,37.89,15,0,0", { fallan: ["noroeste"] });

    expect(visor.select.value).toBe("santa-cruz");
    expect(visor.mapa.fitBounds).not.toHaveBeenCalled();
    expect(visor.enlace().get("ambito")).toBe("santa-cruz");
  });
});
