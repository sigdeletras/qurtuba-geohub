import { describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";
import { configEfectiva, crearEstadoVisor } from "./viewer-capabilities";
import { createMeasurementTools } from "./viewer-measurements-2d";
import {
  calcularCamaraVista,
  colapsarControlAtribucion,
  construirAtribucionCustom,
  renderViewerLayout,
  setupToolMenus,
  setupToolbarLayout,
  sincronizarControlesCapas,
} from "./viewer";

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
    renderViewerLayout(root);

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
    renderViewerLayout(root);
    const { update } = setupToolbarLayout(root);

    update();

    expect(
      root.querySelector(".viewer-tool-dock")?.classList.contains("is-compact"),
    ).toBe(false);
  });

  it("activa el modo compacto cuando la botonera desborda en una fila", () => {
    const root = document.createElement("div");
    renderViewerLayout(root);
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

    renderViewerLayout(root);

    expect(root.querySelector(".viewer-app-nav")).toBeNull();
    expect(root.querySelector(".viewer-app-tabs")).toBeNull();
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html",
    );
    const viewSwitch = root.querySelector(
      '.view-switch[role="group"][aria-label="Modo de visualización"]',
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
    expect(viewSwitch).not.toBeNull();
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(root.querySelector('[data-view="2d"]')?.getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(root.querySelectorAll(".tool-group-toggle")).toHaveLength(2);
    expect(root.querySelector("#menu-mediciones")).not.toBeNull();
    expect(root.querySelector("#menu-capas")).not.toBeNull();
    expect(root.querySelector("#measurement-tools-2d")).not.toBeNull();
    expect(root.querySelector("#measurement-context")).not.toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).not.toBeNull();
    expect(root.querySelector("#pnoa-coordinate-context")).not.toBeNull();
    expect(root.querySelector("#lod1-panel-toggle")).toBeNull();
    expect(root.querySelector("#lod1-stats-toggle")).toBeNull();
    expect(root.querySelector("#lod1-selection")).toBeNull();
    expect(root.querySelector("#lod1-stats-panel")).toBeNull();
  });

  it("apila buscador, menús y paneles contextuales bajo la barra", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }));

    const dock = root.querySelector(".viewer-tool-dock");
    const stack = dock?.querySelector(".viewer-tool-stack");
    expect(dock?.querySelector(".viewer-toolbar")).not.toBeNull();
    expect(stack?.querySelector(".viewer-toolbar")).toBeNull();
    expect(stack?.querySelector("#viewer-search-panel")).not.toBeNull();
    expect(stack?.querySelector("#basemap-panel")).not.toBeNull();
    expect(stack?.querySelector(".viewer-menu-panels")).not.toBeNull();
    expect(stack?.querySelector("#viewer-search-selected")).not.toBeNull();
    expect(stack?.querySelector("#measurement-context")).not.toBeNull();
    expect(stack?.querySelector("#pnoa-coordinate-context")).not.toBeNull();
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
      renderViewerLayout(root, estado);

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

    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }));

    const map = root.querySelector("#cordoba-map");
    const toolbar = root.querySelector('.viewer-toolbar[role="group"]');
    const viewSwitch = root.querySelector(
      '.view-switch[role="group"][aria-label="Modo de visualización"]',
    );
    const button2d = root.querySelector('[data-view="2d"]');
    const button3d = root.querySelector('[data-view="3d"]');
    const status = root.querySelector("#viewer-status");
    const menuToggles = root.querySelectorAll(".tool-group-toggle");
    const panel = root.querySelector("#menu-mediciones");
    const measurementTools = root.querySelector('#measurement-tools-2d[role="group"]');
    const measurementContext = root.querySelector("#measurement-context");
    const pnoaTools = root.querySelector('#pnoa-coordinate-tools-3d[role="group"]');
    const pnoaToggle = root.querySelector("#pnoa-coordinate-toggle");
    const pnoaContext = root.querySelector("#pnoa-coordinate-context");

    expect(map?.getAttribute("aria-label")).toBe("Mapa navegable de Córdoba");
    expect(root.querySelector(".viewer-tools")).not.toBeNull();
    expect(root.querySelector(".viewer-app-bar")).toBeNull();
    expect(root.querySelector(".viewer-apps")).toBeNull();
    expect(root.querySelector(".viewer-home-link")).toBeNull();
    expect(toolbar?.getAttribute("aria-label")).toBe("Herramientas del visor");
    expect(toolbar?.contains(root.querySelector(".viewer-app-sheet-link"))).toBe(true);
    expect(toolbar?.contains(root.querySelector("#basemap-toggle"))).toBe(true);
    expect(viewSwitch).not.toBeNull();
    expect(toolbar?.contains(viewSwitch)).toBe(true);
    expect(menuToggles).toHaveLength(2);
    expect(menuToggles[0]?.textContent).toContain("Mediciones");
    expect(menuToggles[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(menuToggles[0]?.getAttribute("aria-controls")).toBe("menu-mediciones");
    expect(menuToggles[1]?.textContent).toContain("Capas");
    expect(menuToggles[1]?.getAttribute("aria-controls")).toBe("menu-capas");
    expect(panel?.getAttribute("role")).toBe("group");
    expect(panel?.getAttribute("aria-label")).toBe("Herramientas de Mediciones");
    expect(panel?.hasAttribute("hidden")).toBe(true);
    expect(panel?.contains(measurementTools)).toBe(true);
    expect(toolbar?.contains(measurementTools)).toBe(false);
    expect(button2d?.getAttribute("aria-pressed")).toBe("true");
    expect(button3d?.getAttribute("aria-pressed")).toBe("false");
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(root.querySelectorAll("[data-measure-mode]")).toHaveLength(4);
    expect(measurementTools?.hasAttribute("hidden")).toBe(false);
    expect(measurementTools?.querySelectorAll(".tool-button")).toHaveLength(4);
    expect(measurementContext?.hasAttribute("hidden")).toBe(true);
    expect(root.querySelectorAll("[data-measure-action]")).toHaveLength(5);
    expect(pnoaTools?.hasAttribute("hidden")).toBe(true);
    expect(pnoaToggle?.getAttribute("aria-expanded")).toBe("false");
    expect(pnoaToggle?.getAttribute("aria-controls")).toBe("pnoa-coordinate-context");
    expect(pnoaContext?.hasAttribute("hidden")).toBe(true);
    expect(root.querySelectorAll("[data-pnoa-action]")).toHaveLength(2);
    expect(root.querySelector("#pnoa-coordinate-unavailable")).not.toBeNull();
  });

  it("shows the tools of the active view when the visor starts in 3D", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }));

    expect(root.querySelector('[data-view="3d"]')?.getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(root.querySelector("#measurement-tools-2d")?.hasAttribute("hidden")).toBe(
      true,
    );
    expect(
      root.querySelector("#pnoa-coordinate-tools-3d")?.hasAttribute("hidden"),
    ).toBe(false);
  });

  it("muestra el menú Capas con PNOA deshabilitado en 2D y conservando su estado", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }));

    const pnoa = root.querySelector<HTMLButtonElement>('[data-layer="pnoa-3d"]');
    const lod1 = root.querySelector<HTMLButtonElement>('[data-layer="lod1-noroeste"]');
    const hint = root.querySelector<HTMLElement>("#layer-pnoa-3d-hint");

    expect(pnoa?.getAttribute("aria-pressed")).toBe("true");
    expect(pnoa?.disabled).toBe(true);
    expect(pnoa?.textContent).toContain("Activa");
    expect(hint?.hidden).toBe(false);
    expect(hint?.textContent).toBe("Disponible solo en 3D");
    expect(lod1?.getAttribute("aria-pressed")).toBe("false");
    expect(lod1?.disabled).toBe(false);
    expect(lod1?.textContent).toContain("Inactiva");
  });

  it("habilita PNOA en 3D y muestra los controles LOD1 solo con la capa activa", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }));

    const pnoa = root.querySelector<HTMLButtonElement>('[data-layer="pnoa-3d"]');
    const hint = root.querySelector<HTMLElement>("#layer-pnoa-3d-hint");
    expect(pnoa?.disabled).toBe(false);
    expect(pnoa?.getAttribute("aria-pressed")).toBe("true");
    expect(hint?.hidden).toBe(true);

    const conLod1 = document.createElement("div");
    renderViewerLayout(
      conLod1,
      crearEstadoVisor({
        vista: "3d",
        capaActiva: { "lod1-noroeste": true },
      }),
    );
    const lod1Toggle = conLod1.querySelector<HTMLButtonElement>(
      '[data-layer="lod1-noroeste"]',
    );
    expect(lod1Toggle?.getAttribute("aria-pressed")).toBe("true");
    expect(lod1Toggle?.textContent).toContain("Activa");
    expect(
      conLod1
        .querySelector<HTMLButtonElement>('[data-layer="pnoa-3d"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("false");
    expect(conLod1.querySelector("#lod1-panel-toggle")).not.toBeNull();
    expect(conLod1.querySelector("#lod1-stats-toggle")).not.toBeNull();
    expect(conLod1.querySelector("#lod1-selection")).not.toBeNull();
    expect(conLod1.querySelector("#lod1-stats-panel")).not.toBeNull();
    expect(
      conLod1
        .querySelector<HTMLButtonElement>("#lod1-panel-toggle")
        ?.closest(".viewer-toolbar"),
    ).not.toBeNull();
    expect(
      conLod1
        .querySelector<HTMLElement>("#lod1-selection")
        ?.closest(".viewer-tool-stack"),
    ).not.toBeNull();
  });

  it("activates a 2D tool directly and shows its contextual actions", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }));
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
    renderViewerLayout(root, crearEstadoVisor());
    expect(root.querySelector("#catalog-toggle")).not.toBeNull();
    expect(root.querySelector("#catalog-layers-toggle")).not.toBeNull();
    expect(root.querySelector("#catalog-panel")?.hasAttribute("hidden")).toBe(true);
  });

  it("sincroniza estado y disponibilidad de las capas según la vista", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }));
    const pnoa = root.querySelector<HTMLButtonElement>('[data-layer="pnoa-3d"]');
    const lod1 = root.querySelector<HTMLButtonElement>('[data-layer="lod1-noroeste"]');
    const hint = root.querySelector<HTMLElement>("#layer-pnoa-3d-hint");

    sincronizarControlesCapas(root, {
      vista: "2d",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": true },
    });

    expect(pnoa?.disabled).toBe(true);
    expect(pnoa?.getAttribute("aria-pressed")).toBe("false");
    expect(hint?.hidden).toBe(false);
    expect(lod1?.getAttribute("aria-pressed")).toBe("true");
    expect(lod1?.textContent).toContain("Activa");

    sincronizarControlesCapas(root, {
      vista: "3d",
      capaActiva: { "pnoa-3d": false, "lod1-noroeste": false },
    });

    expect(pnoa?.disabled).toBe(false);
    expect(pnoa?.getAttribute("aria-pressed")).toBe("false");
    expect(pnoa?.textContent).toContain("Inactiva");
    expect(hint?.hidden).toBe(true);
    expect(lod1?.getAttribute("aria-pressed")).toBe("false");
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
    renderViewerLayout(root);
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
    renderViewerLayout(root);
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

  it("mantiene abierto el menú Capas al pulsar sus controles de capa", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }));
    setupToolMenus(root);

    const toggle = root.querySelector<HTMLButtonElement>(
      '.tool-group-toggle[aria-controls="menu-capas"]',
    );
    const panel = root.querySelector<HTMLElement>("#menu-capas");
    const lod1 = root.querySelector<HTMLButtonElement>('[data-layer="lod1-noroeste"]');

    toggle?.click();
    expect(panel?.hidden).toBe(false);
    lod1?.click();
    expect(panel?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");

    root.remove();
  });
});
