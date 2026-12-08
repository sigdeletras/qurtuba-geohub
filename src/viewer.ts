import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  ScaleControl,
} from "maplibre-gl";
import type { MapboxOverlay } from "@deck.gl/mapbox";
import type { Tile3DLayer } from "@deck.gl/geo-layers";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import { PNOA_TILESET_URL, PNOA_WMS_URL } from "./viewer-sources";
import { createMeasurementTools } from "./viewer-measurements-2d";

type ViewerToolView = "2d" | "3d";
type ViewerToolId = "coordinate" | "distance" | "line" | "polygon" | "pnoa-coordinate";

type ViewerToolDefinition = {
  id: ViewerToolId;
  view: ViewerToolView;
  label: string;
  accessibleLabel: string;
};

const TOOL_ICONS: Record<ViewerToolId, string> = {
  coordinate:
    '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  distance:
    '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="m7.5 16.5 9-9"/></svg>',
  line: '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18 9 9l6 5 6-8"/><circle cx="3" cy="18" r="1.5"/><circle cx="21" cy="6" r="1.5"/></svg>',
  polygon:
    '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8 11 4l8 3-2 10-9 2z"/></svg>',
  "pnoa-coordinate":
    '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>',
};

const VIEWER_TOOLS: ViewerToolDefinition[] = [
  {
    id: "coordinate",
    view: "2d",
    label: "Coord.",
    accessibleLabel: "Consultar coordenadas",
  },
  {
    id: "distance",
    view: "2d",
    label: "Dist.",
    accessibleLabel: "Medir distancia",
  },
  {
    id: "line",
    view: "2d",
    label: "Long.",
    accessibleLabel: "Medir longitud",
  },
  {
    id: "polygon",
    view: "2d",
    label: "Área",
    accessibleLabel: "Medir área",
  },
  {
    id: "pnoa-coordinate",
    view: "3d",
    label: "Consulta",
    accessibleLabel: "Consultar coordenadas PNOA 3D",
  },
];

function renderToolButton(tool: ViewerToolDefinition): string {
  const content = `${TOOL_ICONS[tool.id]}<span class="tool-label">${tool.label}</span>`;
  if (tool.view === "2d") {
    return `<button type="button" class="tool-button" data-measure-mode="${tool.id}" aria-pressed="false" aria-label="${tool.accessibleLabel}" title="${tool.label}">${content}</button>`;
  }
  return `<button type="button" class="tool-button" id="pnoa-coordinate-toggle" aria-expanded="false" aria-controls="pnoa-coordinate-context" aria-label="${tool.accessibleLabel}" title="${tool.label}">${content}</button>`;
}

function renderToolGroup(view: ViewerToolView): string {
  return VIEWER_TOOLS.filter((tool) => tool.view === view)
    .map(renderToolButton)
    .join("");
}

export function renderViewerLayout(root: HTMLElement): HTMLDivElement {
  root.innerHTML = `
    <main class="viewer-shell">
      <header class="viewer-header">
        <a class="viewer-brand" href="./">Qurtuba Geohub</a>
        <a class="viewer-home-link" href="./">Volver a la portada</a>
      </header>
      <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
        <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
        <div class="viewer-tools">
          <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
            <div class="view-switch" role="group" aria-label="Modo de visualización">
              <button type="button" class="view-button" data-view="2d" aria-pressed="true">2D</button>
              <button type="button" class="view-button" data-view="3d" aria-pressed="false">3D</button>
            </div>
            <div class="toolbar-tools" id="measurement-tools-2d" role="group" aria-label="Medición 2D">
              ${renderToolGroup("2d")}
            </div>
            <div class="toolbar-tools" id="pnoa-coordinate-tools-3d" role="group" aria-label="Consulta PNOA 3D" hidden>
              ${renderToolGroup("3d")}
            </div>
          </div>
          <div class="viewer-tool-context">
            <div class="tool-context" id="measurement-context" hidden>
              <div class="tool-actions" role="group" aria-label="Acciones de medición 2D">
                <button type="button" data-measure-action="finish" disabled>Terminar</button>
                <button type="button" data-measure-action="undo" disabled>Deshacer</button>
                <button type="button" data-measure-action="cancel">Cancelar</button>
                <button type="button" data-measure-action="clear">Limpiar</button>
              </div>
              <div class="tool-copy">
                <button type="button" data-measure-action="copy" disabled>Copiar coord.</button>
              </div>
              <p class="tool-result" id="measurement-result" role="status" aria-live="polite">Selecciona una herramienta para empezar.</p>
            </div>
            <div class="tool-context" id="pnoa-coordinate-context" hidden>
              <div class="tool-actions tool-actions-3d" role="group" aria-label="Acciones de consulta PNOA 3D">
                <button type="button" data-pnoa-action="copy" disabled>Copiar</button>
                <button type="button" data-pnoa-action="clear">Limpiar</button>
              </div>
              <p class="tool-result" id="pnoa-coordinate-result" role="status" aria-live="polite">Haz clic en el terreno 3D para consultar una intersección.</p>
            </div>
          </div>
          <p class="viewer-status visually-hidden" id="viewer-status" role="status" aria-live="polite">
            Cargando ortofotografía PNOA…
          </p>
        </div>
      </section>
    </main>
  `;

  const mapContainer = root.querySelector<HTMLDivElement>("#cordoba-map");
  if (!mapContainer) {
    throw new Error("No se encontró el contenedor del mapa.");
  }

  return mapContainer;
}

export function renderViewer(root: HTMLElement): void {
  const mapContainer = renderViewerLayout(root);
  const status = root.querySelector<HTMLElement>("#viewer-status");
  const modeButtons = root.querySelectorAll<HTMLButtonElement>(".view-button");

  if (!status || modeButtons.length !== 2) {
    throw new Error("No se encontraron los controles esperados del visor.");
  }

  const map = new MapLibreMap({
    container: mapContainer,
    center: [-4.7794, 37.8882],
    zoom: 12.5,
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        "pnoa-ortho": {
          type: "raster",
          tiles: [PNOA_WMS_URL],
          tileSize: 256,
          attribution:
            '<a href="https://www.ign.es/wms-inspire/pnoa-ma">PNOA · IGN</a> · CC BY 4.0 <a href="https://www.scne.es/">SCNE</a>',
        },
      },
      layers: [
        {
          id: "pnoa-ortho",
          type: "raster",
          source: "pnoa-ortho",
        },
      ],
    },
  });

  map.addControl(new NavigationControl({ visualizePitch: true }));
  map.addControl(new ScaleControl({ unit: "metric" }));
  map.addControl(
    new AttributionControl({
      compact: true,
      customAttribution: `<a href="${PNOA_TILESET_URL}" target="_blank" rel="noreferrer">Teselas 3D PNOA · IDEE</a>`,
    }),
  );

  const measurementTools = createMeasurementTools(map, root);
  let overlay: MapboxOverlay | undefined;
  let pnoaLayer: Tile3DLayer<unknown> | undefined;
  let pnoaCoordinateTools:
    | {
        setEnabled: (enabled: boolean) => void;
        showCoordinate: (coordinate: unknown) => void;
        clearNoIntersection: () => void;
      }
    | undefined;
  let activeView: "2d" | "3d" = "2d";

  map.on("load", () => {
    status.textContent = "Ortofotografía PNOA cargada. Vista 2D.";
  });
  map.on("error", ({ error }) => {
    console.error("Error al cargar los recursos geográficos del visor.", error);
    status.textContent =
      "No se pudieron cargar los recursos del mapa. Comprueba la conexión o el servicio PNOA.";
  });

  const setView = async (view: "2d" | "3d"): Promise<void> => {
    activeView = view;
    const is3d = view === "3d";
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    }

    if (!is3d) {
      measurementTools.setEnabled(true);
      pnoaCoordinateTools?.setEnabled(false);
      overlay?.setProps({ layers: [] });
      map.easeTo({ pitch: 0, bearing: 0, zoom: 12.5 });
      status.textContent = "Ortofotografía PNOA · vista 2D.";
      return;
    }

    measurementTools.setEnabled(false);
    if (!pnoaCoordinateTools) {
      const { createPnoa3DCoordinateTools } = await import("./viewer-3d");
      if (activeView !== "3d") {
        return;
      }
      pnoaCoordinateTools = createPnoa3DCoordinateTools(root);
    }
    pnoaCoordinateTools.setEnabled(true);
    status.textContent = "Cargando teselas 3D PNOA…";
    map.easeTo({ pitch: 55, bearing: -18, zoom: 15.5 });
    try {
      const { createPnoa3DLayer, createPnoa3DOverlay } = await import("./viewer-3d");
      if (activeView !== "3d") {
        return;
      }
      overlay ??= createPnoa3DOverlay();
      pnoaLayer ??= createPnoa3DLayer(
        status,
        () => activeView === "3d",
        (coordinate) => pnoaCoordinateTools?.showCoordinate(coordinate),
        () => pnoaCoordinateTools?.clearNoIntersection(),
      );
      if (!map.hasControl(overlay)) {
        map.addControl(overlay);
      }
      overlay.setProps({ layers: [pnoaLayer] });
    } catch (error) {
      console.error("No se pudo iniciar la vista 3D del visor.", error);
      if (activeView === "3d") {
        status.textContent =
          "No se pudo iniciar la vista 3D. La vista 2D sigue disponible.";
      }
    }
  };

  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      if (view === "2d" || view === "3d") {
        void setView(view);
      }
    });
  }
}
