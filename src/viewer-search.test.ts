import { afterEach, describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";

import { CATASTRO_SEARCH_URL } from "./catastro";
import type { GeoSearchResult } from "./geosearch";
import { renderViewerLayout } from "./viewer";
import {
  candidateSourceForQuery,
  copyToClipboard,
  createPopupHoverControl,
  createResultPopupContent,
  resultCopyText,
  resultPopupRows,
  setupViewerSearch,
} from "./viewer-search";
import { crearEstadoVisor } from "./viewer-capabilities";
import { EXPLORADOR, VISTA_AEREA } from "./viewer-test-support";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

describe("resultCopyText", () => {
  it("builds a plain-text summary with every popup value", () => {
    expect(resultCopyText(PORTAL_RESULT)).toBe(
      [
        "CALLE PLATA 2, Córdoba",
        "Portal",
        "Municipio: Córdoba",
        "Código postal: 14014",
        "Número: 2",
        "Referencia catastral: 6250102UG4965S",
        "Coordenadas: -4,750340, 37,887910",
      ].join("\n"),
    );
  });
});

describe("copyToClipboard", () => {
  it("uses the Clipboard API when available", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    await expect(copyToClipboard("dato copiado")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("dato copiado");

    Reflect.deleteProperty(navigator, "clipboard");
  });
});

describe("createResultPopupContent", () => {
  it("includes copy and Catastro actions with the parcel URL", () => {
    const parts = createResultPopupContent(PORTAL_RESULT);

    expect(parts.element.textContent).toContain("CALLE PLATA 2, Córdoba");
    expect(parts.element.textContent).toContain("6250102UG4965S");
    expect(parts.copyButton.getAttribute("aria-label")).toBe(
      "Copiar datos del resultado",
    );
    expect(parts.catastroLink.hidden).toBe(false);
    const href = new URL(parts.catastroLink.href);
    expect(href.pathname).toContain("OVCListaBienes.aspx");
    expect(href.searchParams.get("RC1")).toBe("6250102");
    expect(href.searchParams.get("RC2")).toBe("UG4965S");
    expect(href.searchParams.get("RCCompleta")).toBe("6250102UG4965S");
    expect(parts.catastroLink.getAttribute("aria-label")).toBe(
      "Abrir la parcela y sus inmuebles en la Sede Electrónica del Catastro",
    );
  });

  it("hides the Catastro action when the result has no reference", () => {
    const parts = createResultPopupContent({
      ...PORTAL_RESULT,
      cadastralReference: undefined,
    });

    expect(parts.catastroLink.hidden).toBe(true);
  });
});

describe("createPopupHoverControl", () => {
  it("defers the close and can be cancelled when the pointer enters the popup", () => {
    vi.useFakeTimers();
    try {
      const close = vi.fn();
      const control = createPopupHoverControl(close, 260);

      control.schedule();
      vi.advanceTimersByTime(200);
      expect(close).not.toHaveBeenCalled();

      control.cancel();
      vi.advanceTimersByTime(200);
      expect(close).not.toHaveBeenCalled();

      control.schedule();
      vi.advanceTimersByTime(259);
      expect(close).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Catastro actions", () => {
  it("renders a copy button and hides the Catastro link without a reference", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);

    const copy = root.querySelector<HTMLButtonElement>(
      "#viewer-search-selected-copy-action",
    );
    const link = root.querySelector<HTMLAnchorElement>(
      "#viewer-search-selected-catastro",
    );

    expect(copy?.getAttribute("aria-label")).toBe("Copiar datos del resultado");
    expect(link?.hidden).toBe(true);
    expect(link?.href).toBe(CATASTRO_SEARCH_URL);

    root.remove();
  });

  it("sets the parcel URL when a result with a reference is selected", async () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/candidates")) {
        return new Response(
          JSON.stringify([
            {
              id: "01.14.MUN_140210037585",
              type: "portal",
              address: "CALLE PLATA 2, Córdoba",
              muni: "Córdoba",
              muniCode: "14021",
              refCatastral: "6250102UG4965S",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/find")) {
        return new Response(
          JSON.stringify({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  id: "01.14.MUN_140210037585",
                  type: "portal",
                  muniCode: "14021",
                  refCatastral: "6250102UG4965S",
                },
                geometry: {
                  type: "Point",
                  coordinates: [-4.7503, 37.8879],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        );
      }
      throw new Error(`Petición inesperada: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const map = {
      on: vi.fn(),
      isStyleLoaded: () => true,
      getCanvas: () => ({ style: {} }),
      getSource: vi.fn(() => undefined),
      getLayer: vi.fn(() => undefined),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      easeTo: vi.fn(),
      fitBounds: vi.fn(),
      getZoom: () => 16,
    } as unknown as MapLibreMap;

    const onResultChange = vi.fn();
    const controller = setupViewerSearch(root, map, {
      onResultChange,
    });
    const input = root.querySelector<HTMLInputElement>("#viewer-search-input");
    expect(input).not.toBeNull();
    if (!input) return;

    input.value = "calle plata 2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 340));

    const option = root.querySelector<HTMLButtonElement>("#viewer-search-option-0");
    expect(option).not.toBeNull();
    option?.click();
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(onResultChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ cadastralReference: "6250102UG4965S" }),
    );

    const link = root.querySelector<HTMLAnchorElement>(
      "#viewer-search-selected-catastro",
    );
    expect(link?.hidden).toBe(false);
    const href = new URL(link?.href ?? "");
    expect(href.pathname).toContain("OVCListaBienes.aspx");
    expect(href.searchParams.get("RC1")).toBe("6250102");
    expect(href.searchParams.get("RC2")).toBe("UG4965S");
    expect(href.searchParams.get("RCCompleta")).toBe("6250102UG4965S");
    expect(href.searchParams.get("pest")).toBe("rc");
    expect(href.searchParams.get("tipoCarto")).toBe("nuevo");

    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(onResultChange).toHaveBeenLastCalledWith(null);

    controller.close();
    root.remove();
  });
});

describe("búsqueda limitada a una cobertura", () => {
  async function buscar(cobertura: [number, number, number, number]) {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "3d" }), VISTA_AEREA);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/candidates")) {
          return new Response(
            JSON.stringify([
              {
                id: "01.14.MUN_140210037585",
                type: "portal",
                address: "CALLE PLATA 2, Córdoba",
                muni: "Córdoba",
                muniCode: "14021",
              },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  id: "01.14.MUN_140210037585",
                  type: "portal",
                  muniCode: "14021",
                },
                geometry: { type: "Point", coordinates: [-4.7503, 37.8879] },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        );
      }),
    );
    const easeTo = vi.fn();
    const map = {
      on: vi.fn(),
      isStyleLoaded: () => true,
      getCanvas: () => ({ style: {} }),
      getSource: vi.fn(() => undefined),
      getLayer: vi.fn(() => undefined),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      easeTo,
      fitBounds: vi.fn(),
      getZoom: () => 16,
    } as unknown as MapLibreMap;
    const onResultChange = vi.fn();
    const onFuera = vi.fn();
    const controller = setupViewerSearch(root, map, {
      cobertura,
      onResultChange,
      onFueraDeCobertura: onFuera,
    });
    const input = root.querySelector<HTMLInputElement>("#viewer-search-input");
    if (!input) throw new Error("Falta el campo de búsqueda.");
    input.value = "calle plata 2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 340));
    root.querySelector<HTMLButtonElement>("#viewer-search-option-0")?.click();
    await new Promise((resolve) => setTimeout(resolve, 40));
    return { root, controller, easeTo, onResultChange, onFuera };
  }

  it("anuncia un resultado fuera de la cobertura, va al punto más cercano y no lo marca", async () => {
    const { root, controller, easeTo, onResultChange, onFuera } = await buscar([
      -4.8, 37.9, -4.79, 37.91,
    ]);

    expect(onFuera).toHaveBeenCalledTimes(1);
    expect(document.activeElement?.id).toBe("viewer-search-toggle");
    expect(onFuera.mock.calls[0]?.[0]).toContain("fuera de la zona 3D disponible");
    expect(easeTo).toHaveBeenCalledWith(
      expect.objectContaining({ center: [-4.79, 37.9] }),
    );
    expect(onResultChange).not.toHaveBeenCalledWith(
      expect.objectContaining({ label: "CALLE PLATA 2, Córdoba" }),
    );
    expect(root.querySelector<HTMLElement>("#viewer-search-selected")?.hidden).toBe(
      true,
    );
    expect(root.querySelector("#viewer-search-status")?.textContent).toContain(
      "fuera de la zona 3D disponible",
    );

    controller.close();
    root.remove();
  });

  it("localiza con normalidad un resultado dentro de la cobertura", async () => {
    const { root, controller, onResultChange, onFuera } = await buscar([
      -4.867, 37.8289, -4.7149, 37.943,
    ]);

    expect(onFuera).not.toHaveBeenCalled();
    expect(document.activeElement?.id).toBe("viewer-search-toggle");
    expect(onResultChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ label: "CALLE PLATA 2, Córdoba" }),
    );
    expect(root.querySelector<HTMLElement>("#viewer-search-selected")?.hidden).toBe(
      false,
    );

    controller.close();
    root.remove();
  });
});

describe("Intro en el buscador", () => {
  const candidato = (n: number) => ({
    id: `01.14.MUN_${n}`,
    type: "portal",
    address: `CALLE PLATA ${n}, Córdoba`,
    muni: "Córdoba",
    muniCode: "14021",
  });

  function montarBuscador(candidatos: unknown[], detalle = 200) {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    const fetchMock = vi.fn(async (entrada: RequestInfo | URL) =>
      String(entrada).includes("/candidates")
        ? new Response(JSON.stringify(candidatos), { status: 200 })
        : new Response("{}", { status: detalle }),
    );
    vi.stubGlobal("fetch", fetchMock);
    setupViewerSearch(root, createFakeMap());
    root.querySelector<HTMLButtonElement>("#viewer-search-toggle")!.click();
    const input = root.querySelector<HTMLInputElement>("#viewer-search-input")!;
    const escribir = (texto: string): void => {
      input.value = texto;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const intro = (): KeyboardEvent => {
      const evento = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(evento);
      return evento;
    };
    const estado = (): string =>
      root.querySelector("#viewer-search-status")?.textContent ?? "";
    return { root, input, escribir, intro, estado, fetchMock };
  }

  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("el formulario nunca se envía, que recargaría la página", () => {
    const { root } = montarBuscador([]);
    const envio = new Event("submit", { bubbles: true, cancelable: true });
    root.querySelector(".viewer-search-form")!.dispatchEvent(envio);
    expect(envio.defaultPrevented).toBe(true);
  });

  it("con el campo vacío o corto explica qué falta sin consultar", () => {
    const { escribir, intro, estado, fetchMock } = montarBuscador([]);
    expect(intro().defaultPrevented).toBe(true);
    expect(estado()).toContain("Escribe una dirección");
    escribir("ca");
    expect(intro().defaultPrevented).toBe(true);
    expect(estado()).toContain("tres caracteres");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("consulta al momento y, con varias sugerencias, pide elegir una", async () => {
    const { root, escribir, intro, estado, fetchMock } = montarBuscador([
      candidato(1),
      candidato(2),
    ]);
    escribir("calle plata");
    intro();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(estado()).toContain("2 sugerencias"));
    intro();
    expect(estado()).toContain("Elige una con las flechas");
    expect(root.querySelector<HTMLElement>("#viewer-search-results")!.hidden).toBe(
      false,
    );
    await new Promise((resolve) => setTimeout(resolve, 340));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("no localiza una sugerencia obtenida con un texto anterior", async () => {
    const { escribir, intro, estado, fetchMock } = montarBuscador([
      candidato(1),
      candidato(2),
    ]);
    escribir("calle plata");
    intro();
    await vi.waitFor(() => expect(estado()).toContain("2 sugerencias"));
    escribir("calle oro");
    intro();
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/candidates.*oro/);
  });

  it("si falla la sugerencia elegida, el foco queda en el campo", async () => {
    const { root, input, escribir, intro, estado } = montarBuscador(
      [candidato(1), candidato(2)],
      500,
    );
    escribir("calle plata");
    intro();
    await vi.waitFor(() => expect(estado()).toContain("2 sugerencias"));
    const opcion = root.querySelector<HTMLButtonElement>("#viewer-search-option-0")!;
    opcion.focus();
    opcion.click();
    await vi.waitFor(() => expect(estado()).not.toContain("Resolviendo"));
    expect(estado()).not.toContain("localizado");
    expect(document.activeElement).toBe(input);
  });

  it("«Quitar resultado» lleva el foco al botón Buscar", () => {
    const { root } = montarBuscador([]);
    const quitar = root.querySelector<HTMLButtonElement>(
      "#viewer-search-result-clear",
    )!;
    root.querySelector<HTMLElement>("#viewer-search-selected")!.hidden = false;
    quitar.focus();
    quitar.click();
    expect(document.activeElement?.id).toBe("viewer-search-toggle");
  });
});

describe("search panel", () => {
  it("registers click and hover handlers only on the result layers", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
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
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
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
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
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
