import { describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";
import { MEDICIONES } from "./apps";
import type { GeoSearchResult } from "./geosearch";
import { renderViewerLayout } from "./viewer";
import {
  candidateSourceForQuery,
  resultPopupRows,
  setupViewerSearch,
} from "./viewer-search";

function createFakeMap(): MapLibreMap {
  return {
    on: vi.fn(),
    isStyleLoaded: () => false,
    getCanvas: () => ({ style: {} }),
    getSource: vi.fn(() => undefined),
    getLayer: vi.fn(() => undefined),
  } as unknown as MapLibreMap;
}

const PORTAL_RESULT: GeoSearchResult = {
  id: "01.14.MUN_140210037585",
  type: "portal",
  label: "CALLE PLATA 2, Córdoba",
  detail: "Córdoba",
  meta: "Portal · CP 14014 · Córdoba · Ref. catastral 6250102UG4965S",
  geometry: null,
  coordinate: { longitude: -4.75034, latitude: 37.88791 },
  queryCoordinate: null,
  source: "text",
  cadastralReference: "6250102UG4965S",
  properties: {
    address: "CALLE PLATA 2, Córdoba",
    muni: "Córdoba",
    province: "Córdoba",
    postalCode: "14014",
    portalNumber: "2",
    refCatastral: "6250102UG4965S",
  },
};

describe("candidateSourceForQuery", () => {
  it("preserves cadastral intent from the original query", () => {
    expect(candidateSourceForQuery("6250102UG4965S")).toBe("cadastral");
    expect(candidateSourceForQuery("6250102UG4965S0001AB")).toBe("cadastral");
  });

  it("classifies ordinary candidate queries as text", () => {
    expect(candidateSourceForQuery("CALLE PLATA 2, Córdoba")).toBe("text");
  });
});

describe("resultPopupRows", () => {
  it("formats CartoCiudad data and deduplicates repeated values", () => {
    expect(resultPopupRows(PORTAL_RESULT)).toEqual([
      { label: "Municipio", value: "Córdoba" },
      { label: "Código postal", value: "14014" },
      { label: "Número", value: "2" },
      { label: "Referencia catastral", value: "6250102UG4965S" },
      { label: "Coordenadas", value: "-4,750340, 37,887910" },
    ]);
  });

  it("labels a refcatastral address without treating it as a reference", () => {
    const rows = resultPopupRows({
      ...PORTAL_RESULT,
      type: "refcatastral",
      label: "6250102UG4965S",
      properties: {
        refCatastral: "CL PLATA 2 CORDOBA (CÓRDOBA)",
        muni: "Córdoba",
      },
    });

    expect(rows).toContainEqual({
      label: "Referencia catastral",
      value: "6250102UG4965S",
    });
    expect(rows).toContainEqual({
      label: "Dirección asociada",
      value: "CL PLATA 2 CORDOBA (CÓRDOBA)",
    });
    expect(rows).toContainEqual({ label: "Municipio", value: "Córdoba" });
    expect(rows).not.toContainEqual({
      label: "Referencia catastral",
      value: "CL PLATA 2 CORDOBA (CÓRDOBA)",
    });
  });
});

describe("search panel", () => {
  it("registers click and hover handlers only on the result layers", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, MEDICIONES);
    const on = vi.fn();
    const map = {
      on,
      isStyleLoaded: () => true,
      getCanvas: () => ({ style: {} }),
      getSource: vi.fn(() => ({ setData: vi.fn() })),
      getLayer: vi.fn(() => ({})),
      addSource: vi.fn(),
      addLayer: vi.fn(),
    } as unknown as MapLibreMap;

    const controller = setupViewerSearch(root, map);
    const layerCalls = on.mock.calls.map(([type, layer]) => [type, layer]);

    expect(layerCalls).toContainEqual(["click", "geosearch-fill"]);
    expect(layerCalls).toContainEqual(["click", "geosearch-line"]);
    expect(layerCalls).toContainEqual(["click", "geosearch-point"]);
    expect(layerCalls).toContainEqual(["mouseenter", "geosearch-point"]);
    expect(layerCalls).toContainEqual(["mouseleave", "geosearch-point"]);
    expect(layerCalls.some(([, layer]) => layer === "geosearch-query")).toBe(false);

    controller.close();
    root.remove();
  });

  it("opens from the toolbar, focuses the field and closes with Escape", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, MEDICIONES);
    const controller = setupViewerSearch(root, createFakeMap());

    const toggle = root.querySelector<HTMLButtonElement>("#viewer-search-toggle");
    const panel = root.querySelector<HTMLElement>("#viewer-search-panel");
    const input = root.querySelector<HTMLInputElement>("#viewer-search-input");

    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    toggle?.click();

    expect(panel?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(input);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);

    controller.close();
    root.remove();
  });

  it("opens help on demand and keeps the panel open when closing it", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, MEDICIONES);
    const controller = setupViewerSearch(root, createFakeMap());

    const toggle = root.querySelector<HTMLButtonElement>("#viewer-search-toggle");
    const panel = root.querySelector<HTMLElement>("#viewer-search-panel");
    const helpToggle = root.querySelector<HTMLButtonElement>(
      "#viewer-search-help-toggle",
    );
    const help = root.querySelector<HTMLElement>("#viewer-search-help");

    toggle?.click();
    expect(help?.hidden).toBe(true);
    expect(helpToggle?.getAttribute("aria-expanded")).toBe("false");

    helpToggle?.click();
    expect(help?.hidden).toBe(false);
    expect(helpToggle?.getAttribute("aria-expanded")).toBe("true");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(help?.hidden).toBe(true);
    expect(panel?.hidden).toBe(false);

    controller.close();
    root.remove();
  });
});
