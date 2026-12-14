import { describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";
import { MEDICIONES, type Aplicacion } from "./apps";
import { createMeasurementTools } from "./viewer-measurements-2d";
import { renderViewerLayout, setupToolMenus } from "./viewer";

const APLICACION_SOLO_3D: Aplicacion = {
  ...MEDICIONES,
  id: "solo-3d",
  nombre: "Solo 3D",
  herramientas: ["vista-3d", "pnoa-coordinate"],
  vistaInicial: "3d",
  vistas: {
    "3d": MEDICIONES.vistas["3d"],
  },
};

function createFakeMap(): MapLibreMap {
  return {
    on: vi.fn(),
    getSource: vi.fn(() => undefined),
    getCanvas: () => ({ style: {} }),
    doubleClickZoom: { enable: vi.fn(), disable: vi.fn() },
  } as unknown as MapLibreMap;
}

describe("renderViewerLayout", () => {
  it("renders the exploration shell with the application strip", () => {
    const root = document.createElement("div");

    renderViewerLayout(root);

    const nav = root.querySelector(
      '.viewer-app-nav[aria-label="Aplicaciones del visor"]',
    );
    const tabs = Array.from(root.querySelectorAll(".viewer-app-tabs a"));
    const viewSwitch = root.querySelector(
      '.view-switch[role="group"][aria-label="Modo de visualización"]',
    );
    const searchToggle = root.querySelector<HTMLButtonElement>("#viewer-search-toggle");
    const searchPanel = root.querySelector<HTMLElement>("#viewer-search-panel");
    const basemapToggle = root.querySelector<HTMLButtonElement>("#basemap-toggle");
    const basemapPanel = root.querySelector<HTMLElement>("#basemap-panel");

    expect(nav?.getAttribute("tabindex")).toBe("0");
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
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Explorar",
      "Mediciones",
      "Edificios 3D",
    ]);
    expect(
      root.querySelector('.viewer-app-tabs a[aria-current="page"]')?.textContent,
    ).toBe("Explorar");
    expect(
      root
        .querySelector('.viewer-app-tabs a[href="./visor.html?app=mediciones&view=2d"]')
        ?.getAttribute("aria-current"),
    ).toBeNull();
    expect(root.querySelector(".viewer-brand")?.getAttribute("href")).toBe("./");
    expect(viewSwitch).not.toBeNull();
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(root.querySelector('[data-view="2d"]')?.getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(root.querySelector(".viewer-app-sheet-link")).toBeNull();
    expect(root.querySelectorAll(".tool-group-toggle")).toHaveLength(0);
    expect(root.querySelector(".viewer-menu-panels")).toBeNull();
    expect(root.querySelector("#measurement-tools-2d")).toBeNull();
    expect(root.querySelector("#measurement-context")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-context")).toBeNull();
  });

  it("apila buscador, menús y paneles contextuales bajo la barra", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, MEDICIONES);

    const dock = root.querySelector(".viewer-tool-dock");
    const stack = dock?.querySelector(".viewer-tool-stack");
    expect(dock?.querySelector(".viewer-toolbar")).not.toBeNull();
    expect(stack?.querySelector(".viewer-toolbar")).toBeNull();
    expect(stack?.querySelector("#viewer-search-panel")).not.toBeNull();
    expect(stack?.querySelector("#basemap-panel")).not.toBeNull();
    expect(stack?.querySelector(".viewer-menu-panels")).not.toBeNull();
    expect(stack?.querySelector("#viewer-search-selected")).not.toBeNull();
    expect(stack?.querySelector("#measurement-context")).not.toBeNull();
  });

  it("muestra el selector de mapa base en cualquier aplicación y vista", () => {
    for (const aplicacion of [null, MEDICIONES, APLICACION_SOLO_3D]) {
      for (const vista of ["2d", "3d"] as const) {
        const root = document.createElement("div");
        renderViewerLayout(root, aplicacion, vista);

        expect(
          root.querySelector("#basemap-toggle")?.closest(".viewer-toolbar"),
        ).not.toBeNull();
        expect(
          root.querySelector("#basemap-panel")?.closest(".viewer-tool-stack"),
        ).not.toBeNull();
        expect(root.querySelectorAll("[data-basemap]")).toHaveLength(3);
      }
    }
  });

  it("renders the application strip, one toolbar and the measurement menu", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, MEDICIONES);

    const map = root.querySelector("#cordoba-map");
    const toolbar = root.querySelector('.viewer-toolbar[role="group"]');
    const viewSwitch = root.querySelector(
      '.view-switch[role="group"][aria-label="Modo de visualización"]',
    );
    const button2d = root.querySelector('[data-view="2d"]');
    const button3d = root.querySelector('[data-view="3d"]');
    const status = root.querySelector("#viewer-status");
    const groupToggle = root.querySelector(".tool-group-toggle");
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
    expect(
      root.querySelector(".viewer-app-tabs a[aria-current='page']")?.textContent,
    ).toBe("Mediciones");
    expect(root.querySelector(".viewer-brand")?.getAttribute("href")).toBe("./");
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html?app=mediciones",
    );
    expect(toolbar?.getAttribute("aria-label")).toBe("Herramientas del visor");
    expect(toolbar?.contains(root.querySelector(".viewer-app-sheet-link"))).toBe(true);
    expect(toolbar?.contains(root.querySelector("#basemap-toggle"))).toBe(true);
    expect(viewSwitch).not.toBeNull();
    expect(toolbar?.contains(viewSwitch)).toBe(true);
    expect(toolbar?.contains(groupToggle)).toBe(true);
    expect(groupToggle?.textContent).toContain("Mediciones");
    expect(groupToggle?.getAttribute("aria-expanded")).toBe("false");
    expect(groupToggle?.getAttribute("aria-controls")).toBe("menu-mediciones");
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
  });

  it("shows the tools of the active view when the application starts in 3D", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, MEDICIONES, "3d");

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

  it("renders a single-view application without an empty selector", () => {
    const root = document.createElement("div");

    renderViewerLayout(root, APLICACION_SOLO_3D);

    expect(root.querySelector(".view-switch")).toBeNull();
    expect(root.querySelectorAll(".view-button")).toHaveLength(0);
    expect(root.querySelector(".view-static")?.textContent).toBe("Vista 3D");
    expect(root.querySelector("#measurement-tools-2d")).toBeNull();
    expect(root.querySelector("#measurement-context")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).not.toBeNull();
    expect(root.querySelectorAll("[data-pnoa-action]")).toHaveLength(2);
    expect(
      root.querySelectorAll(".tool-group-panel #measurement-tools-2d"),
    ).toHaveLength(0);
  });

  it("activates a 2D tool directly and shows its contextual actions", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, MEDICIONES);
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

describe("setupToolMenus", () => {
  it("opens and closes the group, closes on Escape and returns focus", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, MEDICIONES);
    setupToolMenus(root);

    const toggle = root.querySelector<HTMLButtonElement>(".tool-group-toggle");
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
    renderViewerLayout(root, MEDICIONES);
    setupToolMenus(root);

    const toggle = root.querySelector<HTMLButtonElement>(".tool-group-toggle");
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
});
