import { describe, expect, it, vi } from "vitest";
import { crearEstadoVisor } from "./viewer-capabilities";
import {
  BASEMAPS,
  BASEMAP_LAYER_ID,
  BASEMAP_SOURCE_ID,
  DEFAULT_BASEMAP_ID,
  applyBasemap,
  getBasemap,
  getBasemapSource,
  setupBasemapSelector,
  type BasemapId,
  type BasemapMap,
  type BasemapSelector,
} from "./viewer-basemaps";
import { renderViewerLayout, setupToolMenus } from "./viewer";
import { EXPLORADOR } from "./viewer-test-support";

function createFakeMap() {
  const layers: Array<{ id: string }> = [
    { id: BASEMAP_LAYER_ID },
    { id: "geosearch-points" },
    { id: "measure-points" },
  ];
  const sources: Record<string, unknown> = {
    [BASEMAP_SOURCE_ID]: {
      type: "raster",
      tiles: ["pnoa"],
      tileSize: 256,
      attribution: "PNOA",
    },
  };
  const calls: string[] = [];
  const map = {
    getStyle: () => ({ version: 8, sources: {}, layers: [...layers] }),
    getLayer: (id: string) => layers.find((layer) => layer.id === id),
    getSource: (id: string) => sources[id],
    removeLayer: (id: string) => {
      calls.push(`removeLayer:${id}`);
      const index = layers.findIndex((layer) => layer.id === id);
      if (index >= 0) {
        layers.splice(index, 1);
      }
    },
    removeSource: (id: string) => {
      calls.push(`removeSource:${id}`);
      delete sources[id];
    },
    addSource: (id: string, source: unknown) => {
      calls.push(`addSource:${id}`);
      sources[id] = source;
    },
    addLayer: (layer: { id: string }, beforeId?: string) => {
      calls.push(`addLayer:${layer.id}:${beforeId ?? "end"}`);
      if (beforeId) {
        const index = layers.findIndex((item) => item.id === beforeId);
        layers.splice(index >= 0 ? index : layers.length, 0, { id: layer.id });
      } else {
        layers.push({ id: layer.id });
      }
    },
  } as unknown as BasemapMap;

  return { map, layers, sources, calls };
}

describe("definiciones de mapas base", () => {
  it("ofrece PNOA, OpenStreetMap y Mapa Base IGN/CNIG con PNOA por defecto", () => {
    expect(DEFAULT_BASEMAP_ID).toBe("pnoa");
    expect(BASEMAPS.map((basemap) => basemap.id)).toEqual(["pnoa", "osm", "ign-base"]);
    expect(getBasemap("pnoa").source.tiles[0]).toContain(
      "wms-inspire/pnoa-ma?SERVICE=WMS",
    );
    expect(getBasemap("osm").source.tiles).toEqual([
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    ]);
    const ign = getBasemap("ign-base");
    expect(ign.source.tiles[0]).toContain("/wmts/ign-base?");
    expect(ign.source.tiles[0]).toContain("LAYER=IGNBaseTodo");
    expect(ign.source.tiles[0]).toContain("TILEMATRIXSET=GoogleMapsCompatible");
  });

  it("declara atribuciones y licencias de cada fuente", () => {
    expect(getBasemap("pnoa").source.attribution).toContain("PNOA · IGN");
    expect(getBasemap("pnoa").source.attribution).toContain("CC BY 4.0");
    expect(getBasemap("pnoa").source.attribution).toContain("SCNE");

    const osm = getBasemap("osm").source.attribution;
    expect(osm).toContain("OpenStreetMap contributors");
    expect(osm).toContain("https://www.openstreetmap.org/copyright");
    expect(osm).toContain("ODbL 1.0");

    const ign = getBasemap("ign-base").source.attribution;
    expect(ign).toContain("Mapa Base · IGN/CNIG");
    expect(ign).toContain("CC BY 4.0");
  });

  it("devuelve una copia de la fuente y rechaza identificadores desconocidos", () => {
    const source = getBasemapSource("osm");
    source.tiles.push("mutada");

    expect(getBasemapSource("osm").tiles).toHaveLength(1);
    expect(() => getBasemap("desconocido" as BasemapId)).toThrow(
      "Mapa base desconocido",
    );
  });
});

describe("applyBasemap", () => {
  it("sustituye la fuente base manteniéndola bajo las capas superpuestas", () => {
    const { map, layers, sources, calls } = createFakeMap();

    const result = applyBasemap(map, "osm");

    expect(result.id).toBe("osm");
    expect(calls.slice(0, 4)).toEqual([
      `removeLayer:${BASEMAP_LAYER_ID}`,
      `removeSource:${BASEMAP_SOURCE_ID}`,
      `addSource:${BASEMAP_SOURCE_ID}`,
      `addLayer:${BASEMAP_LAYER_ID}:geosearch-points`,
    ]);
    expect(layers.map((layer) => layer.id)).toEqual([
      BASEMAP_LAYER_ID,
      "geosearch-points",
      "measure-points",
    ]);
    expect(sources[BASEMAP_SOURCE_ID]).toMatchObject({
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
    });
    expect(
      (sources[BASEMAP_SOURCE_ID] as { attribution: string }).attribution,
    ).toContain("OpenStreetMap contributors");
  });

  it("encadena cambios entre las tres fuentes sin alterar las capas superiores", () => {
    const { map, layers, sources } = createFakeMap();

    applyBasemap(map, "ign-base");
    applyBasemap(map, "pnoa");

    expect(layers.map((layer) => layer.id)).toEqual([
      BASEMAP_LAYER_ID,
      "geosearch-points",
      "measure-points",
    ]);
    expect(sources[BASEMAP_SOURCE_ID]).toMatchObject({
      tiles: [expect.stringContaining("wms-inspire/pnoa-ma?SERVICE=WMS")],
    });
  });

  it("añade la capa base al final si no hay otras capas", () => {
    const { map, layers, calls } = createFakeMap();
    layers.splice(0, layers.length);

    applyBasemap(map, "osm");

    expect(calls.at(-1)).toBe(`addLayer:${BASEMAP_LAYER_ID}:end`);
    expect(layers.map((layer) => layer.id)).toEqual([BASEMAP_LAYER_ID]);
  });
});

describe("setupBasemapSelector", () => {
  it("abre el panel, cambia de mapa base, actualiza aria-pressed y cierra", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    const onOpen = vi.fn();
    const onSelect = vi.fn();
    const selector = setupBasemapSelector(root, { onOpen, onSelect });

    const toggle = root.querySelector<HTMLButtonElement>("#basemap-toggle");
    const panel = root.querySelector<HTMLElement>("#basemap-panel");
    const pnoa = root.querySelector<HTMLButtonElement>('[data-basemap="pnoa"]');
    const osm = root.querySelector<HTMLButtonElement>('[data-basemap="osm"]');
    const ign = root.querySelector<HTMLButtonElement>('[data-basemap="ign-base"]');

    expect(toggle?.closest(".viewer-toolbar")).not.toBeNull();
    expect(toggle?.getAttribute("aria-controls")).toBe("basemap-panel");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel?.closest(".viewer-tool-stack")).not.toBeNull();
    expect(panel?.hasAttribute("hidden")).toBe(true);
    expect(pnoa?.getAttribute("aria-pressed")).toBe("true");
    expect(osm?.getAttribute("aria-pressed")).toBe("false");
    expect(ign?.getAttribute("aria-pressed")).toBe("false");

    toggle?.click();

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(panel?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");

    osm?.click();

    expect(onSelect).toHaveBeenCalledWith("osm");
    expect(selector.getSelected()).toBe("osm");
    expect(pnoa?.getAttribute("aria-pressed")).toBe("false");
    expect(osm?.getAttribute("aria-pressed")).toBe("true");
    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
    expect(toggle?.getAttribute("title")).toContain("OpenStreetMap");

    root.remove();
  });

  it("cierra con Escape devolviendo el foco y con clic exterior", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    setupBasemapSelector(root);

    const toggle = root.querySelector<HTMLButtonElement>("#basemap-toggle");
    const panel = root.querySelector<HTMLElement>("#basemap-panel");
    const outside = document.createElement("p");
    root.appendChild(outside);

    toggle?.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);

    toggle?.click();
    outside.click();

    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    root.remove();
  });

  it("se coordina con los menús de herramientas sin abrir dos paneles transitorios", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(root, crearEstadoVisor({ vista: "2d" }), EXPLORADOR);
    const coordination: { basemap?: BasemapSelector } = {};
    const toolMenus = setupToolMenus(root, {
      onOpen: () => coordination.basemap?.close(),
    });
    coordination.basemap = setupBasemapSelector(root, {
      onOpen: () => toolMenus.close(),
    });

    const basemapToggle = root.querySelector<HTMLButtonElement>("#basemap-toggle");
    const basemapPanel = root.querySelector<HTMLElement>("#basemap-panel");
    const menuToggle = root.querySelector<HTMLButtonElement>(".tool-group-toggle");
    const menuPanel = root.querySelector<HTMLElement>("#menu-mediciones");

    menuToggle?.click();
    expect(menuPanel?.hidden).toBe(false);
    expect(basemapPanel?.hidden).toBe(true);

    basemapToggle?.click();
    expect(basemapPanel?.hidden).toBe(false);
    expect(menuPanel?.hidden).toBe(true);

    menuToggle?.click();
    expect(menuPanel?.hidden).toBe(false);
    expect(basemapPanel?.hidden).toBe(true);

    root.remove();
  });
});
