import { Map as MapLibreMap, NavigationControl, ScaleControl } from "maplibre-gl";
import type { MapboxOverlay } from "@deck.gl/mapbox";
import type { Tile3DLayer } from "@deck.gl/geo-layers";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import { PNOA_TILESET_URL, PNOA_WMS_URL } from "./viewer-sources";

export function renderViewerLayout(root: HTMLElement): HTMLDivElement {
  root.innerHTML = `
    <main class="viewer-shell">
      <header class="viewer-header">
        <a class="viewer-brand" href="./">Qurtuba Geohub</a>
        <a class="viewer-home-link" href="./">Volver a la portada</a>
      </header>
      <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
        <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
        <aside class="viewer-panel" aria-label="Controles del visor">
          <p class="viewer-eyebrow">Córdoba · Andalucía</p>
          <div class="viewer-panel-heading">
            <h1>Explora la ciudad</h1>
            <div class="view-switch" role="group" aria-label="Modo de visualización">
              <button type="button" class="view-button" data-view="2d" aria-pressed="true">2D</button>
              <button type="button" class="view-button" data-view="3d" aria-pressed="false">3D</button>
            </div>
          </div>
          <p class="viewer-status" id="viewer-status" role="status" aria-live="polite">
            Cargando ortofotografía PNOA…
          </p>
          <p class="viewer-hint">Arrastra para desplazarte; usa la rueda para acercar o alejar.</p>
          <div class="viewer-credits">
            <span>Ortofotografía PNOA · <a href="https://www.ign.es/wms-inspire/pnoa-ma" target="_blank" rel="noreferrer">IGN</a> · CC BY 4.0 <a href="https://www.scne.es/" target="_blank" rel="noreferrer">SCNE</a></span>
            <span><a href="${PNOA_TILESET_URL}" target="_blank" rel="noreferrer">Teselas 3D PNOA · IDEE</a></span>
          </div>
        </aside>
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

  let overlay: MapboxOverlay | undefined;
  let pnoaLayer: Tile3DLayer<unknown> | undefined;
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
      overlay?.setProps({ layers: [] });
      map.easeTo({ pitch: 0, bearing: 0, zoom: 12.5 });
      status.textContent = "Ortofotografía PNOA · vista 2D.";
      return;
    }

    status.textContent = "Cargando teselas 3D PNOA…";
    map.easeTo({ pitch: 55, bearing: -18, zoom: 15.5 });
    try {
      const { createPnoa3DLayer, createPnoa3DOverlay } = await import("./viewer-3d");
      if (activeView !== "3d") {
        return;
      }
      overlay ??= createPnoa3DOverlay();
      pnoaLayer ??= createPnoa3DLayer(status, () => activeView === "3d");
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
