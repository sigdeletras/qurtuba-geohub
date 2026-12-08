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
import {
  configEfectiva,
  construirUrlVisor,
  getAplicacionesDisponibles,
  getGruposDeAplicacion,
  getHerramientasDeAplicacion,
  getVistasDeAplicacion,
  resolverEstadoVisor,
  type Aplicacion,
  type GrupoHerramienta,
  type Herramienta,
  type Vista,
} from "./apps";
import { PNOA_TILESET_URL, PNOA_WMS_URL } from "./viewer-sources";
import { createMeasurementTools } from "./viewer-measurements-2d";

const TOOL_ICONS: Record<string, string> = {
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

type GrupoViewer = {
  id: GrupoHerramienta;
  vista: Vista;
  domId: string;
  etiqueta: string;
};

const GRUPOS_VIEWER: GrupoViewer[] = [
  {
    id: "medicion-2d",
    vista: "2d",
    domId: "measurement-tools-2d",
    etiqueta: "Medición 2D",
  },
  {
    id: "pnoa-3d",
    vista: "3d",
    domId: "pnoa-coordinate-tools-3d",
    etiqueta: "Consulta PNOA 3D",
  },
];

function renderToolButton(tool: Herramienta): string {
  const icon = TOOL_ICONS[tool.id] ?? "";
  const content = `${icon}<span class="tool-label">${tool.etiqueta}</span>`;
  if (tool.grupo === "medicion-2d") {
    return `<button type="button" class="tool-button" data-measure-mode="${tool.id}" aria-pressed="false" aria-label="${tool.nombreAccesible}" title="${tool.etiqueta}">${content}</button>`;
  }
  return `<button type="button" class="tool-button" id="pnoa-coordinate-toggle" aria-expanded="false" aria-controls="pnoa-coordinate-context" aria-label="${tool.nombreAccesible}" title="${tool.etiqueta}">${content}</button>`;
}

function renderViewerNavigation(aplicacion: Aplicacion | null): string {
  const aplicaciones = getAplicacionesDisponibles();
  const entradas = [
    `<li class="viewer-apps-item">
      <a href="./visor.html"${aplicacion === null ? ' aria-current="page"' : ""}>Explorar</a>
      <span class="viewer-apps-note">Mapa 2D y 3D</span>
    </li>`,
    ...aplicaciones.map(
      (app) => `<li class="viewer-apps-item">
        <a href="${construirUrlVisor(app, app.vistaInicial)}"${aplicacion?.id === app.id ? ' aria-current="page"' : ""}>${app.nombre}</a>
        <a class="viewer-apps-sheet" href="./ficha.html?app=${app.id}" aria-label="Ficha de ${app.nombre}">Ficha</a>
      </li>`,
    ),
  ].join("");

  return `
    <nav class="viewer-nav" aria-label="Navegación del visor">
      <details class="viewer-apps">
        <summary>Aplicaciones</summary>
        <ul class="viewer-apps-list">${entradas}</ul>
      </details>
      <a class="viewer-home-link" href="./" aria-label="Volver a la portada">Portada</a>
    </nav>
  `;
}

function renderAppBar(aplicacion: Aplicacion | null): string {
  if (!aplicacion) {
    return `
      <div class="viewer-app-bar">
        <p class="viewer-app-name"><span class="viewer-app-context">Modo</span>Explorar</p>
        <p class="viewer-app-hint">Elige una aplicación en el menú.</p>
      </div>
    `;
  }
  return `
    <div class="viewer-app-bar">
      <p class="viewer-app-name"><span class="viewer-app-context">Aplicación</span>${aplicacion.nombre}</p>
      <a class="viewer-app-sheet-link" href="./ficha.html?app=${aplicacion.id}" aria-label="Ficha de ${aplicacion.nombre}">Ficha</a>
    </div>
  `;
}

function renderViewControl(aplicacion: Aplicacion | null, vistaActiva: Vista): string {
  const vistas = aplicacion
    ? getVistasDeAplicacion(aplicacion)
    : (["2d", "3d"] as Vista[]);
  if (vistas.length === 1) {
    return `<span class="view-static">Vista ${vistas[0].toUpperCase()}</span>`;
  }
  return `
    <div class="view-switch" role="group" aria-label="Modo de visualización">
      ${vistas
        .map(
          (vista) =>
            `<button type="button" class="view-button" data-view="${vista}" aria-pressed="${vista === vistaActiva}">${vista.toUpperCase()}</button>`,
        )
        .join("")}
    </div>
  `;
}

function renderToolGroups(aplicacion: Aplicacion | null, vistaActiva: Vista): string {
  if (!aplicacion) {
    return "";
  }
  const grupos = getGruposDeAplicacion(aplicacion);
  const herramientas = getHerramientasDeAplicacion(aplicacion);
  return GRUPOS_VIEWER.filter((grupo) => grupos.includes(grupo.id))
    .map((grupo) => {
      const botones = herramientas
        .filter((herramienta) => herramienta.grupo === grupo.id)
        .map(renderToolButton)
        .join("");
      const oculto = grupo.vista === vistaActiva ? "" : " hidden";
      return `<div class="toolbar-tools" id="${grupo.domId}" role="group" aria-label="${grupo.etiqueta}"${oculto}>${botones}</div>`;
    })
    .join("");
}

function renderContextPanels(aplicacion: Aplicacion | null): string {
  if (!aplicacion) {
    return "";
  }
  const grupos = getGruposDeAplicacion(aplicacion);
  const paneles: string[] = [];

  if (grupos.includes("medicion-2d")) {
    paneles.push(`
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
    `);
  }

  if (grupos.includes("pnoa-3d")) {
    paneles.push(`
      <div class="tool-context" id="pnoa-coordinate-context" hidden>
        <div class="tool-actions tool-actions-3d" role="group" aria-label="Acciones de consulta PNOA 3D">
          <button type="button" data-pnoa-action="copy" disabled>Copiar</button>
          <button type="button" data-pnoa-action="clear">Limpiar</button>
        </div>
        <p class="tool-result" id="pnoa-coordinate-result" role="status" aria-live="polite">Haz clic en el terreno 3D para consultar una intersección.</p>
      </div>
    `);
  }

  return `<div class="viewer-tool-context">${paneles.join("")}</div>`;
}

export function renderViewerLayout(
  root: HTMLElement,
  aplicacion: Aplicacion | null = null,
  vistaActiva: Vista = aplicacion?.vistaInicial ?? "2d",
): HTMLDivElement {
  root.innerHTML = `
    <main class="viewer-shell">
      <header class="viewer-header">
        <a class="viewer-brand" href="./">Qurtuba Geohub</a>
        ${renderViewerNavigation(aplicacion)}
      </header>
      <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
        <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
        <div class="viewer-tools">
          ${renderAppBar(aplicacion)}
          <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
            ${renderViewControl(aplicacion, vistaActiva)}
            ${renderToolGroups(aplicacion, vistaActiva)}
          </div>
          ${renderContextPanels(aplicacion)}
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
  const { aplicacion, vista, mensaje } = resolverEstadoVisor(window.location.search);
  const urlNormalizada = construirUrlVisor(aplicacion, vista);
  const urlActual = `./visor.html${window.location.search}`;
  if (urlActual !== urlNormalizada) {
    window.history.replaceState(null, "", urlNormalizada);
  }

  const mapContainer = renderViewerLayout(root, aplicacion, vista);
  const status = root.querySelector<HTMLElement>("#viewer-status");
  const modeButtons = root.querySelectorAll<HTMLButtonElement>(".view-button");

  if (!status) {
    throw new Error("No se encontraron los controles esperados del visor.");
  }

  const grupos = aplicacion ? getGruposDeAplicacion(aplicacion) : [];
  const hasMeasurement = grupos.includes("medicion-2d");
  const hasPnoa = grupos.includes("pnoa-3d");
  const config = configEfectiva(aplicacion, vista);

  const map = new MapLibreMap({
    container: mapContainer,
    center: config.centro,
    zoom: config.zoom,
    pitch: config.pitch ?? 0,
    bearing: config.bearing ?? 0,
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

  if (config.zoomMin !== undefined) {
    map.setMinZoom(config.zoomMin);
  }
  if (config.zoomMax !== undefined) {
    map.setMaxZoom(config.zoomMax);
  }

  map.addControl(new NavigationControl({ visualizePitch: true }));
  map.addControl(new ScaleControl({ unit: "metric" }));
  map.addControl(
    new AttributionControl({
      compact: true,
      customAttribution: `<a href="${PNOA_TILESET_URL}" target="_blank" rel="noreferrer">Teselas 3D PNOA · IDEE</a>`,
    }),
  );

  const measurementTools = hasMeasurement
    ? createMeasurementTools(map, root)
    : undefined;
  if (measurementTools && vista === "3d") {
    measurementTools.setEnabled(false);
  }
  let overlay: MapboxOverlay | undefined;
  let pnoaLayer: Tile3DLayer<unknown> | undefined;
  let pnoaCoordinateTools:
    | {
        setEnabled: (enabled: boolean) => void;
        showCoordinate: (coordinate: unknown) => void;
        clearNoIntersection: () => void;
      }
    | undefined;
  let activeView: Vista = vista;

  map.on("load", () => {
    if (vista === "3d") {
      void setView("3d", { immediate: true }).then(() => {
        if (mensaje) {
          status.textContent = mensaje;
        }
      });
      return;
    }
    status.textContent = mensaje ?? "Ortofotografía PNOA cargada. Vista 2D.";
  });
  map.on("error", ({ error }) => {
    console.error("Error al cargar los recursos geográficos del visor.", error);
    status.textContent =
      "No se pudieron cargar los recursos del mapa. Comprueba la conexión o el servicio PNOA.";
  });

  const aplicarConfiguracion = (view: Vista, immediate: boolean): void => {
    const viewConfig = configEfectiva(aplicacion, view);
    const camera = {
      center: viewConfig.centro,
      zoom: viewConfig.zoom,
      pitch: viewConfig.pitch ?? 0,
      bearing: viewConfig.bearing ?? 0,
    };
    if (immediate) {
      map.jumpTo(camera);
    } else {
      map.easeTo(camera);
    }
    map.setMinZoom(viewConfig.zoomMin ?? 0);
    map.setMaxZoom(viewConfig.zoomMax ?? 24);
  };

  const setView = async (
    view: Vista,
    options: { immediate?: boolean } = {},
  ): Promise<void> => {
    activeView = view;
    const is3d = view === "3d";
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    }
    for (const grupo of GRUPOS_VIEWER) {
      const groupElement = root.querySelector<HTMLElement>(`#${grupo.domId}`);
      if (groupElement) {
        groupElement.hidden = grupo.vista !== view;
      }
    }
    aplicarConfiguracion(view, Boolean(options.immediate));

    if (!is3d) {
      measurementTools?.setEnabled(true);
      pnoaCoordinateTools?.setEnabled(false);
      overlay?.setProps({ layers: [] });
      status.textContent = "Ortofotografía PNOA · vista 2D.";
      return;
    }

    measurementTools?.setEnabled(false);
    if (hasPnoa && !pnoaCoordinateTools) {
      const { createPnoa3DCoordinateTools } = await import("./viewer-3d");
      if (activeView !== "3d") {
        return;
      }
      pnoaCoordinateTools = createPnoa3DCoordinateTools(root);
    }
    pnoaCoordinateTools?.setEnabled(true);
    status.textContent = "Cargando teselas 3D PNOA…";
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
        window.history.replaceState(null, "", construirUrlVisor(aplicacion, view));
        void setView(view);
      }
    });
  }
}
