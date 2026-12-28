import type { Map as MapLibreMap } from "maplibre-gl";
import { renderPanelHead } from "./panel-close";
import { IGN_BASE_WMTS_URL, OSM_TILES_URL, PNOA_WMS_URL } from "./viewer-sources";

export const BASEMAP_IDS = ["pnoa", "osm", "ign-base"] as const;
export type BasemapId = (typeof BASEMAP_IDS)[number];

export const DEFAULT_BASEMAP_ID: BasemapId = "pnoa";
export const BASEMAP_SOURCE_ID = "base-map";
export const BASEMAP_LAYER_ID = "base-map";

export type BasemapSource = {
  type: "raster";
  tiles: string[];
  tileSize: number;
  attribution: string;
  maxzoom?: number;
};

export type BasemapDefinition = {
  id: BasemapId;
  name: string;
  description: string;
  source: BasemapSource;
};

export const BASEMAPS: readonly BasemapDefinition[] = [
  {
    id: "pnoa",
    name: "Ortofoto PNOA",
    description: "Imagen aérea del IGN",
    source: {
      type: "raster",
      tiles: [PNOA_WMS_URL],
      tileSize: 256,
      attribution:
        '<a href="https://www.ign.es/wms-inspire/pnoa-ma" target="_blank" rel="noopener noreferrer">PNOA · IGN</a> · CC BY 4.0 <a href="https://www.scne.es/" target="_blank" rel="noopener noreferrer">SCNE</a>',
    },
  },
  {
    id: "osm",
    name: "OpenStreetMap",
    description: "Calles y lugares",
    source: {
      type: "raster",
      tiles: [OSM_TILES_URL],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> · ODbL 1.0',
    },
  },
  {
    id: "ign-base",
    name: "Mapa Base IGN",
    description: "Cartografía oficial del IGN/CNIG",
    source: {
      type: "raster",
      tiles: [IGN_BASE_WMTS_URL],
      tileSize: 256,
      maxzoom: 20,
      attribution:
        '<a href="https://www.ign.es/wmts/ign-base" target="_blank" rel="noopener noreferrer">Mapa Base · IGN/CNIG</a> · CC BY 4.0',
    },
  },
] as const;

export function isBasemapId(value: string | undefined | null): value is BasemapId {
  return (BASEMAP_IDS as readonly string[]).includes(value ?? "");
}

export function getBasemap(id: BasemapId): BasemapDefinition {
  const basemap = BASEMAPS.find((candidate) => candidate.id === id);
  if (!basemap) {
    throw new Error(`Mapa base desconocido: ${id}`);
  }
  return basemap;
}

export function getBasemapSource(id: BasemapId = DEFAULT_BASEMAP_ID): BasemapSource {
  const source = getBasemap(id).source;
  return { ...source, tiles: [...source.tiles] };
}

export type BasemapMap = Pick<
  MapLibreMap,
  | "getStyle"
  | "getLayer"
  | "getSource"
  | "removeLayer"
  | "removeSource"
  | "addSource"
  | "addLayer"
>;

/**
 * Sustituye la capa ráster base conservando la cámara y el resto de capas.
 * La nueva capa se inserta antes de la primera capa no base para quedar
 * siempre por debajo de búsqueda, mediciones y demás overlays.
 */
export function applyBasemap(map: BasemapMap, id: BasemapId): BasemapDefinition {
  const basemap = getBasemap(id);
  const layers = map.getStyle()?.layers ?? [];
  const firstOverlay = layers.find((layer) => layer.id !== BASEMAP_LAYER_ID);

  if (map.getLayer(BASEMAP_LAYER_ID)) {
    map.removeLayer(BASEMAP_LAYER_ID);
  }
  if (map.getSource(BASEMAP_SOURCE_ID)) {
    map.removeSource(BASEMAP_SOURCE_ID);
  }

  map.addSource(BASEMAP_SOURCE_ID, getBasemapSource(id));
  map.addLayer(
    {
      id: BASEMAP_LAYER_ID,
      type: "raster",
      source: BASEMAP_SOURCE_ID,
    },
    firstOverlay?.id,
  );

  return basemap;
}

const BASEMAP_ICON =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/></svg>';

export function renderBasemapToggle(): string {
  return `<button type="button" class="tool-button basemap-toggle" id="basemap-toggle" aria-expanded="false" aria-controls="basemap-panel" aria-label="Elegir mapa base" title="Mapa base">${BASEMAP_ICON}<span class="tool-label">Mapa base</span></button>`;
}

export function renderBasemapPanel(selected: BasemapId = DEFAULT_BASEMAP_ID): string {
  return `
    <section class="basemap-panel" id="basemap-panel" role="group" aria-label="Mapa base" hidden>
      ${renderPanelHead("Elige el mapa base", "basemap-panel", "el selector de mapa base")}
      <div class="basemap-options">
        ${BASEMAPS.map(
          (basemap) => `
          <button type="button" class="basemap-option" data-basemap="${basemap.id}" aria-pressed="${basemap.id === selected}">
            <span class="basemap-option-name">${basemap.name}</span>
            <span class="basemap-option-detail">${basemap.description}</span>
          </button>`,
        ).join("")}
      </div>
    </section>
  `;
}

export type BasemapSelectorOptions = {
  initial?: BasemapId;
  onOpen?: () => void;
  onSelect?: (id: BasemapId) => void;
};

export type BasemapSelector = {
  close: (returnFocus?: boolean) => void;
  isOpen: () => boolean;
  getSelected: () => BasemapId;
  setSelected: (id: BasemapId) => void;
};

export function setupBasemapSelector(
  root: HTMLElement,
  options: BasemapSelectorOptions = {},
): BasemapSelector {
  const toggle = root.querySelector<HTMLButtonElement>("#basemap-toggle");
  const panel = root.querySelector<HTMLElement>("#basemap-panel");
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-basemap]"),
  );
  let selected: BasemapId = options.initial ?? DEFAULT_BASEMAP_ID;
  let openState = false;

  const syncSelected = (): void => {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.basemap === selected));
    }
    toggle?.setAttribute("title", `Mapa base: ${getBasemap(selected).name}`);
  };

  const setOpen = (open: boolean, returnFocus = false): void => {
    openState = open;
    if (panel) {
      panel.hidden = !open;
    }
    toggle?.setAttribute("aria-expanded", String(open));
    if (!open && returnFocus) {
      toggle?.focus();
    }
  };

  const close = (returnFocus = false): void => {
    setOpen(false, returnFocus);
  };

  if (toggle && panel) {
    toggle.addEventListener("click", () => {
      if (openState) {
        setOpen(false, true);
        return;
      }
      options.onOpen?.();
      setOpen(true);
    });

    panel.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const button = target.closest<HTMLButtonElement>("[data-basemap]");
      const id = button?.dataset.basemap;
      if (!button || !isBasemapId(id)) {
        return;
      }
      selected = id;
      syncSelected();
      options.onSelect?.(id);
      setOpen(false, true);
    });

    root.addEventListener("click", (event) => {
      if (!openState) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (panel.contains(target) || toggle.contains(target)) {
        return;
      }
      setOpen(false, false);
    });

    document.addEventListener("keydown", (event) => {
      if (!openState || !root.isConnected || event.key !== "Escape") {
        return;
      }
      event.stopImmediatePropagation();
      setOpen(false, true);
    });
  }

  syncSelected();

  return {
    close,
    isOpen: () => openState,
    getSelected: () => selected,
    setSelected: (id: BasemapId): void => {
      selected = id;
      syncSelected();
    },
  };
}
