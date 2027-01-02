/**
 * Zona dibujada (spec `gemelo-filtros`, criterios 9 a 11): el visor entero del Gemelo
 * urbano con un mapa sin WebGL que proyecta de forma lineal y dos ámbitos de prueba.
 */
import type { MapboxOverlay } from "@deck.gl/mapbox";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as catalogo from "./catalogo-data";
import { renderViewer } from "./viewer";
import * as popup from "./viewer-catalog-popup";
import { PANTALLA_ESTRECHA } from "./viewer-gemelo-dashboard";
import * as lod1 from "./viewer-lod1";
import { GEMELO } from "./viewer-test-support";

const LON = -4.8;
const LAT = 37.89;
/** Píxeles por grado del mapa de prueba: 0,001° son 100 px. */
const ESCALA = 100_000;

const mapas = vi.hoisted(() => ({ creados: [] as unknown[] }));
vi.mock("maplibre-gl", () => {
  class Control {}
  class Map {
    canvas = document.createElement("canvas");
    contenedor: HTMLElement;
    centro = { lng: 0, lat: 0 };
    constructor(opciones: { container: HTMLElement }) {
      this.contenedor = opciones.container;
      Object.defineProperty(this.contenedor, "clientWidth", { value: 800 });
      Object.defineProperty(this.contenedor, "clientHeight", { value: 600 });
      this.canvas.tabIndex = 0;
      this.contenedor.append(this.canvas);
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
    project = ([lng, lat]: [number, number]) => ({
      x: (lng + 4.8) * 100_000,
      y: (37.89 - lat) * 100_000,
    });
    unproject = vi.fn(() => this.centro);
    getContainer = () => this.contenedor;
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
  canvas: HTMLCanvasElement;
  centro: { lng: number; lat: number };
  on: ReturnType<typeof vi.fn>;
  unproject: ReturnType<typeof vi.fn>;
  doubleClickZoom: {
    enable: ReturnType<typeof vi.fn>;
    disable: ReturnType<typeof vi.fn>;
  };
};

/** Cada edificio, 0,002° al este del anterior, para que la zona los separe. */
const AMBITOS = [
  {
    id: "noroeste",
    nombre: "Noroeste (zona piloto)",
    tipo: "cabecera-distrito",
    lon: LON,
    edificios: ["N1", "N2", "N3", "N4", "N5"],
  },
  {
    id: "santa-cruz",
    nombre: "Santa Cruz",
    tipo: "nucleo-secundario",
    lon: -4.63,
    edificios: ["S1"],
  },
];

const REGISTRO = {
  ambitos: AMBITOS.map((ambito) => ({
    id: ambito.id,
    nombre: ambito.nombre,
    tipo: ambito.tipo,
    fuente: "Prueba",
    geojson: `${ambito.id}.geojson`,
    manifest: `${ambito.id}.manifest.json`,
    bbox: [ambito.lon - 0.005, LAT - 0.005, ambito.lon + 0.015, LAT + 0.005],
    edificios: ambito.edificios.length,
    excluidos: 0,
  })),
};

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
      use: id === "N2" ? "industrial" : "residential",
      height_m: 6,
      base_z: 100,
      top_z: 106,
      height_quality: "suficiente",
      footprint_m2: 50,
      volume_m3: 300,
      parts: 1,
      dwellings: 1,
      construction_year: 1990,
    },
  };
}

type Posicion = [number, number];

/** Rodea N2 y N3, no N4. */
const ZONA: Posicion[] = [
  [-4.798, 37.889],
  [-4.794, 37.889],
  [-4.794, 37.892],
  [-4.798, 37.892],
];
const ZONA_ENLACE = ZONA.flatMap(([lon, lat]) => [lon.toFixed(6), lat.toFixed(6)]).join(
  ",",
);

function montar(consulta = "", { movil = false } = {}) {
  const json = (datos: unknown) => new Response(JSON.stringify(datos), { status: 200 });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL) => {
      const url = String(entrada);
      // El enriquecimiento queda pendiente: no interviene.
      if (!url.includes("lod1/")) return new Promise<Response>(() => {});
      if (url.endsWith("lod1/ambitos.json")) return json(REGISTRO);
      const ambito = AMBITOS.find((item) => url.endsWith(`lod1/${item.id}.geojson`))!;
      return json({
        type: "FeatureCollection",
        features: ambito.edificios.map((id, i) => edificio(id, ambito.lon + i * 0.002)),
      });
    }),
  );
  let estrecha = movil;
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
  const alClic = vi.fn();
  vi.spyOn(catalogo, "cargarCatalogo").mockResolvedValue({
    schema_version: "1",
    descargado: "2027-01-01",
    temas: [],
    datasets: [],
  });
  vi.spyOn(popup, "crearPopupCatalogo").mockReturnValue({
    alClic,
    cerrar: vi.fn(),
    sincronizar: vi.fn(),
    mostrarEntidad: vi.fn(),
  } as unknown as ReturnType<typeof popup.crearPopupCatalogo>);
  const capa = vi.spyOn(lod1, "createLod1Layer");
  const capasZona = vi.spyOn(lod1, "createLod1ZonaLayers");
  const overlay = {
    setProps: vi.fn(),
    pickObject: vi.fn((): { object: object } | null => null),
  };
  vi.spyOn(lod1, "createLod1Overlay").mockReturnValue(
    overlay as unknown as MapboxOverlay,
  );
  window.history.replaceState(null, "", `/gemelo.html?view=2d&${consulta}`);
  const root = document.createElement("div");
  document.body.appendChild(root);
  renderViewer(root, GEMELO);
  const mapa = mapas.creados.at(-1) as Mapa;
  const emitir = (tipo: string, evento?: unknown): void => {
    for (const [nombre, manejador] of mapa.on.mock.calls) {
      if (nombre === tipo && typeof manejador === "function") manejador(evento);
    }
  };
  emitir("style.load");

  const el = <T extends HTMLElement = HTMLElement>(selector: string): T =>
    root.querySelector<T>(selector)!;
  const status = el("#viewer-status");
  const pulsacion = (nodo: Element, tipo = "mouse"): void => {
    const evento = new Event("pointerdown", { bubbles: true });
    Object.defineProperty(evento, "pointerType", { value: tipo });
    nodo.dispatchEvent(evento);
  };
  const tecla = (nodo: Element, key: string, repeat = false): KeyboardEvent => {
    const evento = new KeyboardEvent("keydown", {
      key,
      repeat,
      bubbles: true,
      cancelable: true,
    });
    nodo.dispatchEvent(evento);
    return evento;
  };
  const accion = (nombre: string): HTMLButtonElement =>
    el<HTMLButtonElement>(`[data-zona-action="${nombre}"]`);
  /** Una pulsación en el mapa: la capa elige al soltar y después llega el `click`. */
  const clic = (
    [lng, lat]: Posicion,
    { edificio: id, tipo }: { edificio?: string; tipo?: string } = {},
  ): void => {
    pulsacion(mapa.canvas, tipo);
    overlay.pickObject.mockReturnValue(id ? { object: {} } : null);
    if (id) capa.mock.calls.at(-1)![2](id);
    emitir("click", {
      lngLat: { lng, lat },
      point: { x: (lng + 4.8) * ESCALA, y: (37.89 - lat) * ESCALA },
    });
  };
  const boton = el<HTMLButtonElement>("#zona-toggle");
  const pulsar = (nodo: HTMLElement): void => {
    pulsacion(nodo);
    nodo.focus();
    nodo.click();
  };

  return {
    root,
    mapa,
    el,
    status,
    boton,
    capa,
    capasZona,
    alClic,
    overlay,
    clic,
    tecla,
    accion,
    pulsar,
    pulsacion,
    panel: el("#zona-panel"),
    estado: el("[data-zona-estado]"),
    cruz: el(".zona-cruz"),
    dibujar: (vertices: Posicion[] = ZONA) => {
      pulsar(boton);
      for (const vertice of vertices) clic(vertice);
    },
    terminar: () => pulsar(accion("finish")),
    borrador: () => capasZona.mock.calls.at(-1)![1],
    zonaPintada: () => capasZona.mock.calls.at(-1)![0],
    idsPintados: (): string[] => {
      const llamada = overlay.setProps.mock.calls.at(-1)![0] as {
        layers: { id: string }[];
      };
      return llamada.layers.map((item) => item.id);
    },
    cumplen: () => [...(capa.mock.calls.at(-1)![3]?.destacados ?? [])].sort().join(),
    enlace: (): URLSearchParams => {
      pulsar(el("#share-toggle"));
      const url = el<HTMLInputElement>("#share-url").value;
      el("#share-toggle").click();
      return new URL(url).searchParams;
    },
    redimensionar: (valor: boolean) => {
      estrecha = valor;
      for (const oyente of oyentes) oyente();
    },
  };
}

async function abrir(consulta = "", opciones: { movil?: boolean } = {}) {
  const visor = montar(consulta, opciones);
  await vi.waitFor(
    () => {
      expect(visor.status.textContent).toContain("LOD1 cargado");
      // El catálogo registra su `click` al cargar.
      expect(popup.crearPopupCatalogo).toHaveBeenCalled();
    },
    { timeout: 10_000 },
  );
  return visor;
}

/** Textos anunciados desde este momento. */
function escuchar(nodo: HTMLElement): () => Promise<string[]> {
  const anuncios: string[] = [];
  new MutationObserver(() => anuncios.push(nodo.textContent!)).observe(nodo, {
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

describe("Gemelo urbano: zona dibujada", { timeout: 20_000 }, () => {
  it("cada pulsación pone un vértice y nadie más actúa, ni al cerrar", async () => {
    const visor = await abrir();
    visor.clic([LON, LAT], { edificio: "N1" });
    const ficha = visor.el("#lod1-selection");
    expect(ficha.hidden).toBe(false);
    visor.alClic.mockClear();
    visor.overlay.pickObject.mockClear();

    visor.pulsar(visor.boton);
    expect(document.activeElement).toBe(visor.mapa.canvas);
    expect(visor.mapa.doubleClickZoom.disable).toHaveBeenCalled();
    expect(visor.cruz.hidden).toBe(false);
    expect(visor.boton.getAttribute("aria-expanded")).toBe("true");
    const capas = visor.capa.mock.calls.length;

    for (const [i, vertice] of ZONA.entries()) {
      const anuncios = escuchar(visor.estado);
      visor.clic(vertice, { edificio: "N3" });
      expect(await anuncios()).toEqual([`Vértice ${i + 1} añadido.`]);
    }
    expect(visor.borrador()).toEqual(ZONA);
    // Un vértice no rehace la capa de edificios.
    expect(visor.capa.mock.calls.length).toBe(capas);
    expect(visor.idsPintados()).toEqual(["lod1-noroeste", "zona-dibujada"]);

    const anuncios = escuchar(visor.status);
    // Sobre el primer vértice, a menos de 12 px: termina.
    visor.clic([ZONA[0]![0] + 0.0001, ZONA[0]![1]], { edificio: "N4" });

    expect(await anuncios()).toEqual(["2 de 5 edificios."]);
    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.panel.hidden).toBe(true);
    expect(visor.cruz.hidden).toBe(true);
    expect(document.activeElement).toBe(visor.mapa.canvas);
    // La segunda pulsación de un doble clic tampoco amplía ni selecciona.
    expect(visor.mapa.doubleClickZoom.enable).not.toHaveBeenCalled();
    visor.clic(ZONA[0]!, { edificio: "N4" });
    await vi.waitFor(() =>
      expect(visor.mapa.doubleClickZoom.enable).toHaveBeenCalled(),
    );
    expect(visor.alClic).not.toHaveBeenCalled();
    expect(visor.overlay.pickObject).not.toHaveBeenCalled();
    expect(visor.el("#lod1-selection-heading").textContent).toContain("N1");
    // El seleccionado queda fuera de la zona: conserva la ficha y lo indica.
    expect(ficha.hidden).toBe(false);
    expect(visor.el("#lod1-selection-filtro").hidden).toBe(false);

    // Sin dibujar, los tres sitios vuelven a atender.
    visor.clic([LON, LAT]);
    expect(visor.overlay.pickObject).toHaveBeenCalled();
    expect(visor.alClic).toHaveBeenCalledTimes(1);
    expect(ficha.hidden).toBe(true);
  });

  it("aplica la zona con etiqueta, nota, contorno, enlace y aviso al compartir", async () => {
    const visor = await abrir();
    expect(visor.el("#share-zona").hidden).toBe(true);
    visor.dibujar();
    visor.terminar();

    expect(document.activeElement).toBe(visor.boton);
    expect(visor.boton.textContent).toBe("Volver a dibujar la zona");
    expect(visor.boton.getAttribute("aria-label")).toBe("Volver a dibujar la zona");
    expect(visor.zonaPintada()).toEqual(ZONA);
    expect(visor.borrador()).toBeNull();
    expect(visor.idsPintados()).toEqual(["lod1-noroeste", "zona-dibujada"]);
    expect(visor.el("[data-filtros-zona]").hidden).toBe(false);
    expect(visor.el("[data-filtros-zona]").textContent).toContain(
      "cuyo punto central está dentro de la zona",
    );
    const etiqueta = visor.el(".gemelo-etiqueta");
    expect(etiqueta.getAttribute("aria-label")).toBe("Quitar el filtro Zona dibujada");
    // La zona se cruza con todos los gráficos, también con el de uso.
    expect(
      visor.el('[data-tema="use"] [data-categoria="industrial"]').dataset,
    ).toMatchObject({ edificios: "1" });
    expect(
      visor.el('[data-tema="use"] [data-categoria="residential"]').dataset.edificios,
    ).toBe("1");

    expect(visor.enlace().get("zona")).toBe(ZONA_ENLACE);
    expect(window.location.search).not.toContain("zona");
    const aviso = visor.el("#share-zona");
    expect(aviso.hidden).toBe(false);
    expect(visor.el("#share-copy").getAttribute("aria-describedby")).toBe("share-zona");

    visor.pulsar(etiqueta);
    expect(document.activeElement).toBe(visor.el("#lod1-ambito-select"));
    expect(visor.boton.textContent).toBe("Filtrar por zona");
    expect(visor.el("[data-filtros-zona]").hidden).toBe(true);
    expect(visor.idsPintados()).toEqual(["lod1-noroeste"]);
    expect(visor.enlace().has("zona")).toBe(false);
    expect(aviso.hidden).toBe(true);
    expect(visor.el("#share-copy").hasAttribute("aria-describedby")).toBe(false);
  });

  it("al volver a dibujar conserva la anterior hasta terminar", async () => {
    const visor = await abrir();
    visor.dibujar();
    visor.terminar();

    // Rodea solo N1.
    const otra: Posicion[] = [
      [-4.801, 37.889],
      [-4.798, 37.889],
      [-4.798, 37.892],
    ];
    visor.dibujar(otra);
    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.zonaPintada()).toEqual(ZONA);
    expect(visor.borrador()).toEqual(otra);

    const anuncios = escuchar(visor.status);
    visor.pulsar(visor.accion("cancel"));
    expect(await anuncios()).toEqual(["Dibujo de la zona cancelado."]);
    expect(document.activeElement).toBe(visor.boton);
    expect(visor.zonaPintada()).toEqual(ZONA);
    expect(visor.cumplen()).toBe("N2,N3");

    visor.dibujar(otra);
    visor.terminar();
    expect(visor.cumplen()).toBe("N1");
  });

  it("explica por qué no puede terminar, sin repetir ni pasar de 20", async () => {
    const visor = await abrir();
    visor.dibujar(ZONA.slice(0, 2));
    visor.terminar();
    expect(visor.estado.textContent).toBe(
      "No se puede terminar. La zona necesita al menos 3 vértices. Vértices puestos: 2.",
    );
    expect(visor.panel.hidden).toBe(false);

    visor.clic(ZONA[1]!);
    expect(visor.estado.textContent).toBe("Ese punto ya es el último vértice.");
    expect(visor.borrador()).toHaveLength(2);

    // Pajarita.
    visor.clic(ZONA[3]!);
    visor.clic(ZONA[2]!);
    visor.terminar();
    expect(visor.estado.textContent).toContain("Los lados se cruzan");
    expect(visor.borrador()).toHaveLength(4);
    expect(visor.cumplen()).toBe("");

    visor.clic([-7, 37.9]);
    expect(visor.estado.textContent).toContain("fuera de la zona de trabajo");
    for (let i = 0; i < 20; i += 1) visor.clic([-4.7 + i * 0.001, 37.95]);
    expect(visor.borrador()).toHaveLength(20);
    expect(visor.estado.textContent).toBe("La zona admite como máximo 20 vértices.");
  });

  it("redondea a 6 decimales y cierra con 22 px al tocar y 12 px con ratón", async () => {
    const visor = await abrir();
    visor.dibujar([[-4.7980000004, 37.889], ZONA[1]!, ZONA[2]!]);
    expect(visor.borrador()![0]).toEqual(ZONA[0]);

    // A 18 px del primero: con ratón es un vértice más.
    visor.clic([ZONA[0]![0], 37.88918]);
    expect(visor.borrador()).toHaveLength(4);
    visor.clic([ZONA[0]![0] + 0.00018, ZONA[0]![1]], { tipo: "touch" });
    expect(visor.borrador()).toBeNull();
    expect(visor.zonaPintada()).toHaveLength(4);
  });

  it("dibuja sin ratón: Intro en el centro, Retroceso y botones", async () => {
    const visor = await abrir();
    visor.pulsar(visor.boton);
    const enCentro = (vertice: Posicion): void => {
      visor.mapa.centro = { lng: vertice[0], lat: vertice[1] };
    };

    enCentro(ZONA[0]!);
    expect(visor.tecla(visor.mapa.canvas, "Enter").defaultPrevented).toBe(true);
    // El centro visual del contenedor, no `getCenter`.
    expect(visor.mapa.unproject).toHaveBeenLastCalledWith([400, 300]);
    expect(visor.estado.textContent).toBe("Vértice 1 añadido.");
    enCentro(ZONA[1]!);
    visor.tecla(visor.mapa.canvas, "Enter", true);
    expect(visor.borrador()).toHaveLength(1);

    // En los botones, Intro no añade vértices.
    const deshacer = visor.accion("undo");
    expect(visor.tecla(visor.accion("finish"), "Enter").defaultPrevented).toBe(false);
    expect(visor.borrador()).toHaveLength(1);

    expect(visor.tecla(visor.mapa.canvas, "Backspace").defaultPrevented).toBe(true);
    expect(visor.estado.textContent).toBe("Vértice 1 eliminado. Quedan 0.");
    expect(visor.borrador()).toEqual([]);
    expect(deshacer.getAttribute("aria-disabled")).toBe("true");

    visor.pulsar(visor.accion("add"));
    expect(deshacer.getAttribute("aria-disabled")).toBe("false");
    visor.pulsar(deshacer);
    expect(document.activeElement).toBe(deshacer);
    expect(deshacer.getAttribute("aria-disabled")).toBe("true");

    for (const vertice of ZONA) {
      enCentro(vertice);
      visor.pulsar(visor.accion("add"));
    }
    // El centro sobre el primer vértice también termina.
    enCentro(ZONA[0]!);
    visor.mapa.canvas.focus();
    visor.tecla(visor.mapa.canvas, "Enter");
    expect(visor.cumplen()).toBe("N2,N3");
    expect(document.activeElement).toBe(visor.mapa.canvas);
  });

  it("Escape cancela el dibujo antes que la ficha o un panel, y nada más", async () => {
    const visor = await abrir();
    visor.clic([LON, LAT], { edificio: "N1" });
    visor.dibujar(ZONA.slice(0, 2));
    visor.pulsar(visor.el("#share-toggle"));
    // Abrir otras herramientas no cancela el dibujo.
    expect(visor.borrador()).toHaveLength(2);

    const anuncios = escuchar(visor.status);
    visor.tecla(visor.el("#share-copy"), "Escape");

    expect(await anuncios()).toEqual(["Dibujo de la zona cancelado."]);
    expect(visor.panel.hidden).toBe(true);
    expect(visor.el("#share-panel").hidden).toBe(false);
    expect(visor.el("#lod1-selection").hidden).toBe(false);

    // Después rige el orden de siempre.
    visor.tecla(visor.el("#share-copy"), "Escape");
    expect(visor.el("#share-panel").hidden).toBe(true);
    expect(visor.el("#lod1-selection").hidden).toBe(false);
    visor.tecla(visor.mapa.canvas, "Escape");
    expect(visor.el("#lod1-selection").hidden).toBe(true);
  });

  it("no dibuja a la vez que Mediciones, en ninguno de los dos sentidos", async () => {
    const visor = await abrir();
    const distancia = visor.el('[data-measure-mode="distance"]');
    visor.pulsar(visor.el('[aria-controls="menu-mediciones"]'));
    // Abrir el menú sin elegir herramienta no cancela nada.
    visor.dibujar(ZONA.slice(0, 2));
    visor.pulsar(visor.el('[aria-controls="menu-mediciones"]'));
    expect(visor.borrador()).toHaveLength(2);

    visor.pulsar(distancia);
    expect(visor.borrador()).toBeNull();
    expect(visor.panel.hidden).toBe(true);
    expect(visor.status.textContent).toBe("Dibujo de la zona cancelado.");
    // La cancelación restaura antes de que Mediciones ponga los suyos.
    expect(visor.mapa.canvas.style.cursor).toBe("crosshair");
    const { enable, disable } = visor.mapa.doubleClickZoom;
    expect(disable.mock.invocationCallOrder.at(-1)!).toBeGreaterThan(
      enable.mock.invocationCallOrder.at(-1)!,
    );

    visor.pulsar(visor.boton);
    expect(distancia.getAttribute("aria-pressed")).toBe("false");
    expect(visor.borrador()).toEqual([]);
    expect(disable.mock.invocationCallOrder.at(-1)!).toBeGreaterThan(
      enable.mock.invocationCallOrder.at(-1)!,
    );
  });

  it("temática y composición no cancelan; la vista solo el trazado", async () => {
    const visor = await abrir();
    visor.dibujar();
    visor.terminar();
    visor.dibujar(ZONA.slice(0, 2));

    visor.pulsar(visor.el('[data-lod1-theme="construction"]'));
    visor.redimensionar(true);
    visor.redimensionar(false);
    visor.pulsar(visor.el('.view-button[data-view="2d"]'));
    expect(visor.borrador()).toHaveLength(2);

    visor.pulsar(visor.el('.view-button[data-view="3d"]'));
    expect(visor.panel.hidden).toBe(true);
    expect(visor.borrador()).toBeNull();
    expect(visor.zonaPintada()).toEqual(ZONA);
    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.status.textContent).toBe(
      "Dibujo de la zona cancelado. Vista 3D con edificios LOD1.",
    );
  });

  it("cambiar de ámbito quita la zona y cancela el trazado", async () => {
    const visor = await abrir();
    visor.dibujar();
    visor.terminar();
    visor.dibujar(ZONA.slice(0, 2));

    const select = visor.el<HTMLSelectElement>("#lod1-ambito-select");
    select.focus();
    select.value = "santa-cruz";
    select.dispatchEvent(new Event("change", { bubbles: true }));

    expect(visor.panel.hidden).toBe(true);
    expect(visor.zonaPintada()).toBeNull();
    expect(visor.borrador()).toBeNull();
    expect(visor.boton.textContent).toBe("Filtrar por zona");
    expect(document.activeElement).toBe(select);
    expect(visor.status.textContent).toBe("Vista centrada en Santa Cruz.");
  });

  it("en 3D ofrece cambiar a 2D, y el aviso se cierra como los demás", async () => {
    const visor = await abrir();
    visor.pulsar(visor.el('.view-button[data-view="3d"]'));
    const aviso = visor.el("[data-zona-aviso]");

    visor.pulsar(visor.boton);
    expect(visor.panel.hidden).toBe(false);
    expect(aviso.textContent).toContain("La zona se dibuja en vista 2D.");
    expect(visor.el("[data-zona-dibujo]").hidden).toBe(true);
    expect(visor.borrador()).toBeNull();
    visor.tecla(visor.boton, "Escape");
    expect(visor.panel.hidden).toBe(true);
    expect(document.activeElement).toBe(visor.boton);

    visor.pulsar(visor.boton);
    visor.pulsar(visor.el("#share-toggle"));
    expect(visor.panel.hidden).toBe(true);

    visor.pulsar(visor.boton);
    visor.pulsar(visor.el("[data-zona-2d]"));
    expect(visor.el('.view-button[data-view="2d"]').getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(visor.panel.hidden).toBe(true);
    expect(visor.cruz.hidden).toBe(true);
    expect(document.activeElement).toBe(visor.boton);
  });

  it("en la estrecha pliega el panel y deja el foco en el mapa", async () => {
    const visor = await abrir("", { movil: true });
    const shell = visor.el(".gemelo-shell");
    visor.pulsar(visor.el("[data-panel-ampliar]"));
    expect(shell.dataset.panel).toBe("ampliado");
    const herramientas = visor.el(".gemelo-herramientas-toggle");

    visor.pulsar(herramientas);
    visor.pulsar(visor.boton);

    expect(shell.dataset.panel).toBe("plegado");
    expect(herramientas.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(visor.mapa.canvas);

    visor.pulsar(visor.accion("cancel"));
    expect(document.activeElement).toBe(herramientas);
  });

  it("abrir el enlace reproduce las cifras de la zona dibujada", async () => {
    const visor = await abrir(`zona=${ZONA_ENLACE}`);

    expect(visor.cumplen()).toBe("N2,N3");
    expect(visor.status.textContent).toContain("2 de 5 edificios.");
    expect(visor.boton.textContent).toBe("Volver a dibujar la zona");
    expect(visor.zonaPintada()).toEqual(ZONA);
    expect(visor.enlace().get("zona")).toBe(ZONA_ENLACE);
  });

  it("ignora y avisa una zona no válida del enlace", async () => {
    const visor = await abrir("zona=-4.8,37.89,-4.79,37.89&uso=industrial");

    expect(visor.el("#viewer-notice").textContent).toContain(
      "El filtro de zona del enlace no es válido y se ha ignorado.",
    );
    expect(visor.cumplen()).toBe("N2");
    expect(visor.enlace().has("zona")).toBe(false);
    expect(visor.el("#share-zona").hidden).toBe(true);
  });

  it("antes de cargar, compartir avisa de la zona del enlace", async () => {
    const visor = montar(`zona=${ZONA_ENLACE}`);
    expect(visor.boton.disabled).toBe(true);

    expect(visor.enlace().get("zona")).toBe(ZONA_ENLACE);
    expect(visor.el("#share-zona").hidden).toBe(false);

    await vi.waitFor(() => expect(visor.boton.disabled).toBe(false));
  });
});
