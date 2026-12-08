import { describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";
import { MEDICIONES, type Aplicacion } from "./apps";
import { createMeasurementTools } from "./viewer-measurements-2d";
import { renderViewerLayout } from "./viewer";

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
  it("renders the exploration shell without operation tools", () => {
    const root = document.createElement("div");

    renderViewerLayout(root);

    const appBar = root.querySelector(".viewer-app-bar");
    const viewSwitch = root.querySelector(
      '.view-switch[role="group"][aria-label="Modo de visualización"]',
    );

    expect(appBar?.textContent).toContain("Explorar");
    expect(viewSwitch).not.toBeNull();
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(root.querySelector('[data-view="2d"]')?.getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(root.querySelector("#measurement-tools-2d")).toBeNull();
    expect(root.querySelector("#measurement-context")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-tools-3d")).toBeNull();
    expect(root.querySelector("#pnoa-coordinate-context")).toBeNull();
    expect(root.querySelector(".viewer-apps-list")?.textContent).toContain(
      "Mediciones",
    );
    expect(root.querySelector(".viewer-apps-sheet")?.getAttribute("href")).toBe(
      "./ficha.html?app=mediciones",
    );
    expect(root.querySelector(".viewer-home-link")?.getAttribute("href")).toBe("./");
  });

  it("renders the application tools in one accessible toolbar", () => {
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
    const homeLink = root.querySelector(".viewer-home-link");
    const measurementTools = root.querySelector('#measurement-tools-2d[role="group"]');
    const measurementContext = root.querySelector("#measurement-context");
    const pnoaTools = root.querySelector('#pnoa-coordinate-tools-3d[role="group"]');
    const pnoaToggle = root.querySelector("#pnoa-coordinate-toggle");
    const pnoaContext = root.querySelector("#pnoa-coordinate-context");

    expect(map?.getAttribute("aria-label")).toBe("Mapa navegable de Córdoba");
    expect(root.querySelector(".viewer-tools")).not.toBeNull();
    expect(root.querySelector(".viewer-app-bar")?.textContent).toContain("Mediciones");
    expect(root.querySelector(".viewer-app-sheet-link")?.getAttribute("href")).toBe(
      "./ficha.html?app=mediciones",
    );
    expect(toolbar?.getAttribute("aria-label")).toBe("Herramientas del visor");
    expect(viewSwitch).not.toBeNull();
    expect(toolbar?.contains(viewSwitch)).toBe(true);
    expect(toolbar?.contains(measurementTools)).toBe(true);
    expect(button2d?.getAttribute("aria-pressed")).toBe("true");
    expect(button3d?.getAttribute("aria-pressed")).toBe("false");
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(homeLink?.getAttribute("href")).toBe("./");
    expect(root.querySelectorAll("[data-measure-mode]")).toHaveLength(4);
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
