import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";
import { buscarRecurso, type Catalogo } from "./catalogo-data";
import { capasDeTema } from "./catalogo-presentacion";
import { configEfectiva, crearEstadoVisor } from "./viewer-capabilities";
import { limitesUnion } from "./viewer-catalog-layers";
import { createMeasurementTools } from "./viewer-measurements-2d";
import { EXPLORADOR, GEMELO, VISTA_AEREA } from "./viewer-test-support";
import {
  calcularCamaraVista,
  colapsarControlAtribucion,
  construirAtribucionCustom,
  renderViewer,
  renderViewerLayout,
  setupToolMenus,
  setupToolbarLayout,
} from "./viewer";

// Solo para las pruebas que montan el visor completo: un mapa sin WebGL.
const mapas = vi.hoisted(() => ({ creados: [] as unknown[] }));
vi.mock("maplibre-gl", () => {
  class Control {}
  class Map {
    constructor(public opciones: Record<string, unknown>) {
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
    fitBounds = vi.fn();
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

function createFakeMap(): MapLibreMap {
  return {
    on: vi.fn(),
    getSource: vi.fn(() => undefined),
    getCanvas: () => ({ style: {} }),
    doubleClickZoom: { enable: vi.fn(), disable: vi.fn() },
  } as unknown as MapLibreMap;
}

describe("botonera: iconos y modo compacto", () => {
  it("todos los controles de la botonera tienen icono y nombre accesible", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);

    const controles = root.querySelectorAll<HTMLElement>(
      ".viewer-toolbar button, .viewer-toolbar a",
    );
    expect(controles.length).toBeGreaterThan(0);
    for (const control of controles) {
      expect(control.querySelector("svg"), control.outerHTML).not.toBeNull();
      expect(control.getAttribute("aria-label"), control.outerHTML).toBeTruthy();
    }
  });

  it("monta el dock sin modo compacto cuando no hay desborde", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    const { update } = setupToolbarLayout(root);

    update();

    expect(
      root.querySelector(".viewer-tool-dock")?.classList.contains("is-compact"),
    ).toBe(false);
  });

  it("activa el modo compacto cuando la botonera desborda en una fila", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    const toolbar = root.querySelector<HTMLElement>(".viewer-toolbar") as HTMLElement;
    Object.defineProperty(toolbar, "scrollWidth", { configurable: true, value: 900 });
    Object.defineProperty(toolbar, "clientWidth", { configurable: true, value: 300 });

    setupToolbarLayout(root);

    expect(
      root.querySelector(".viewer-tool-dock")?.classList.contains("is-compact"),
    ).toBe(true);
  });
});

describe("renderViewerLayout", () => {
  it("renders the exploration shell without the application strip", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);

    expect(root.querySelector(".viewer-app-nav")).toBeNull();
    expect(root.querySelector(".viewer-app-tabs")).toBeNull();
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html?app=explorador",
    );
    const searchToggle = root.querySelector<HTMLButtonElement>("#viewer-search-toggle");
    const searchPanel = root.querySelector<HTMLElement>("#viewer-search-panel");
    const basemapToggle = root.querySelector<HTMLButtonElement>("#basemap-toggle");
    const basemapPanel = root.querySelector<HTMLElement>("#basemap-panel");

    expect(searchToggle?.closest(".viewer-toolbar")).not.toBeNull();
    expect(searchToggle?.getAttribute("aria-controls")).toBe("viewer-search-panel");
    expect(searchPanel?.hasAttribute("hidden")).toBe(true);
    expect(searchPanel?.closest(".viewer-tool-dock")).not.toBeNull();
    expect(basemapToggle?.closest(".viewer-toolbar")).not.toBeNull();
    expect(basemapToggle?.getAttribute("aria-controls")).toBe("basemap-panel");
    expect(basemapPanel?.hasAttribute("hidden")).toBe(true);
    expect(basemapPanel?.closest(".viewer-tool-stack")).not.toBeNull();
    expect(
      Array.from(root.querySelectorAll("[data-basemap]")).map((button) =>
        button.getAttribute("data-basemap"),
      ),
    ).toEqual(["pnoa", "osm", "ign-base"]);
    expect(root.querySelector(".viewer-brand")?.getAttribute("href")).toBe("./");
    // El Explorador es solo 2D: sin selector de vista, capas ni consulta PNOA.
    expect(root.querySelector(".view-switch")).toBeNull();
    expect(root.querySelectorAll(".view-button")).toHaveLength(0);
    expect(root.querySelectorAll(".tool-group-toggle")).toHaveLength(1);
    expect(root.querySelector("#menu-mediciones")).not.toBeNull();
    expect(root.querySelector("#menu-capas")).toBeNull();
    expect(root.querySelector("#measurement-tools-2d")).not.toBeNull();
    expect(root.querySelector("#measurement-context")).not.toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-context")).toBeNull();
    expect(root.querySelector("#lod1-panel-toggle")).toBeNull();
    expect(root.querySelector("#lod1-stats-toggle")).toBeNull();
    expect(root.querySelector("#lod1-selection")).toBeNull();
    expect(root.querySelector("#lod1-stats-panel")).toBeNull();
  });

  it("apila buscador, menús y paneles contextuales bajo la barra", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);

    const dock = root.querySelector(".viewer-tool-dock");
    const stack = dock?.querySelector(".viewer-tool-stack");
    expect(dock?.querySelector(".viewer-toolbar")).not.toBeNull();
    expect(stack?.querySelector(".viewer-toolbar")).toBeNull();
    expect(stack?.querySelector("#viewer-search-panel")).not.toBeNull();
    expect(stack?.querySelector("#basemap-panel")).not.toBeNull();
    expect(stack?.querySelector(".viewer-menu-panels")).not.toBeNull();
    expect(stack?.querySelector("#viewer-search-selected")).not.toBeNull();
    expect(stack?.querySelector("#measurement-context")).not.toBeNull();
    expect(stack?.querySelector("#pnoa-coordinate-context")).toBeNull();
  });

  it("muestra el selector de mapa base en cualquier vista y estado de capas", () => {
    for (const estado of [
      crearEstadoVisor({ vista: "2d" }),
      crearEstadoVisor({ vista: "3d" }),
      crearEstadoVisor({
        vista: "3d",
        capaActiva: { "lod1-noroeste": true },
      }),
    ]) {
      const root = document.createElement("div");
      renderViewerLayout(root, estado, EXPLORADOR);

      expect(
        root.querySelector("#basemap-toggle")?.closest(".viewer-toolbar"),
      ).not.toBeNull();
      expect(
        root.querySelector("#basemap-panel")?.closest(".viewer-tool-stack"),
      ).not.toBeNull();
      expect(root.querySelectorAll("[data-basemap]")).toHaveLength(3);
    }
  });

  it("renderiza un toolbar único, menús y el enlace Ficha", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);

    const map = root.querySelector("#cordoba-map");
    const toolbar = root.querySelector('.viewer-toolbar[role="group"]');
    const status = root.querySelector("#viewer-status");
    const menuToggles = root.querySelectorAll(".tool-group-toggle");
    const panel = root.querySelector("#menu-mediciones");
    const measurementTools = root.querySelector('#measurement-tools-2d[role="group"]');
    const measurementContext = root.querySelector("#measurement-context");

    expect(map?.getAttribute("aria-label")).toBe("Mapa navegable de Córdoba");
    expect(root.querySelector(".viewer-tools")).not.toBeNull();
    expect(root.querySelector(".viewer-app-bar")).toBeNull();
    expect(root.querySelector(".viewer-apps")).toBeNull();
    expect(root.querySelector(".viewer-home-link")).toBeNull();
    expect(toolbar?.getAttribute("aria-label")).toBe("Herramientas del visor");
    expect(toolbar?.contains(root.querySelector(".viewer-app-sheet-link"))).toBe(true);
    expect(toolbar?.contains(root.querySelector("#basemap-toggle"))).toBe(true);
    expect(menuToggles).toHaveLength(1);
    expect(menuToggles[0]?.textContent).toContain("Mediciones");
    expect(menuToggles[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(menuToggles[0]?.getAttribute("aria-controls")).toBe("menu-mediciones");
    expect(panel?.getAttribute("role")).toBe("group");
    expect(panel?.getAttribute("aria-label")).toBe("Herramientas de Mediciones");
    expect(panel?.hasAttribute("hidden")).toBe(true);
    expect(panel?.contains(measurementTools)).toBe(true);
    expect(toolbar?.contains(measurementTools)).toBe(false);
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(root.querySelectorAll("[data-measure-mode]")).toHaveLength(4);
    expect(measurementTools?.hasAttribute("hidden")).toBe(false);
    expect(measurementTools?.querySelectorAll(".tool-button")).toHaveLength(4);
    expect(measurementContext?.hasAttribute("hidden")).toBe(true);
    expect(root.querySelectorAll("[data-measure-action]")).toHaveLength(5);
    expect(root.querySelector("#pnoa-coordinate-toggle")).toBeNull();
  });

  it("compone la Vista aérea 3D con Consulta, sin Mediciones, mapas base ni catálogo", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }), VISTA_AEREA);

    const toggles = root.querySelectorAll(".tool-group-toggle");
    expect(toggles).toHaveLength(1);
    expect(toggles[0]?.textContent).toContain("Consulta");
    expect(toggles[0]?.getAttribute("aria-controls")).toBe("menu-consulta");
    expect(root.querySelector("#menu-consulta")?.hasAttribute("hidden")).toBe(true);
    expect(root.querySelector("#menu-mediciones")).toBeNull();
    expect(root.querySelector("#measurement-tools-2d")).toBeNull();
    expect(root.querySelector("#measurement-context")).toBeNull();
    expect(root.querySelector("#basemap-toggle")).toBeNull();
    expect(root.querySelector("#catalog-toggle")).toBeNull();
    expect(root.querySelector(".view-switch")).toBeNull();
    expect(root.querySelector("#viewer-search-toggle")).not.toBeNull();
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html?app=vista-aerea-3d",
    );
    const pnoaTools = root.querySelector('#pnoa-coordinate-tools-3d[role="group"]');
    expect(pnoaTools?.hasAttribute("hidden")).toBe(false);
    expect(
      root.querySelector("#pnoa-coordinate-toggle")?.getAttribute("aria-controls"),
    ).toBe("pnoa-coordinate-context");
    expect(root.querySelectorAll("[data-pnoa-action]")).toHaveLength(2);
    expect(root.querySelector("#pnoa-coordinate-unavailable")).not.toBeNull();
    expect(root.querySelector("#menu-capas")).toBeNull();
    const error = root.querySelector<HTMLElement>("#viewer-service-error");
    expect(error?.hidden).toBe(true);
    expect(error?.getAttribute("role")).toBe("alert");
    expect(error?.querySelector("a")?.getAttribute("href")).toBe(
      "./ficha.html?app=vista-aerea-3d",
    );
  });

  it("muestra la consulta PNOA al abrir la Vista aérea 3D", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }), VISTA_AEREA);

    expect(
      root.querySelector("#pnoa-coordinate-tools-3d")?.hasAttribute("hidden"),
    ).toBe(false);
  });

  it("activates a 2D tool directly and shows its contextual actions", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    createMeasurementTools(createFakeMap(), root);

    const coordinateButton = root.querySelector<HTMLButtonElement>(
      '[data-measure-mode="coordinate"]',
    );
    const context = root.querySelector<HTMLElement>("#measurement-context");
    const result = root.querySelector<HTMLElement>("#measurement-result");
    const cancelButton = root.querySelector<HTMLButtonElement>(
      '[data-measure-action="cancel"]',
    );

    coordinateButton?.click();

    expect(coordinateButton?.getAttribute("aria-pressed")).toBe("true");
    expect(context?.hidden).toBe(false);
    expect(result?.textContent).toContain("coordenadas WGS84");

    cancelButton?.click();

    expect(coordinateButton?.getAttribute("aria-pressed")).toBe("false");
    expect(context?.hidden).toBe(true);

    const distanceButton = root.querySelector<HTMLButtonElement>(
      '[data-measure-mode="distance"]',
    );
    distanceButton?.click();
    expect(distanceButton?.getAttribute("aria-pressed")).toBe("true");

    distanceButton?.click();
    expect(distanceButton?.getAttribute("aria-pressed")).toBe("false");
    expect(context?.hidden).toBe(true);
  });
});

describe("sincronizarControlesCapas y atribución", () => {
  it("añade la atribución de las capas del catálogo visibles", () => {
    const capaActiva = crearEstadoVisor().capaActiva;
    expect(construirAtribucionCustom({ vista: "2d", capaActiva })).toBeUndefined();
    expect(
      construirAtribucionCustom({
        vista: "2d",
        capaActiva,
        catalogo: ["Ayuntamiento de Córdoba (CC-BY-3.0)"],
      }),
    ).toBe("Catálogo: Ayuntamiento de Córdoba (CC-BY-3.0)");
  });

  it("incluye las herramientas Catálogo y Capas cargadas en la barra", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor(), EXPLORADOR);
    expect(root.querySelector("#catalog-toggle")).not.toBeNull();
    expect(root.querySelector("#catalog-layers-toggle")).not.toBeNull();
    expect(root.querySelector("#catalog-panel")?.hasAttribute("hidden")).toBe(true);
  });

  it("construye la atribución dinámica según vista y capas activas", () => {
    expect(
      construirAtribucionCustom({
        vista: "2d",
        capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
      }),
    ).toBeUndefined();
    const soloLod1 = construirAtribucionCustom({
      vista: "3d",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
    });
    expect(soloLod1).not.toContain("Teselas 3D PNOA");
    expect(soloLod1).toContain(
      "LOD1: Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es",
    );
    expect(soloLod1).toContain("Catastro");
    expect(soloLod1).toContain("MDT02");
    const soloPnoa = construirAtribucionCustom({
      vista: "3d",
      capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
    });
    expect(soloPnoa).toContain("Teselas 3D PNOA · IDEE");
    expect(soloPnoa).not.toContain(
      "LOD1: Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es",
    );
    const estadoInvalido = construirAtribucionCustom({
      vista: "3d",
      capaActiva: { "pnoa-3d": true, "lod1-noroeste": true },
    });
    expect(estadoInvalido).not.toContain("Teselas 3D PNOA");
    expect(estadoInvalido).toContain(
      "LOD1: Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es",
    );
  });

  it("añade las atribuciones de CDAU y DERA solo con LOD1 activo y enriquecido, sin duplicarlas", () => {
    const fuentes = [
      "Fuente: Callejero Digital de Andalucía Unificado (CDAU) (CC-BY-4.0)",
      "Fuente: Instituto de Estadística y Cartografía de Andalucía (CC-BY-4.0)",
    ];
    const activa = { "pnoa-3d": false, "lod1-noroeste": true };
    const con = construirAtribucionCustom({
      vista: "3d",
      capaActiva: activa,
      lod1Fuentes: fuentes,
    });
    expect(con).toContain(fuentes[0]);
    expect(con).toContain(fuentes[1]);
    expect(
      construirAtribucionCustom({ vista: "3d", capaActiva: activa, lod1Fuentes: [] }),
    ).not.toContain("CDAU");
    expect(
      construirAtribucionCustom({
        vista: "3d",
        capaActiva: { ...activa, "lod1-noroeste": false },
        lod1Fuentes: fuentes,
      }),
    ).toBeUndefined();
    const dedup = construirAtribucionCustom({
      vista: "3d",
      capaActiva: activa,
      lod1Fuentes: fuentes,
      catalogo: [fuentes[0] as string, "Otra fuente (CC0)"],
    }) as string;
    expect(dedup.split(fuentes[0] as string)).toHaveLength(2);
    expect(dedup).toContain("Catálogo: Otra fuente (CC0)");
  });

  it("colapsa el control de atribución sin desactivar su desplegable", () => {
    const container = document.createElement("div");
    container.innerHTML = `
      <details class="maplibregl-ctrl maplibregl-ctrl-attrib maplibregl-compact maplibregl-compact-show" open>
        <summary class="maplibregl-ctrl-attrib-button"></summary>
        <div class="maplibregl-ctrl-attrib-inner">PNOA</div>
      </details>
    `;

    colapsarControlAtribucion(container);

    const details = container.querySelector<HTMLDetailsElement>(
      ".maplibregl-ctrl-attrib",
    );
    expect(details?.classList.contains("maplibregl-compact")).toBe(true);
    expect(details?.classList.contains("maplibregl-compact-show")).toBe(false);
    expect(details?.hasAttribute("open")).toBe(false);
  });

  it("calcula la cámara de vista con la configuración o con el encuadre activo", () => {
    expect(calcularCamaraVista("3d", configEfectiva(null, "3d"), null)).toEqual({
      center: [-4.7794, 37.8882],
      zoom: 15.5,
      pitch: 55,
      bearing: -18,
      zoomMin: 0,
      zoomMax: 24,
    });

    const encuadre = {
      centro: [-4.81, 37.9] as [number, number],
      zoom: 16.25,
      bearing: 32,
    };
    expect(calcularCamaraVista("3d", configEfectiva(null, "3d"), encuadre)).toEqual({
      center: [-4.81, 37.9],
      zoom: 16.25,
      pitch: 55,
      bearing: 32,
      zoomMin: 0,
      zoomMax: 24,
    });
    expect(calcularCamaraVista("2d", configEfectiva(null, "2d"), encuadre)).toEqual({
      center: [-4.81, 37.9],
      zoom: 16.25,
      pitch: 0,
      bearing: 32,
      zoomMin: 0,
      zoomMax: 24,
    });
    expect(
      calcularCamaraVista(
        "3d",
        { ...configEfectiva(null, "3d"), zoomMin: 10, zoomMax: 15 },
        { centro: [-4.81, 37.9], zoom: 17, bearing: 0 },
      ),
    ).toMatchObject({ zoom: 15, zoomMin: 10, zoomMax: 15 });
  });
});

describe("setupToolMenus", () => {
  it("opens and closes the group, closes on Escape and returns focus", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    setupToolMenus(root);

    const toggle = root.querySelector<HTMLButtonElement>(
      '.tool-group-toggle[aria-controls="menu-mediciones"]',
    );
    const panel = root.querySelector<HTMLElement>("#menu-mediciones");

    toggle?.click();
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(panel?.hidden).toBe(false);

    toggle?.click();
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel?.hidden).toBe(true);

    toggle?.click();
    toggle?.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel?.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);

    root.remove();
  });

  it("closes on an outside click and after choosing a tool", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    setupToolMenus(root);

    const toggle = root.querySelector<HTMLButtonElement>(
      '.tool-group-toggle[aria-controls="menu-mediciones"]',
    );
    const panel = root.querySelector<HTMLElement>("#menu-mediciones");
    const outside = document.createElement("p");
    root.appendChild(outside);

    toggle?.click();
    outside.click();
    expect(panel?.hidden).toBe(true);

    toggle?.click();
    root.querySelector<HTMLButtonElement>('[data-measure-mode="distance"]')?.click();
    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    root.remove();
  });

  it("al elegir una herramienta con el teclado, el foco pasa al botón del menú", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    setupToolMenus(root);
    const toggle = root.querySelector<HTMLButtonElement>(
      '.tool-group-toggle[aria-controls="menu-mediciones"]',
    );
    const distancia = root.querySelector<HTMLButtonElement>(
      '[data-measure-mode="distance"]',
    );

    toggle?.click();
    distancia?.focus();
    distancia?.click();
    expect(document.activeElement).toBe(toggle);

    root.remove();
  });
});

describe("foco de las mediciones", () => {
  function abrirMediciones() {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    setupToolMenus(root);
    const mapa = createFakeMap();
    createMeasurementTools(mapa, root);
    const toggle = root.querySelector<HTMLButtonElement>(
      '.tool-group-toggle[aria-controls="menu-mediciones"]',
    )!;
    const elegir = (modo: string): void => {
      toggle.click();
      const boton = root.querySelector<HTMLButtonElement>(
        `[data-measure-mode="${modo}"]`,
      )!;
      boton.focus();
      boton.click();
    };
    return { root, mapa, toggle, elegir };
  }
  const pulsar = (key: string): KeyboardEvent => {
    const evento = new KeyboardEvent("keydown", { key, cancelable: true });
    document.dispatchEvent(evento);
    return evento;
  };

  afterEach(() => {
    pulsar("Escape");
    document.body.replaceChildren();
  });

  it("Escape y Cancelar devuelven el foco al menú si estaba en el panel", () => {
    const { root, toggle, elegir } = abrirMediciones();
    const cancelar = root.querySelector<HTMLButtonElement>(
      '[data-measure-action="cancel"]',
    )!;

    elegir("distance");
    cancelar.focus();
    pulsar("Escape");
    expect(root.querySelector<HTMLElement>("#measurement-context")?.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);

    elegir("distance");
    cancelar.focus();
    cancelar.click();
    expect(document.activeElement).toBe(toggle);
  });

  it("Escape no mueve el foco si está en otro control visible", () => {
    const { root, elegir } = abrirMediciones();
    const otro = document.createElement("button");
    root.append(otro);
    elegir("line");
    otro.focus();
    pulsar("Escape");
    expect(document.activeElement).toBe(otro);
  });

  it("Intro termina la medida sin reabrir el menú que conserva el foco", () => {
    const { root, mapa, elegir } = abrirMediciones();
    elegir("line");
    const alPulsar = vi
      .mocked(mapa.on)
      .mock.calls.find(([evento]) => (evento as string) === "click")![1] as unknown as (
      evento: unknown,
    ) => void;
    alPulsar({ lngLat: { lng: -4.78, lat: 37.88 } });
    alPulsar({ lngLat: { lng: -4.781, lat: 37.881 } });
    expect(pulsar("Enter").defaultPrevented).toBe(true);
    expect(root.querySelector("#measurement-result")?.textContent).toContain(
      "Longitud:",
    );
  });

  /** Línea de dos vértices, lista para terminar, y pulsación desde el control enfocado. */
  function lineaEnCurso() {
    const contexto = abrirMediciones();
    contexto.elegir("line");
    const alPulsar = vi
      .mocked(contexto.mapa.on)
      .mock.calls.find(([evento]) => (evento as string) === "click")![1] as unknown as (
      evento: unknown,
    ) => void;
    alPulsar({ lngLat: { lng: -4.78, lat: 37.88 } });
    alPulsar({ lngLat: { lng: -4.781, lat: 37.881 } });
    const pulsarEn = (control: HTMLElement, key: string): KeyboardEvent => {
      control.focus();
      const evento = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      control.dispatchEvent(evento);
      return evento;
    };
    const resultado = (): string =>
      contexto.root.querySelector("#measurement-result")?.textContent ?? "";
    return { ...contexto, pulsarEn, resultado };
  }

  it.each([
    '[data-measure-action="cancel"]',
    '[data-measure-action="clear"]',
    '[data-measure-action="undo"]',
    '[data-measure-action="finish"]',
    "#viewer-search-toggle",
    "#catalog-toggle",
  ])("Intro sobre %s acciona ese control y no termina la medida", (selector) => {
    const { root, pulsarEn, resultado } = lineaEnCurso();
    const evento = pulsarEn(root.querySelector<HTMLElement>(selector)!, "Enter");
    expect(evento.defaultPrevented).toBe(false);
    expect(resultado()).toBe("2 vértices añadidos.");
  });

  it("Intro y Retroceso siguen siendo atajos en el botón del menú", () => {
    const { toggle, pulsarEn, resultado } = lineaEnCurso();
    expect(pulsarEn(toggle, "Backspace").defaultPrevented).toBe(true);
    expect(resultado()).toContain("1 vértices restantes");

    const otra = lineaEnCurso();
    expect(otra.pulsarEn(otra.toggle, "Enter").defaultPrevented).toBe(true);
    expect(otra.resultado()).toContain("Longitud:");
  });

  it("Retroceso en el buscador borra texto y no elimina vértices", () => {
    const { root, pulsarEn, resultado } = lineaEnCurso();
    const campo = root.querySelector<HTMLElement>("#viewer-search-input")!;
    expect(pulsarEn(campo, "Backspace").defaultPrevented).toBe(false);
    expect(resultado()).toBe("2 vértices añadidos.");
  });

  it("Terminar devuelve el foco al botón del menú", () => {
    const { root, toggle } = lineaEnCurso();
    const terminar = root.querySelector<HTMLButtonElement>(
      '[data-measure-action="finish"]',
    )!;
    terminar.focus();
    terminar.click();
    expect(document.activeElement).toBe(toggle);
  });
});

type MapaFalso = {
  opciones: Record<string, unknown>;
  jumpTo: ReturnType<typeof vi.fn>;
  easeTo: ReturnType<typeof vi.fn>;
  isStyleLoaded: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
};

/** Monta el visor completo sin red sobre la URL indicada. */
function abrirVisor(app: typeof GEMELO, url: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise(() => {})),
  );
  window.history.replaceState(null, "", url);
  const root = document.createElement("div");
  document.body.appendChild(root);
  renderViewer(root, app);
  const mapa = mapas.creados.at(-1) as MapaFalso;
  const estiloCargado = (): void => {
    const [, preparar] = mapa.on.mock.calls.find(
      ([evento]) => evento === "style.load",
    )!;
    (preparar as () => void)();
  };
  return { root, mapa, estiloCargado };
}

describe("enlace de la vista en el visor", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("el cambio 2D/3D conserva las capas del catálogo y el resto de parámetros", () => {
    const { root } = abrirVisor(GEMELO, "/gemelo.html?catalogo=a%2Fb&base=osm");

    root.querySelector<HTMLButtonElement>('.view-button[data-view="2d"]')?.click();

    const params = new URLSearchParams(window.location.search);
    expect(params.get("view")).toBe("2d");
    expect(params.get("catalogo")).toBe("a/b");
    expect(params.get("base")).toBe("osm");
  });

  it("abre con la cámara y el mapa base del enlace sin que la vista 3D los pise", () => {
    const { mapa, estiloCargado } = abrirVisor(
      GEMELO,
      "/gemelo.html?cam=-4.8,37.89,17,30,40&base=osm",
    );
    estiloCargado();

    expect(mapa.opciones).toMatchObject({
      center: [-4.8, 37.89],
      zoom: 17,
      bearing: 30,
      pitch: 40,
    });
    expect(JSON.stringify(mapa.opciones.style)).toContain("openstreetmap");
    expect(mapa.jumpTo).not.toHaveBeenCalled();
    expect(mapa.easeTo).not.toHaveBeenCalled();
  });

  it("genera el enlace desde el estado real al pulsar Compartir", () => {
    const { root } = abrirVisor(
      GEMELO,
      "/gemelo.html?base=osm&tema=construction&ambito=santa-cruz&catalogo=a%2Fb&ocultas=a%2Fb",
    );

    root.querySelector<HTMLButtonElement>("#share-toggle")?.click();

    expect(root.querySelector<HTMLInputElement>("#share-url")?.value).toContain(
      "/gemelo.html?cam=-4.780000,37.880000,15.00,0.0,0.0&base=osm&catalogo=a/b&ocultas=a/b&tema=construction&ambito=santa-cruz",
    );
  });

  it("avisa de un enlace dañado y abre con los valores por defecto", () => {
    const { root, mapa } = abrirVisor(EXPLORADOR, "/visor.html?cam=abc&base=x");

    expect(root.querySelector("#viewer-notice")?.textContent).toContain(
      "La posición del enlace no es válida",
    );
    expect(root.querySelector("#viewer-notice")?.textContent).toContain("mapa base");
    expect(mapa.opciones.zoom).toEqual(configEfectiva(null, "2d").zoom);
  });
});

describe("avisos visibles", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("«Cambiar a vista 2D» lleva el foco al menú Mediciones", () => {
    const { root } = abrirVisor(GEMELO, "/gemelo.html?view=3d");
    const cambiar = root.querySelector<HTMLButtonElement>("[data-measure-switch-2d]")!;
    cambiar.focus();
    cambiar.click();
    expect(document.activeElement?.getAttribute("aria-controls")).toBe(
      "menu-mediciones",
    );
  });

  it("avisa si la malla PNOA no responde en 20 s y retira el aviso si después carga", async () => {
    const pnoa = await import("./viewer-3d");
    await import("./viewer-search-3d");
    const crear = vi.spyOn(pnoa, "createPnoa3DLayer");
    const plazos: Array<{ accion: () => void; ms: number | undefined }> = [];
    const original = window.setTimeout;
    vi.stubGlobal("setTimeout", (accion: () => void, ms?: number) => {
      if (ms !== 20_000) return original(accion, ms);
      plazos.push({ accion, ms });
      return 0;
    });
    const { root, estiloCargado } = abrirVisor(VISTA_AEREA, "/vista-aerea-3d.html");
    estiloCargado();
    await vi.waitFor(() => expect(plazos).toHaveLength(1), { timeout: 15_000 });
    const aviso = root.querySelector<HTMLElement>("#viewer-service-error")!;
    expect(aviso.hidden).toBe(true);

    plazos[0]!.accion();
    expect(aviso.hidden).toBe(false);

    const alCargarTesela = crear.mock.calls.at(-1)![5]!;
    alCargarTesela(true);
    expect(aviso.hidden).toBe(true);
    expect(root.querySelector("#viewer-status")?.textContent).toBe(
      "Teselas 3D PNOA cargadas.",
    );
  }, 20_000);

  it("muestra en pantalla el fallo de carga del LOD1", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Precarga del módulo diferido: su importación no cuenta en la espera del aviso.
    await import("./viewer-lod1");
    const { root, estiloCargado } = abrirVisor(GEMELO, "/gemelo.html?view=2d");
    expect(root.querySelector("#gemelo-indicadores .gemelo-error")).toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );
    estiloCargado();
    await vi.waitFor(() =>
      expect(root.querySelector("#gemelo-indicadores")?.textContent).toContain(
        "No se pudieron cargar los edificios LOD1",
      ),
    );
    expect(root.querySelector("#viewer-status")?.textContent).toContain(
      "No se pudieron cargar los edificios LOD1",
    );
  }, 20_000);
});

describe("enlace mientras cargan las capas", () => {
  const DISTRITOS = "distritos-municipales/distritos";
  const TAXI = "movilidad-aparcamiento/paradas-de-taxi";
  const vacio = { type: "FeatureCollection", features: [] };

  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  /** Abre el Explorador; la capa de taxis queda pendiente hasta llamar a `fallar`. */
  async function abrirConCapaPendiente(consulta: string) {
    const indice: unknown = JSON.parse(
      readFileSync("public/data/catalogo/index.json", "utf8"),
    );
    let fallar: () => void = () => {};
    const respuesta = (datos: unknown) => ({
      ok: true,
      json: () => Promise.resolve(datos),
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.includes("index.json")) return Promise.resolve(respuesta(indice));
        if (url.includes("taxi")) {
          return new Promise((_, rechazar) => {
            fallar = () => rechazar(new Error("sin red"));
          });
        }
        return Promise.resolve(respuesta(vacio));
      }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    window.history.replaceState(null, "", `/visor.html?${consulta}`);
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewer(root, EXPLORADOR);
    await vi.waitFor(() =>
      expect(root.querySelector(".catalog-layer-check")).not.toBeNull(),
    );
    const enlace = (): URLSearchParams => {
      root.querySelector<HTMLButtonElement>("#share-toggle")?.click();
      const url = root.querySelector<HTMLInputElement>("#share-url")!.value;
      root.querySelector<HTMLButtonElement>("#share-toggle")?.click();
      return new URL(url).searchParams;
    };
    return { root, enlace, fallar: () => fallar() };
  }

  it("refleja la capa ocultada y deja en `ocultas` la visible que falla", async () => {
    const { root, enlace, fallar } = await abrirConCapaPendiente(
      `catalogo=${DISTRITOS},${TAXI}`,
    );

    root.querySelector<HTMLInputElement>(".catalog-layer-check")?.click();

    expect(enlace().get("catalogo")).toBe(`${DISTRITOS},${TAXI}`);
    expect(enlace().get("ocultas")).toBe(DISTRITOS);

    fallar();
    await vi.waitFor(() => {
      const barra = new URLSearchParams(window.location.search);
      expect(barra.get("catalogo")).toBe(`${DISTRITOS},${TAXI}`);
      expect(barra.get("ocultas")).toBe(`${DISTRITOS},${TAXI}`);
    });
    expect(enlace().get("ocultas")).toBe(`${DISTRITOS},${TAXI}`);
  });

  it("un enlace antiguo se comparte y queda en la barra con referencias nuevas", async () => {
    const antigua = "movilidad-cartografia";
    const { root, enlace, fallar } = await abrirConCapaPendiente(
      `catalogo=${antigua}/distritos,${antigua}/paradas-de-taxi&ocultas=${antigua}/distritos`,
    );

    expect(enlace().get("catalogo")).toBe(`${DISTRITOS},${TAXI}`);
    expect(enlace().get("ocultas")).toBe(DISTRITOS);
    expect(window.location.search).not.toContain(antigua);
    expect(root.querySelector("#viewer-notice")?.textContent ?? "").not.toContain(
      "capas",
    );

    fallar();
    await vi.waitFor(() => {
      const barra = new URLSearchParams(window.location.search);
      expect(barra.get("catalogo")).toBe(`${DISTRITOS},${TAXI}`);
      expect(barra.get("ocultas")).toBe(`${DISTRITOS},${TAXI}`);
    });
  });

  it("no pide una capa oculta y la conserva en `ocultas`", async () => {
    const { enlace } = await abrirConCapaPendiente(
      `catalogo=${DISTRITOS},${TAXI}&ocultas=${TAXI}`,
    );

    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining("taxi"));
    expect(enlace().get("catalogo")).toBe(`${DISTRITOS},${TAXI}`);
    expect(enlace().get("ocultas")).toBe(TAXI);
  });
});

// Abrir un tema monta el visor entero con decenas de filas: en jsdom tarda segundos.
describe("abrir una temática", { timeout: 30_000 }, () => {
  const catalogo = JSON.parse(
    readFileSync("public/data/catalogo/index.json", "utf8"),
  ) as Catalogo;
  const vacio = { type: "FeatureCollection", features: [] };
  const HIDRO = "hidrografia";
  const RIO = "dera-hidrografia/t03-01-rio";
  const CUENCA = "dera-hidrografia/t03-03-cuenca";

  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const archivoDe = (ref: string): string =>
    `./${buscarRecurso(catalogo, ref)!.recurso.archivo}`;

  type Opciones = {
    app?: typeof GEMELO;
    ruta?: string;
    /** Referencias cuya descarga falla. */
    fallan?: string[];
    indice?: "retenido" | "falla";
    movil?: boolean;
  };

  function abrir(consulta: string, opciones: Opciones = {}) {
    const { app = EXPLORADOR, ruta = "visor.html", fallan = [] } = opciones;
    const pedidas: string[] = [];
    const falla = new Set(fallan.map(archivoDe));
    const respuesta = (datos: unknown) =>
      Promise.resolve({ ok: true, json: () => Promise.resolve(datos) });
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.includes("catalogo/index.json")) {
          if (opciones.indice === "retenido") return new Promise(() => {});
          if (opciones.indice === "falla") return Promise.reject(new Error("sin red"));
          return respuesta(catalogo);
        }
        pedidas.push(url);
        return falla.has(url) ? Promise.reject(new Error("sin red")) : respuesta(vacio);
      }),
    );
    vi.stubGlobal(
      "matchMedia",
      vi.fn((consultaCss: string) => ({
        matches: Boolean(opciones.movil) && consultaCss === "(max-width: 740px)",
      })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    window.history.replaceState(null, "", `/${ruta}?${consulta}`);
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewer(root, app);
    const mapa = mapas.creados.at(-1) as MapaFalso & {
      fitBounds: ReturnType<typeof vi.fn>;
    };
    const status = root.querySelector<HTMLElement>("#viewer-status")!;
    const anuncios: string[] = [];
    new MutationObserver(() => anuncios.push(status.textContent!.trim())).observe(
      status,
      { childList: true, characterData: true, subtree: true },
    );
    const estiloCargado = (): void => {
      const [, preparar] = mapa.on.mock.calls.find(
        ([evento]) => evento === "style.load",
      )!;
      (preparar as () => void)();
    };
    const filas = () =>
      [...root.querySelectorAll<HTMLElement>(".catalog-layer")].map((fila) => ({
        ref: fila.dataset.layerRef!,
        visible: fila.querySelector<HTMLInputElement>(".catalog-layer-check")!.checked,
      }));
    const control = (ref: string, selector: string) =>
      root.querySelector<HTMLElement>(`[data-layer-ref="${ref}"] ${selector}`)!;
    const barra = () => new URLSearchParams(window.location.search);
    const compartir = () => {
      const boton = root.querySelector<HTMLButtonElement>("#share-toggle")!;
      boton.click();
      const url = new URL(root.querySelector<HTMLInputElement>("#share-url")!.value);
      boton.click();
      return url.searchParams;
    };
    const anunciado = (texto: string) =>
      vi.waitFor(() => expect(status.textContent).toContain(texto), {
        timeout: 10_000,
      });
    return {
      root,
      mapa,
      status,
      anuncios,
      pedidas,
      estiloCargado,
      filas,
      control,
      barra,
      compartir,
      anunciado,
    };
  }

  it.each(catalogo.temas.map((tema) => [tema.id, tema.nombre]))(
    "abre %s con sus principales visibles y pide solo esas",
    async (id, nombre) => {
      const visor = abrir(`tematica=${id}`);
      await visor.anunciado(`Temática «${nombre}» abierta`);
      const esperadas = capasDeTema(catalogo, id)!;
      const visibles = esperadas.filter((capa) => capa.visible);
      expect(visor.filas()).toEqual(esperadas);
      expect([...visor.pedidas].sort()).toEqual(
        visibles.map((capa) => archivoDe(capa.ref)).sort(),
      );
      expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
      expect(visor.mapa.fitBounds.mock.calls[0]![0]).toEqual(
        limitesUnion(
          visibles.map((capa) => buscarRecurso(catalogo, capa.ref)!.recurso),
        ),
      );
      expect(
        visor.root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden,
      ).toBe(false);
      expect(document.activeElement).toBe(document.body);
      expect(window.location.search).toBe(`?tematica=${id}`);
    },
  );

  it("con el callejero no pide las capas apagadas de portales y tramos", async () => {
    const visor = abrir("tematica=callejero-direcciones");
    await visor.anunciado("abierta");
    expect(visor.pedidas).toEqual([archivoDe("cdau-callejero/vial")]);
  });

  it("en una pantalla estrecha no despliega el panel", async () => {
    const visor = abrir(`tematica=${HIDRO}`, { movil: true });
    await visor.anunciado("abierta");
    expect(visor.root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      true,
    );
    expect(visor.root.querySelector("#catalog-layers-count")?.textContent).toBe("14");
  });

  it("emite un único anuncio, con los avisos del enlace y los fallos", async () => {
    const visor = abrir(`tematica=${HIDRO}&base=x&ocultas=${RIO}`, { fallan: [RIO] });
    visor.estiloCargado();
    await visor.anunciado("abierta");
    await new Promise((listo) => setTimeout(listo, 20));
    expect(visor.anuncios).toEqual([
      "El mapa base del enlace no existe; se muestra la ortofoto PNOA. El enlace oculta recursos que no incluye; se han ignorado. Temática «Hidrografía» abierta: 5 recursos visibles y 9 apagados. No se pudieron cargar: Ríos.",
    ]);
    expect(visor.root.querySelector("#viewer-notice")?.textContent).toContain(
      "mapa base",
    );
    // El fallo inicial no cuenta como cambio.
    expect(window.location.search).toBe(`?tematica=${HIDRO}&base=x`);
    expect(visor.compartir().get("ocultas")!.split(",")).toContain(RIO);
    // Ni reintentarlo, que devuelve la capa a como se abrió.
    visor.control(RIO, ".catalog-layer-check").click();
    await visor.anunciado("Actívalo para reintentar");
    expect(visor.pedidas.filter((url) => url === archivoDe(RIO))).toHaveLength(2);
    expect(visor.barra().get("tematica")).toBe(HIDRO);
  });

  it("con `catalogo` anuncia un único resumen", async () => {
    const visor = abrir(
      `catalogo=${RIO},${CUENCA},a/b,dera-hidrografia/t03-02-masaagua&ocultas=${CUENCA}`,
    );
    visor.estiloCargado();
    await visor.anunciado("recursos visibles");
    await new Promise((listo) => setTimeout(listo, 20));
    expect(visor.anuncios).toEqual([
      "El enlace incluye recursos que no existen en el catálogo. 2 recursos visibles y 1 apagado.",
    ]);
    expect(visor.pedidas).not.toContain(archivoDe(CUENCA));
    expect(visor.root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      true,
    );
    expect(visor.barra().get("catalogo")).not.toContain("a/b");
  });

  it("conserva `tematica` al tocar la simbología, la tabla o el mapa", async () => {
    const visor = abrir(`tematica=${HIDRO}`);
    await visor.anunciado("abierta");
    visor.control(CUENCA, '[data-catalog-action="info"]').click();
    const color = visor.control(CUENCA, '[data-catalog-color="relleno"]');
    (color as HTMLInputElement).value = "#ff0000";
    color.dispatchEvent(new Event("input", { bubbles: true }));
    visor.control(CUENCA, '[data-catalog-action="tabla"]').click();
    await vi.waitFor(() =>
      expect(visor.root.querySelector("#catalog-table-panel")).not.toBeNull(),
    );
    expect(visor.pedidas).toContain(archivoDe(CUENCA));
    expect(window.location.search).toBe(`?tematica=${HIDRO}`);
  });

  it.each([
    [
      "cambiar la visibilidad",
      (visor: ReturnType<typeof abrir>) =>
        visor.control(RIO, ".catalog-layer-check").click(),
    ],
    [
      "quitar",
      (visor: ReturnType<typeof abrir>) =>
        visor.control(CUENCA, '[data-catalog-action="quitar"]').click(),
    ],
    [
      "reordenar",
      (visor: ReturnType<typeof abrir>) =>
        visor
          .control(RIO, "[data-catalog-handle]")
          .dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
          ),
    ],
    [
      "añadir",
      (visor: ReturnType<typeof abrir>) =>
        visor.root
          .querySelector<HTMLElement>(
            '[data-catalog-load="distritos-municipales/distritos"]',
          )!
          .click(),
    ],
  ])("al %s pasa a `catalogo` y `ocultas`", async (_, cambiar) => {
    const visor = abrir(`tematica=${HIDRO}`);
    await visor.anunciado("abierta");
    cambiar(visor);
    await vi.waitFor(() => expect(visor.barra().has("tematica")).toBe(false));
    const filas = visor.filas();
    await vi.waitFor(() =>
      expect(visor.barra().get("catalogo")).toBe(
        visor
          .filas()
          .map((fila) => fila.ref)
          .join(","),
      ),
    );
    expect(visor.barra().get("ocultas")!.split(",")).toEqual(
      visor
        .filas()
        .filter((fila) => !fila.visible)
        .map((fila) => fila.ref),
    );
    expect(filas.length).toBeGreaterThan(0);
  });

  it("no vuelve a `tematica` al deshacer el cambio, ni escribe `ocultas` vacía", async () => {
    const visor = abrir("tematica=agua-abastecimiento");
    await visor.anunciado("abierta");
    const { ref } = visor.filas()[0]!;
    visor.control(ref, ".catalog-layer-check").click();
    visor.control(ref, ".catalog-layer-check").click();
    expect(window.location.search).not.toContain("tematica");
    expect(visor.barra().get("catalogo")).toBeTruthy();
    for (const fila of visor.filas()) {
      visor.control(fila.ref, '[data-catalog-action="quitar"]').click();
    }
    expect(window.location.search).toBe("");
  });

  it("«Compartir» da siempre `catalogo` y `ocultas`, con las capas sin descargar", async () => {
    const visor = abrir(`tematica=${HIDRO}`);
    await visor.anunciado("abierta");
    const esperadas = capasDeTema(catalogo, HIDRO)!;
    const enlace = visor.compartir();
    expect(enlace.has("tematica")).toBe(false);
    expect(enlace.get("cam")).toBeTruthy();
    expect(enlace.get("catalogo")).toBe(esperadas.map((c) => c.ref).join(","));
    expect(enlace.get("ocultas")).toBe(
      esperadas
        .filter((c) => !c.visible)
        .map((c) => c.ref)
        .join(","),
    );
    expect(window.location.search).toBe(`?tematica=${HIDRO}`);

    // El enlace compartido abre las mismas capas sin pedir las apagadas.
    const pedidas = [...visor.pedidas].sort();
    document.body.replaceChildren();
    const copia = abrir(enlace.toString());
    await copia.anunciado("recursos visibles");
    expect(copia.filas()).toEqual(esperadas);
    expect([...copia.pedidas].sort()).toEqual(pedidas);
  });

  it("no deja compartir hasta conocer las capas de la temática", async () => {
    const visor = abrir(`tematica=${HIDRO}`, { indice: "retenido" });
    expect(visor.root.querySelector<HTMLButtonElement>("#share-toggle")!.disabled).toBe(
      true,
    );
    const conCatalogo = abrir(`catalogo=${RIO}`, { indice: "retenido" });
    expect(conCatalogo.compartir().get("catalogo")).toBe(RIO);
  });

  it("si falla el índice conserva `tematica` y avisa", async () => {
    const visor = abrir(`tematica=${HIDRO}&base=x`, { indice: "falla" });
    await visor.anunciado("No se pudo cargar el catálogo de datos.");
    expect(visor.status.textContent).toContain("mapa base");
    expect(visor.barra().get("tematica")).toBe(HIDRO);
    expect(visor.root.querySelector<HTMLButtonElement>("#share-toggle")!.disabled).toBe(
      false,
    );
  });

  it("da prioridad a `catalogo` sin avisar", async () => {
    const visor = abrir(`tematica=${HIDRO}&catalogo=${CUENCA}`);
    await visor.anunciado("1 recurso visible.");
    expect(visor.filas()).toEqual([{ ref: CUENCA, visible: true }]);
    expect(window.location.search).not.toContain("tematica");
    expect(visor.root.querySelector("#viewer-notice")).toBeNull();
  });

  it("retira `ocultas` sin `catalogo`, con su aviso", async () => {
    const visor = abrir(`tematica=${HIDRO}&ocultas=${RIO}`);
    await visor.anunciado("abierta");
    expect(window.location.search).toBe(`?tematica=${HIDRO}`);
    expect(visor.status.textContent).toContain("oculta recursos que no incluye");
  });

  it("avisa de una temática inexistente y abre sin capas", async () => {
    const visor = abrir("tematica=no-existe");
    visor.estiloCargado();
    await visor.anunciado("La temática del enlace no existe.");
    expect(visor.anuncios).toEqual(["La temática del enlace no existe."]);
    expect(visor.root.querySelector("#viewer-notice")?.textContent).toBe(
      "La temática del enlace no existe.",
    );
    expect(visor.filas()).toEqual([]);
    expect(window.location.search).toBe("");
    expect(visor.pedidas).toEqual([]);
  });

  it("ignora `tematica` vacía", async () => {
    const visor = abrir("tematica=");
    await vi.waitFor(() =>
      expect(visor.root.querySelector(".catalog-dataset")).not.toBeNull(),
    );
    expect(visor.filas()).toEqual([]);
    expect(visor.root.querySelector("#viewer-notice")).toBeNull();
  });

  it("con `cam` no encuadra y conserva la cámara al cambiar las capas", async () => {
    const visor = abrir(`tematica=${HIDRO}&cam=-4.8,37.89,11,0,0`);
    await visor.anunciado("abierta");
    visor.control(RIO, ".catalog-layer-check").click();
    expect(visor.mapa.fitBounds).not.toHaveBeenCalled();
    expect(visor.barra().get("cam")).toBe("-4.8,37.89,11,0,0");
  });

  it("el Gemelo urbano ignora `tematica`", async () => {
    const visor = abrir(`tematica=${HIDRO}`, { app: GEMELO, ruta: "gemelo.html" });
    await vi.waitFor(() =>
      expect(visor.root.querySelector(".catalog-dataset")).not.toBeNull(),
    );
    expect(visor.filas()).toEqual([]);
    expect(visor.barra().get("tematica")).toBe(HIDRO);
    expect(visor.root.querySelector("#viewer-notice")).toBeNull();
  });

  it("en 3D encuadra después de poner la cámara inicial", async () => {
    const visor = abrir(`view=3d&catalogo=${RIO}`, {
      app: GEMELO,
      ruta: "gemelo.html",
    });
    await vi.waitFor(() => expect(visor.filas()).toHaveLength(1));
    expect(visor.mapa.fitBounds).not.toHaveBeenCalled();
    visor.estiloCargado();
    expect(visor.mapa.fitBounds).toHaveBeenCalledTimes(1);
  });
});
