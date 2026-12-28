import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  ScaleControl,
} from "maplibre-gl";
import type { MapboxOverlay } from "@deck.gl/mapbox";
import type { Tile3DLayer } from "@deck.gl/geo-layers";
import type { Layer } from "@deck.gl/core";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import { bindPanelClose, renderPanelHead } from "./panel-close";
import {
  MEDICIONES,
  PNOA_UNAVAILABLE_MESSAGE,
  activarCapaExclusiva,
  configEfectiva,
  crearEstadoVisor,
  getCapa,
  getHerramientasDeCapacidad,
  getHerramientasDeMenu,
  type CapaId,
  type EstadoVisor,
  type Vista,
} from "./viewer-capabilities";
import {
  COMPOSICION_COMPLETA,
  construirUrlAplicacion,
  resolverEstadoAplicacion,
  tieneMenuCapas,
  tieneModulo,
  type ComposicionVisor,
} from "./viewer-apps";
import { PNOA_TILESET_URL } from "./viewer-sources";
import { buscarRecurso, cargarCatalogo, type Catalogo } from "./catalogo-data";
import {
  CATALOGO_PARAM,
  atribucionesCatalogo,
  crearGestorCapasCatalogo,
  parsearReferencias,
  serializarReferencias,
} from "./viewer-catalog-layers";
import {
  renderCatalogoPaneles,
  renderCatalogoToggles,
  setupPanelesCatalogo,
  type PanelesCatalogo,
} from "./viewer-catalog-panels";
import { crearPopupCatalogo, type PopupCatalogo } from "./viewer-catalog-popup";
import {
  crearResalte,
  crearTablaAtributos,
  puntoRepresentativo,
  type ControladorTabla,
} from "./viewer-catalog-table";
import {
  BASEMAP_LAYER_ID,
  BASEMAP_SOURCE_ID,
  DEFAULT_BASEMAP_ID,
  applyBasemap,
  getBasemap,
  getBasemapSource,
  renderBasemapPanel,
  renderBasemapToggle,
  setupBasemapSelector,
  type BasemapId,
  type BasemapSelector,
} from "./viewer-basemaps";
import type { GeoSearchResult } from "./geosearch";
import type { Lod1Ambito } from "./lod1-ambitos";
import { createMeasurementTools } from "./viewer-measurements-2d";
import type {
  Lod1BuildingFeature,
  Lod1Collection,
  Lod1ColorMode,
  Lod1DwellingScale,
  Lod1ConstructionScale,
  Lod1EnrichmentController,
  Lod1SelectionPanel,
} from "./viewer-lod1";
import {
  buildLod1StatsPoints,
  createLod1StatsPanel,
  lod1PointInBounds,
  summarizeLod1Visible,
  type Lod1StatsPanel,
  type Lod1StatsPoint,
} from "./viewer-lod1-stats";
import type { PnoaCoordinateTools } from "./viewer-3d";
import { setupViewerSearch, type ViewerSearchController } from "./viewer-search";
import {
  SHEET_ICON,
  colapsarControlAtribucion,
  renderMenuButtons,
  renderSearchPanel,
  renderSearchToggle,
  renderSelectedResult,
  renderToolButton,
  renderViewControl,
  setupToolMenus,
  setupToolbarLayout,
} from "./viewer-chrome";
import {
  renderLod1SelectionPanel,
  renderLod1StatsPanel,
  renderLod1ToolbarControls,
} from "./viewer-lod1-chrome";
import { calcularCamaraVista, type EncuadreMapa } from "./viewer-camera";

export { colapsarControlAtribucion, setupToolMenus, setupToolbarLayout };
export { calcularCamaraVista, type EncuadreMapa };

function renderMenuPanel(vistaActiva: Vista, app: ComposicionVisor): string {
  const conPnoa = tieneModulo(app, "pnoa-3d");
  const herramientas = getHerramientasDeCapacidad(MEDICIONES).filter(
    (herramienta) =>
      herramienta.tipo === "operacion" &&
      herramienta.menu === "mediciones" &&
      (herramienta.id !== "pnoa-coordinate" || conPnoa),
  );
  const gruposVista = (["2d", "3d"] as Vista[])
    .map((vista) => {
      const items = herramientas.filter((herramienta) =>
        herramienta.vistas.includes(vista),
      );
      if (items.length === 0) {
        return "";
      }
      const domId =
        vista === "2d" ? "measurement-tools-2d" : "pnoa-coordinate-tools-3d";
      const ariaLabel = vista === "2d" ? "Medición 2D" : "Consulta PNOA 3D";
      const oculto = vistaActiva === vista ? "" : " hidden";
      const hint =
        vista === "3d"
          ? `<p class="tool-hint" id="pnoa-coordinate-unavailable" role="note" hidden></p>`
          : "";
      return `<div class="tool-group-items" id="${domId}" role="group" aria-label="${ariaLabel}"${oculto}>${items
        .map(renderToolButton)
        .join("")}${hint}</div>`;
    })
    .join("");

  return `
    <div class="tool-group-panel" id="menu-mediciones" role="group" aria-label="Herramientas de Mediciones" hidden>
      ${renderPanelHead("Mediciones", "menu-mediciones", "el menú de mediciones")}
      ${gruposVista}
    </div>
  `;
}

function renderLayerState(activa: boolean): string {
  return activa ? "Activa" : "Inactiva";
}

function renderCapasPanel(
  vistaActiva: Vista,
  capaActiva: Record<CapaId, boolean>,
  app: ComposicionVisor,
): string {
  const pnoa = getCapa("pnoa-3d");
  const lod1 = getCapa("lod1-noroeste");
  const botonPnoa = tieneModulo(app, "pnoa-3d")
    ? `
        <button type="button" class="layer-toggle" data-layer="pnoa-3d" aria-pressed="${capaActiva["pnoa-3d"]}" aria-describedby="layer-pnoa-3d-hint"${vistaActiva === "3d" ? "" : " disabled"}>
          <span class="layer-toggle-name">${pnoa?.nombre ?? "Teselas 3D PNOA"}</span>
          <span class="layer-toggle-state" data-layer-state>${renderLayerState(capaActiva["pnoa-3d"])}</span>
        </button>
        <p class="layer-hint" id="layer-pnoa-3d-hint"${vistaActiva === "3d" ? " hidden" : ""}>Disponible solo en 3D</p>`
    : "";
  const botonLod1 = tieneModulo(app, "lod1")
    ? `
        <button type="button" class="layer-toggle" data-layer="lod1-noroeste" aria-pressed="${capaActiva["lod1-noroeste"]}">
          <span class="layer-toggle-name">${lod1?.nombre ?? "Edificios LOD1"}</span>
          <span class="layer-toggle-state" data-layer-state>${renderLayerState(capaActiva["lod1-noroeste"])}</span>
        </button>`
    : "";
  return `
    <div class="tool-group-panel" id="menu-capas" role="group" aria-label="Capas del visor" hidden>
      ${renderPanelHead("Capas", "menu-capas", "el menú de capas")}
      <div class="layer-controls">${botonPnoa}${botonLod1}
      </div>
    </div>
  `;
}

function renderMenuPanels(
  vistaActiva: Vista,
  capaActiva: Record<CapaId, boolean>,
  app: ComposicionVisor,
): string {
  return `
    <div class="viewer-menu-panels">
      ${renderMenuPanel(vistaActiva, app)}
      ${tieneMenuCapas(app) ? renderCapasPanel(vistaActiva, capaActiva, app) : ""}
    </div>
  `;
}

function renderFichaLink(app: ComposicionVisor): string {
  const completa = app.id === COMPOSICION_COMPLETA.id;
  const href = completa ? "./ficha.html" : `./ficha.html?app=${app.id}`;
  const nombre = completa ? "visor único" : (app.nombre ?? app.id);
  return `
      <a class="viewer-app-sheet-link" href="${href}" aria-label="Ficha: ${nombre}">
        ${SHEET_ICON}<span class="viewer-app-sheet-label">Ficha</span>
      </a>`;
}

function renderToolDock(estado: EstadoVisor, app: ComposicionVisor): string {
  const lod1Activo =
    tieneModulo(app, "lod1") && Boolean(estado.capaActiva["lod1-noroeste"]);
  const toolbar = `
    <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
      ${renderSearchToggle()}
      ${tieneModulo(app, "selector-vista") ? renderViewControl(estado.vista) : ""}
      ${renderBasemapToggle()}
      ${renderCatalogoToggles()}
      ${renderMenuButtons(tieneMenuCapas(app))}
      ${lod1Activo ? renderLod1ToolbarControls() : ""}
      ${renderFichaLink(app)}
    </div>
  `;

  return `
    <div class="viewer-tool-dock">
      ${toolbar}
      <div class="viewer-tool-stack">
        ${renderSearchPanel()}
        ${renderBasemapPanel()}
        ${renderCatalogoPaneles()}
        ${renderMenuPanels(estado.vista, estado.capaActiva, app)}
        ${renderSelectedResult()}
        ${renderContextPanels(lod1Activo, app)}
      </div>
    </div>
  `;
}

function renderContextPanels(lod1Activo: boolean, app: ComposicionVisor): string {
  const hasMeasurement2d =
    getHerramientasDeMenu(MEDICIONES, "mediciones", "2d").length > 0;
  const hasPnoa3d =
    tieneModulo(app, "pnoa-3d") &&
    getHerramientasDeMenu(MEDICIONES, "mediciones", "3d").length > 0;
  const paneles: string[] = [];

  if (hasMeasurement2d) {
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

  if (hasPnoa3d) {
    paneles.push(`
      <div class="tool-context" id="pnoa-coordinate-context" hidden>
        ${renderPanelHead("Consulta PNOA 3D", "pnoa-coordinate-context", "la consulta PNOA 3D")}
        <div class="tool-actions tool-actions-3d" role="group" aria-label="Acciones de consulta PNOA 3D">
          <button type="button" data-pnoa-action="copy" disabled>Copiar</button>
          <button type="button" data-pnoa-action="clear">Limpiar</button>
        </div>
        <p class="tool-result" id="pnoa-coordinate-result" role="status" aria-live="polite">Haz clic en el terreno 3D para consultar una intersección.</p>
      </div>
    `);
  }

  if (lod1Activo) {
    paneles.push(renderLod1SelectionPanel());
  }

  return paneles.length > 0
    ? `<div class="viewer-tool-context">${paneles.join("")}</div>`
    : "";
}

export function sincronizarControlesCapas(
  root: HTMLElement,
  estado: { vista: Vista; capaActiva: Record<CapaId, boolean> },
): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-layer]")) {
    const id = button.dataset.layer as CapaId;
    const capa = getCapa(id);
    if (!capa) {
      continue;
    }
    const disponible = capa.vistas.includes(estado.vista);
    const activa = Boolean(estado.capaActiva[id]);
    button.setAttribute("aria-pressed", String(activa));
    button.disabled = !disponible;
    const stateLabel = button.querySelector<HTMLElement>("[data-layer-state]");
    if (stateLabel) {
      stateLabel.textContent = renderLayerState(activa);
    }
    if (id === "pnoa-3d") {
      const hint = root.querySelector<HTMLElement>("#layer-pnoa-3d-hint");
      if (hint) {
        hint.hidden = disponible;
      }
    }
  }
}

export function construirAtribucionCustom(estado: {
  vista: Vista;
  capaActiva: Record<CapaId, boolean>;
  catalogo?: string[];
  /** Atribuciones de CDAU y DERA; solo con el enriquecimiento del LOD1 disponible. */
  lod1Fuentes?: string[];
}): string | undefined {
  const partes: string[] = [];
  const lod1Activa = estado.capaActiva["lod1-noroeste"];
  if (estado.vista === "3d" && estado.capaActiva["pnoa-3d"] && !lod1Activa) {
    partes.push(
      `<a href="${PNOA_TILESET_URL}" target="_blank" rel="noreferrer">Teselas 3D PNOA · IDEE</a>`,
    );
  }
  const fuentesLod1 = lod1Activa ? (estado.lod1Fuentes ?? []) : [];
  if (lod1Activa) {
    partes.push(
      "LOD1: Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es · datos INSPIRE de la Dirección General del Catastro, transformados.",
    );
    if (fuentesLod1.length > 0) {
      partes.push(fuentesLod1.join(" · "));
    }
  }
  const catalogo = (estado.catalogo ?? []).filter(
    (fuente) => !fuentesLod1.includes(fuente),
  );
  if (catalogo.length > 0) {
    partes.push(`Catálogo: ${catalogo.join(" · ")}`);
  }
  return partes.length > 0 ? partes.join(" · ") : undefined;
}

export function renderViewerLayout(
  root: HTMLElement,
  estado: EstadoVisor = crearEstadoVisor(),
  app: ComposicionVisor = COMPOSICION_COMPLETA,
): HTMLDivElement {
  const lod1Activo =
    tieneModulo(app, "lod1") && Boolean(estado.capaActiva["lod1-noroeste"]);
  const aviso = estado.mensaje
    ? `<p class="viewer-notice" id="viewer-notice" role="status" aria-live="polite">${estado.mensaje}</p>`
    : "";
  root.innerHTML = `
    <main class="viewer-shell">
      <header class="viewer-header">
        <a class="viewer-brand" href="./" aria-label="Volver a la portada">Qurtuba GeoHub</a>
      </header>
      <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
        <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
        <div class="viewer-tools">
          ${renderToolDock(estado, app)}
          <p class="viewer-status visually-hidden" id="viewer-status" role="status" aria-live="polite">
            Cargando mapa base…
          </p>
        </div>
        ${aviso}
        ${renderLod1StatsPanel(lod1Activo)}
      </section>
    </main>
  `;

  const mapContainer = root.querySelector<HTMLDivElement>("#cordoba-map");
  if (!mapContainer) {
    throw new Error("No se encontró el contenedor del mapa.");
  }

  sincronizarControlesCapas(root, estado);

  return mapContainer;
}

export function renderViewer(root: HTMLElement, app: ComposicionVisor): void {
  const conPnoa = tieneModulo(app, "pnoa-3d");
  const estadoInicial = resolverEstadoAplicacion(app, window.location.search);
  const urlNormalizada = construirUrlAplicacion(app, {
    vista: estadoInicial.vista,
    menuInicial: estadoInicial.menuInicial,
  });
  const referenciaCapaCatalogo = new URLSearchParams(window.location.search).get(
    CATALOGO_PARAM,
  );
  const urlConCatalogo = referenciaCapaCatalogo
    ? `${urlNormalizada}${urlNormalizada.includes("?") ? "&" : "?"}catalogo=${encodeURIComponent(referenciaCapaCatalogo)}`
    : urlNormalizada;
  const urlActual = `./${app.entrada}${window.location.search}`;
  if (urlActual !== urlConCatalogo) {
    window.history.replaceState(null, "", urlConCatalogo);
  }

  const mapContainer = renderViewerLayout(root, estadoInicial, app);
  const status = (() => {
    const element = root.querySelector<HTMLElement>("#viewer-status");
    if (!element) {
      throw new Error("No se encontraron los controles esperados del visor.");
    }
    return element;
  })();
  const modeButtons = root.querySelectorAll<HTMLButtonElement>(".view-button");
  const capaActiva: Record<CapaId, boolean> = { ...estadoInicial.capaActiva };
  let activeView: Vista = estadoInicial.vista;
  const esAperturaPiloto = estadoInicial.capaInicial === "lod1-noroeste";
  let searchController: ViewerSearchController | null = null;
  let lod1StatsUi: Lod1StatsPanel | undefined;
  let lod1Ui: Lod1SelectionPanel | undefined;
  let catalogPanels: PanelesCatalogo | null = null;
  let catalogPopup: PopupCatalogo | null = null;
  let tablaAtributos: ControladorTabla | null = null;
  let atribucionesDeCatalogo: string[] = [];
  let lod1Fuentes: string[] = [];

  bindPanelClose(root);
  const toolMenus = setupToolMenus(root, {
    onOpen: () => {
      searchController?.close();
      basemapUi?.close();
      lod1StatsUi?.close();
      catalogPanels?.close();
    },
  });

  const toolbarLayout = setupToolbarLayout(root);

  const config = configEfectiva(
    esAperturaPiloto ? "lod1-noroeste" : null,
    estadoInicial.vista,
  );
  const initialBasemap = DEFAULT_BASEMAP_ID;

  mapContainer.addEventListener("pointerdown", () => {
    window.getSelection()?.removeAllRanges();
  });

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
        [BASEMAP_SOURCE_ID]: getBasemapSource(initialBasemap),
      },
      layers: [
        {
          id: BASEMAP_LAYER_ID,
          type: "raster",
          source: BASEMAP_SOURCE_ID,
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

  let attributionControl: AttributionControl | null = null;
  let currentCustomAttribution: string | undefined;
  const sincronizarAtribucion = (view: Vista, force = false): void => {
    const next = construirAtribucionCustom({
      vista: view,
      capaActiva,
      catalogo: atribucionesDeCatalogo,
      lod1Fuentes: lod1Fuentes,
    });
    if (!force && attributionControl && next === currentCustomAttribution) {
      return;
    }
    if (attributionControl) {
      map.removeControl(attributionControl);
    }
    currentCustomAttribution = next;
    attributionControl = new AttributionControl({
      compact: true,
      customAttribution: next,
    });
    map.addControl(attributionControl);
    colapsarControlAtribucion(mapContainer);
  };

  map.addControl(new NavigationControl({ visualizePitch: true }));
  map.addControl(new ScaleControl({ unit: "metric" }));
  sincronizarAtribucion(estadoInicial.vista, true);

  const nombreMapaBase = (): string =>
    getBasemap(basemapUi?.getSelected() ?? initialBasemap).name;

  let estiloListo = false;
  let pendingBasemap: BasemapId | null = null;
  const flushPendingBasemap = (): void => {
    if (!pendingBasemap) {
      return;
    }
    const id = pendingBasemap;
    pendingBasemap = null;
    applyBasemap(map, id);
    sincronizarAtribucion(activeView, true);
  };

  const basemapUi: BasemapSelector = setupBasemapSelector(root, {
    initial: initialBasemap,
    onOpen: () => {
      toolMenus.close();
      searchController?.close();
      lod1StatsUi?.close();
      catalogPanels?.close();
    },
    onSelect: (id: BasemapId) => {
      if (estiloListo) {
        pendingBasemap = null;
        applyBasemap(map, id);
        sincronizarAtribucion(activeView, true);
      } else {
        pendingBasemap = id;
      }
      status.textContent = `Mapa base: ${getBasemap(id).name}.`;
    },
  });

  let measurementTools: ReturnType<typeof createMeasurementTools> | undefined;
  if (getHerramientasDeMenu(MEDICIONES, "mediciones", "2d").length > 0) {
    measurementTools = createMeasurementTools(map, root);
  }
  if (estadoInicial.vista === "3d") {
    measurementTools?.setEnabled(false);
  }

  let overlay: MapboxOverlay | undefined;
  let pnoaCoordinateTools: PnoaCoordinateTools | undefined;
  let pnoaModule: typeof import("./viewer-3d") | undefined;
  let searchResult: GeoSearchResult | null = null;
  let createSearchHighlightLayers:
    typeof import("./viewer-search-3d").createSearchHighlightLayers | undefined;
  let lod1Api: typeof import("./viewer-lod1") | undefined;
  let lod1Collection: Lod1Collection | undefined;
  let lod1Ambitos: { loaded: Lod1Ambito[]; unavailable: Lod1Ambito[] } = {
    loaded: [],
    unavailable: [],
  };
  let lod1Layer: Layer | undefined;
  let lod1SelectedId: string | null = null;
  let lod1ColorMode: Lod1ColorMode = "use";
  let lod1DwellingScale: Lod1DwellingScale | null = null;
  let lod1ConstructionScale: Lod1ConstructionScale | null = null;
  let lod1StatsPoints: Lod1StatsPoint[] | null = null;
  let lod1LoadPromise: Promise<void> | null = null;
  let lod1AddressState: "idle" | "pending" | "ready" | "unavailable" = "idle";
  let lod1Enrichment: Lod1EnrichmentController | undefined;
  let lod1Token = 0;
  let viewToken = 0;
  let vistaInicializada = false;

  function asegurarOverlay(creator?: () => MapboxOverlay): MapboxOverlay | undefined {
    if (!overlay && creator) {
      overlay = creator();
    }
    if (overlay && !map.hasControl(overlay)) {
      map.addControl(overlay);
    }
    return overlay;
  }

  function crearPnoaLayer(): Tile3DLayer<unknown> | undefined {
    if (!pnoaModule) {
      return undefined;
    }
    return pnoaModule.createPnoa3DLayer(
      status,
      () => activeView === "3d" && capaActiva["pnoa-3d"],
      (coordinate) => pnoaCoordinateTools?.showCoordinate(coordinate),
      () => pnoaCoordinateTools?.clearNoIntersection(),
      () =>
        activeView === "3d" &&
        capaActiva["pnoa-3d"] &&
        (pnoaCoordinateTools?.isQueryActive() ?? false),
    );
  }

  function actualizarCapasOverlay(): void {
    if (!overlay) {
      return;
    }
    const layers: Layer[] = [];
    const lod1Activa = capaActiva["lod1-noroeste"];
    if (
      activeView === "3d" &&
      capaActiva["pnoa-3d"] &&
      !lod1Activa &&
      pnoaCoordinateTools
    ) {
      const layer = crearPnoaLayer();
      if (layer) {
        layers.push(layer);
      }
    }
    if (lod1Activa && lod1Layer) {
      layers.push(lod1Layer);
    }
    if (activeView === "3d" && createSearchHighlightLayers) {
      layers.push(...createSearchHighlightLayers(searchResult));
    }
    overlay.setProps({ layers });
  }

  function actualizarLeyendaLod1(): void {
    if (!lod1Ui || !lod1Api) {
      return;
    }
    lod1Ui.setTheme(lod1ColorMode);
    lod1Ui.setLegend(
      lod1Api.lod1Legend(lod1ColorMode, lod1DwellingScale, lod1ConstructionScale),
    );
  }

  function seleccionarEdificio(buildingId: string | null): void {
    if (pnoaCoordinateTools?.isQueryActive()) {
      return;
    }
    lod1SelectedId = buildingId;
    const feature: Lod1BuildingFeature | undefined = buildingId
      ? lod1Collection?.features.find(
          (item) => item.properties.building_id === buildingId,
        )
      : undefined;
    if (feature && lod1Ui && lod1Api) {
      lod1Ui.show(lod1Api.describeLod1Building(feature, estadoDireccionLod1()));
      status.textContent = `Edificio ${feature.properties.building_id} seleccionado.`;
    } else {
      lod1Ui?.clear();
      if (!buildingId && lod1Api && capaActiva["lod1-noroeste"]) {
        status.textContent = "Selección de edificio limpiada.";
      }
    }
    actualizarCapaLod1();
  }

  function estadoDireccionLod1(): "pending" | "unavailable" {
    return lod1AddressState === "unavailable" ? "unavailable" : "pending";
  }

  function refrescarFichaLod1(): void {
    if (!lod1SelectedId || !lod1Collection || !lod1Ui || !lod1Api) {
      return;
    }
    const feature = lod1Collection.features.find(
      (item) => item.properties.building_id === lod1SelectedId,
    );
    if (feature) {
      lod1Ui.update(lod1Api.describeLod1Building(feature, estadoDireccionLod1()));
    }
  }

  /**
   * Enriquecimiento diferido con portales y barrios (spec enriquecimiento-lod1-portales):
   * la capa ya está dibujada y no espera. Si falla, la capa sigue como antes y solo
   * se avisa de que no hay datos de dirección.
   */
  function iniciarEnriquecimientoLod1(): void {
    const api = lod1Api;
    if (!api) {
      return;
    }
    lod1Enrichment ??= api.createLod1EnrichmentController({
      getCollection: () => lod1Collection,
      onResult: (resultado) => {
        lod1Collection = resultado.collection;
        lod1Fuentes = resultado.attributions;
      },
      onStateChange: (estado) => {
        lod1AddressState = estado;
        if (estado !== "ready") {
          lod1Fuentes = [];
        }
        sincronizarAtribucion(activeView, true);
        lod1Ui?.setAddressStatus(
          estado === "ready" || estado === "unavailable" ? estado : "pending",
        );
        if (estado === "ready" || estado === "unavailable") {
          refrescarFichaLod1();
        }
        if (estado === "unavailable" && capaActiva["lod1-noroeste"]) {
          status.textContent =
            "Datos de dirección no disponibles. La capa de edificios sigue funcionando.";
        }
      },
      onError: (error) => {
        console.warn("No se pudieron cargar los datos de dirección del LOD1.", error);
      },
    });
    lod1Enrichment.start();
  }

  function actualizarCapaLod1(): void {
    if (!capaActiva["lod1-noroeste"] || !lod1Collection || !lod1Api) {
      lod1Layer = undefined;
      actualizarCapasOverlay();
      return;
    }
    const queryActive = pnoaCoordinateTools?.isQueryActive() ?? false;
    lod1Layer = lod1Api.createLod1Layer(
      lod1Collection,
      lod1SelectedId,
      seleccionarEdificio,
      {
        colorMode: lod1ColorMode,
        dwellingScale: lod1DwellingScale,
        constructionScale: lod1ConstructionScale,
        extruded: activeView === "3d",
        pickable: !queryActive,
        overTiles: true,
      },
    );
    actualizarCapasOverlay();
  }

  searchController = setupViewerSearch(root, map, {
    initialView: estadoInicial.vista,
    onOpen: () => {
      toolMenus.close();
      basemapUi?.close();
      lod1StatsUi?.close();
      catalogPanels?.close();
    },
    onResultChange: (result) => {
      searchResult = result;
      actualizarCapasOverlay();
    },
  });

  function asegurarLod1Cargado(): Promise<void> {
    if (lod1Api && lod1Collection && lod1StatsPoints) {
      return Promise.resolve();
    }
    if (!lod1LoadPromise) {
      lod1LoadPromise = (async () => {
        const api = (lod1Api ??= await import("./viewer-lod1"));
        let collection = lod1Collection;
        if (!collection) {
          const load = await api.loadLod1Ambitos();
          collection = load.collection;
          lod1Ambitos = { loaded: load.ambitos, unavailable: load.unavailable };
          lod1DwellingScale = api.lod1DwellingScale(collection);
          lod1ConstructionScale = api.lod1ConstructionScale(collection);
          lod1Collection = collection;
        }
        lod1StatsPoints ??= buildLod1StatsPoints(collection);
      })().finally(() => {
        lod1LoadPromise = null;
      });
    }
    return lod1LoadPromise;
  }

  function montarUiLod1(): void {
    const toolbar = root.querySelector<HTMLElement>(".viewer-toolbar");
    if (toolbar && !root.querySelector("#lod1-panel-toggle")) {
      const fichaLink = toolbar.querySelector<HTMLElement>(".viewer-app-sheet-link");
      if (fichaLink) {
        fichaLink.insertAdjacentHTML("beforebegin", renderLod1ToolbarControls());
      } else {
        toolbar.insertAdjacentHTML("beforeend", renderLod1ToolbarControls());
      }
      toolbarLayout.update();
    }
    const context = root.querySelector<HTMLElement>(".viewer-tool-context");
    if (context && !root.querySelector("#lod1-selection")) {
      context.insertAdjacentHTML("beforeend", renderLod1SelectionPanel());
    }
    const mapArea = root.querySelector<HTMLElement>(".viewer-map-area");
    if (mapArea && !root.querySelector("#lod1-stats-panel")) {
      mapArea.insertAdjacentHTML("beforeend", renderLod1StatsPanel(true));
    }
    if (!lod1StatsUi && root.querySelector("#lod1-stats-panel")) {
      lod1StatsUi = createLod1StatsPanel(root, {
        onOpen: () => abrirResumenLod1(),
      });
    }
  }

  function desmontarUiLod1(): void {
    lod1StatsUi?.dispose();
    lod1StatsUi = undefined;
    lod1Ui?.setEnabled(false);
    lod1Ui = undefined;
    root.querySelector("#lod1-panel-toggle")?.closest(".tool-group")?.remove();
    root.querySelector("#lod1-panel-toggle")?.remove();
    root.querySelector("#lod1-stats-toggle")?.remove();
    root.querySelector("#lod1-selection")?.remove();
    root.querySelector("#lod1-stats-panel")?.remove();
  }

  function boundsActuales(): {
    west: number;
    south: number;
    east: number;
    north: number;
  } | null {
    if (typeof map.getBounds !== "function") {
      return null;
    }
    const bounds = map.getBounds();
    return {
      west: bounds.getWest(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      north: bounds.getNorth(),
    };
  }

  function actualizarAvisoEncuadreLod1(): void {
    const warning = root.querySelector<HTMLElement>("#lod1-frame-warning");
    if (!warning) {
      return;
    }
    if (!capaActiva["lod1-noroeste"] || !lod1StatsPoints) {
      warning.hidden = true;
      return;
    }
    const bounds = boundsActuales();
    if (!bounds) {
      return;
    }
    const hayEdificios = lod1StatsPoints.some((point) =>
      lod1PointInBounds(point.lon, point.lat, bounds),
    );
    warning.hidden = hayEdificios;
  }

  function actualizarResumenLod1(): void {
    if (
      !capaActiva["lod1-noroeste"] ||
      !lod1StatsUi?.isOpen() ||
      !lod1Collection ||
      !lod1StatsPoints
    ) {
      return;
    }
    const bounds = boundsActuales();
    if (!bounds) {
      return;
    }
    lod1StatsUi.update(
      summarizeLod1Visible(lod1Collection, lod1StatsPoints, bounds, {
        dwellingScale: lod1DwellingScale,
        constructionScale: lod1ConstructionScale,
      }),
    );
  }

  function abrirResumenLod1(): void {
    if (!capaActiva["lod1-noroeste"]) {
      return;
    }
    searchController?.close();
    basemapUi?.close();
    if (lod1Collection && lod1StatsPoints) {
      actualizarResumenLod1();
      return;
    }
    lod1StatsUi?.setLoading();
    const token = lod1Token;
    void asegurarLod1Cargado().then(
      () => {
        if (token !== lod1Token || !capaActiva["lod1-noroeste"]) {
          return;
        }
        actualizarResumenLod1();
        actualizarAvisoEncuadreLod1();
      },
      (error: unknown) => {
        console.error("No se pudo cargar el resumen del LOD1.", error);
        if (capaActiva["lod1-noroeste"]) {
          lod1StatsUi?.setError(
            "No se pudieron cargar los datos del LOD1. Comprueba la conexión.",
          );
          status.textContent =
            "No se pudieron cargar los datos del LOD1. Comprueba la conexión.";
        }
      },
    );
  }

  function centrarEnAmbito(ambitoId: string | null): void {
    if (!capaActiva["lod1-noroeste"]) {
      return;
    }
    const ambito = lod1Ambitos.loaded.find((item) => item.id === ambitoId);
    if (ambito && ambito.id !== "noroeste") {
      const [west, south, east, north] = ambito.bbox;
      map.fitBounds(
        [
          [west, south],
          [east, north],
        ],
        { padding: 40, maxZoom: 17, bearing: 0, pitch: activeView === "3d" ? 55 : 0 },
      );
      status.textContent = `Vista centrada en ${ambito.nombre}.`;
      return;
    }
    const destino = configEfectiva("lod1-noroeste", activeView);
    map.easeTo({
      center: destino.centro,
      zoom: destino.zoom,
      pitch: destino.pitch ?? 0,
      bearing: destino.bearing ?? 0,
    });
    status.textContent = "Vista centrada en el Distrito Noroeste.";
  }

  function crearControlesLod1(): void {
    const api = lod1Api;
    if (!api) {
      return;
    }
    if (!lod1Ui) {
      lod1Ui = api.createLod1SelectionPanel(root, {
        onClear: () => {
          lod1SelectedId = null;
          actualizarCapaLod1();
          status.textContent = "Selección de edificio limpiada.";
        },
        onThemeChange: (mode: Lod1ColorMode) => {
          lod1ColorMode = mode;
          actualizarLeyendaLod1();
          actualizarCapaLod1();
        },
        onCenter: (ambitoId) => centrarEnAmbito(ambitoId),
      });
      lod1Ui.setEnabled(true);
      lod1Ui.setAmbitos(lod1Ambitos.loaded, lod1Ambitos.unavailable);
      lod1Ui.setAddressStatus(
        lod1AddressState === "ready" || lod1AddressState === "unavailable"
          ? lod1AddressState
          : "pending",
      );
      actualizarLeyendaLod1();
      if (lod1SelectedId && lod1Collection) {
        const feature = lod1Collection.features.find(
          (item) => item.properties.building_id === lod1SelectedId,
        );
        if (feature) {
          lod1Ui.show(api.describeLod1Building(feature, estadoDireccionLod1()));
        } else {
          lod1SelectedId = null;
        }
      }
    }
    if (!lod1StatsUi) {
      lod1StatsUi = createLod1StatsPanel(root, {
        onOpen: () => abrirResumenLod1(),
      });
    }
  }

  async function cargarYMostrarLod1(
    token: number,
    mensajePrevio: string | null = null,
  ): Promise<void> {
    try {
      await asegurarLod1Cargado();
      if (token !== lod1Token || !capaActiva["lod1-noroeste"]) {
        return;
      }
      if (activeView === "3d" && !createSearchHighlightLayers) {
        ({ createSearchHighlightLayers } = await import("./viewer-search-3d"));
        if (token !== lod1Token || !capaActiva["lod1-noroeste"]) {
          return;
        }
      }
      const api = lod1Api;
      const collection = lod1Collection;
      if (!api || !collection) {
        return;
      }
      montarUiLod1();
      asegurarOverlay(() => api.createLod1Overlay());
      crearControlesLod1();
      actualizarCapaLod1();
      actualizarResumenLod1();
      actualizarAvisoEncuadreLod1();
      const estadoCargado =
        activeView === "3d"
          ? `LOD1 cargado: ${collection.features.length} edificios de ${lod1Ambitos.loaded.length} ámbitos. Haz clic en un volumen para consultar la ficha del edificio.`
          : `LOD1 cargado: ${collection.features.length} edificios de ${lod1Ambitos.loaded.length} ámbitos en vista cenital. Haz clic en un edificio para consultar su ficha.`;
      status.textContent = mensajePrevio
        ? `${mensajePrevio} ${estadoCargado}`
        : estadoCargado;
      iniciarEnriquecimientoLod1();
    } catch (error) {
      console.error("No se pudo cargar el LOD1.", error);
      if (token !== lod1Token) {
        return;
      }
      capaActiva["lod1-noroeste"] = false;
      lod1Layer = undefined;
      lod1SelectedId = null;
      desmontarUiLod1();
      sincronizarControlesCapas(root, { vista: activeView, capaActiva });
      sincronizarAtribucion(activeView);
      actualizarCapasOverlay();
      const mensajeError = tieneMenuCapas(app)
        ? "No se pudo cargar el LOD1. La capa sigue desactivada; el resto del visor continúa disponible."
        : "No se pudieron cargar los edificios LOD1. Recarga la página para reintentarlo; el resto del visor sigue disponible.";
      status.textContent = mensajePrevio
        ? `${mensajePrevio} ${mensajeError}`
        : mensajeError;
    }
  }

  function activarLod1(): void {
    if (capaActiva["lod1-noroeste"]) {
      return;
    }
    const pnoaActiva = capaActiva["pnoa-3d"];
    activarCapaExclusiva(capaActiva, "lod1-noroeste", true);
    if (pnoaActiva) {
      pnoaCoordinateTools?.setAvailable(false, PNOA_UNAVAILABLE_MESSAGE);
    }
    actualizarCapasOverlay();
    const token = ++lod1Token;
    montarUiLod1();
    sincronizarControlesCapas(root, { vista: activeView, capaActiva });
    sincronizarAtribucion(activeView);
    status.textContent = pnoaActiva
      ? "Capa «Teselas 3D PNOA» desactivada. Cargando LOD1…"
      : "Cargando LOD1…";
    void cargarYMostrarLod1(token);
  }

  function desactivarLod1(): void {
    lod1Token += 1;
    capaActiva["lod1-noroeste"] = false;
    lod1Layer = undefined;
    lod1SelectedId = null;
    lod1StatsUi?.close();
    desmontarUiLod1();
    sincronizarControlesCapas(root, { vista: activeView, capaActiva });
    sincronizarAtribucion(activeView);
    actualizarCapasOverlay();
    status.textContent = "Capa de edificios LOD1 desactivada.";
  }

  async function asegurarPnoa3D(): Promise<void> {
    if (!pnoaModule) {
      pnoaModule = await import("./viewer-3d");
    }
    if (activeView !== "3d") {
      return;
    }
    if (!pnoaCoordinateTools) {
      pnoaCoordinateTools = pnoaModule.createPnoa3DCoordinateTools(root, {
        onQueryChange: () => actualizarCapaLod1(),
      });
    }
    pnoaCoordinateTools.setEnabled(true);
    pnoaCoordinateTools.setAvailable(capaActiva["pnoa-3d"], PNOA_UNAVAILABLE_MESSAGE);
    if (capaActiva["pnoa-3d"]) {
      asegurarOverlay(() => pnoaModule!.createPnoa3DOverlay());
    }
    actualizarCapaLod1();
    actualizarCapasOverlay();
  }

  /** Vista 3D de una aplicación sin malla PNOA: solo necesita el overlay (LOD1 y resalte de búsqueda). */
  async function asegurarOverlay3dSinPnoa(): Promise<void> {
    const api = (lod1Api ??= await import("./viewer-lod1"));
    if (activeView !== "3d") {
      return;
    }
    asegurarOverlay(() => api.createLod1Overlay());
    actualizarCapaLod1();
    actualizarCapasOverlay();
  }

  function actualizarGruposVista(view: Vista): void {
    const measurementGroup = root.querySelector<HTMLElement>("#measurement-tools-2d");
    if (measurementGroup) {
      measurementGroup.hidden = view !== "2d";
    }
    const pnoaGroup = root.querySelector<HTMLElement>("#pnoa-coordinate-tools-3d");
    if (pnoaGroup) {
      pnoaGroup.hidden = view !== "3d";
    }
    if (!conPnoa) {
      // Sin consulta PNOA, el menú Mediciones solo tiene herramientas en 2D.
      const menuMediciones = root.querySelector<HTMLElement>(
        '.tool-group[data-menu="mediciones"]',
      );
      if (menuMediciones) {
        menuMediciones.hidden = view === "3d";
      }
    }
    sincronizarControlesCapas(root, { vista: view, capaActiva });
  }

  const aplicarConfiguracion = (
    view: Vista,
    immediate: boolean,
    preserveCamera: boolean,
  ): void => {
    const viewConfig = configEfectiva(esAperturaPiloto ? "lod1-noroeste" : null, view);
    const center = preserveCamera ? map.getCenter() : null;
    const encuadreActual = center
      ? {
          centro: [center.lng, center.lat] as [number, number],
          zoom: map.getZoom(),
          bearing: map.getBearing(),
        }
      : null;
    const camera = calcularCamaraVista(view, viewConfig, encuadreActual);
    map.setMinZoom(camera.zoomMin);
    map.setMaxZoom(camera.zoomMax);
    const destino = {
      center: camera.center,
      zoom: camera.zoom,
      pitch: camera.pitch,
      bearing: camera.bearing,
    };
    if (immediate) {
      map.jumpTo(destino);
    } else {
      map.easeTo(destino);
    }
  };

  const setView = async (
    view: Vista,
    options: {
      immediate?: boolean;
      preserveMenus?: boolean;
      preserveCamera?: boolean;
    } = {},
  ): Promise<void> => {
    activeView = view;
    const token = ++viewToken;
    const is3d = view === "3d";
    if (!options.preserveMenus) {
      toolMenus.close();
      basemapUi?.close();
    }
    sincronizarAtribucion(view);
    sincronizarControlesCapas(root, { vista: view, capaActiva });
    searchController?.setView(view);
    actualizarGruposVista(view);
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    }
    aplicarConfiguracion(
      view,
      Boolean(options.immediate),
      Boolean(options.preserveCamera),
    );
    measurementTools?.setEnabled(!is3d);

    if (!is3d) {
      pnoaCoordinateTools?.setEnabled(false);
      if (capaActiva["lod1-noroeste"] && lod1Collection && lod1Api) {
        actualizarCapaLod1();
      } else {
        actualizarCapasOverlay();
      }
      actualizarResumenLod1();
      actualizarAvisoEncuadreLod1();
      if (!options.preserveMenus) {
        status.textContent = `Mapa base: ${nombreMapaBase()} · vista 2D.`;
      }
      return;
    }

    status.textContent = capaActiva["pnoa-3d"]
      ? "Cargando teselas 3D PNOA…"
      : capaActiva["lod1-noroeste"]
        ? "Vista 3D con edificios LOD1."
        : conPnoa
          ? "Vista 3D sin teselas PNOA. Activa la capa «Teselas 3D PNOA» en el menú Capas."
          : "Vista 3D.";
    try {
      await (conPnoa ? asegurarPnoa3D() : asegurarOverlay3dSinPnoa());
      if (token !== viewToken || activeView !== "3d") {
        return;
      }
      if (!createSearchHighlightLayers) {
        ({ createSearchHighlightLayers } = await import("./viewer-search-3d"));
      }
      if (token !== viewToken || activeView !== "3d") {
        return;
      }
      actualizarCapasOverlay();
      actualizarResumenLod1();
      actualizarAvisoEncuadreLod1();
      if (!options.preserveMenus && capaActiva["pnoa-3d"]) {
        status.textContent = "Teselas 3D PNOA activas.";
      }
    } catch (error) {
      console.error("No se pudo iniciar la vista 3D del visor.", error);
      if (token === viewToken && activeView === "3d") {
        status.textContent =
          "No se pudo iniciar la vista 3D. Puedes cambiar a la vista 2D.";
      }
    }
  };

  function finalizarEstadoInicial(): void {
    if (estadoInicial.menuInicial === "mediciones") {
      const toggle = root.querySelector<HTMLButtonElement>(
        '.tool-group-toggle[aria-controls="menu-mediciones"]',
      );
      const menuVisible = !toggle?.closest<HTMLElement>(".tool-group")?.hidden;
      if (toggle && menuVisible && toggle.getAttribute("aria-expanded") !== "true") {
        toggle.click();
      }
    }
    if (capaActiva["lod1-noroeste"]) {
      montarUiLod1();
      const token = ++lod1Token;
      status.textContent = "Cargando LOD1…";
      void cargarYMostrarLod1(token, estadoInicial.mensaje);
      return;
    }
    if (estadoInicial.mensaje) {
      status.textContent = estadoInicial.mensaje;
    }
  }

  function inicializarVista(): void {
    if (vistaInicializada) {
      return;
    }
    vistaInicializada = true;
    if (estadoInicial.vista === "3d") {
      void setView(estadoInicial.vista, {
        immediate: true,
        preserveMenus: true,
      }).then(() => {
        finalizarEstadoInicial();
      });
      return;
    }
    actualizarGruposVista(estadoInicial.vista);
    if (!estadoInicial.mensaje && !capaActiva["lod1-noroeste"]) {
      status.textContent = `Mapa base: ${nombreMapaBase()} · vista 2D.`;
    }
    finalizarEstadoInicial();
  }

  function prepararMapa(): void {
    estiloListo = true;
    flushPendingBasemap();
    inicializarVista();
  }

  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const button = target.closest<HTMLButtonElement>("[data-layer]");
    if (!button || !root.contains(button)) {
      return;
    }
    const layerId = button.dataset.layer as CapaId;
    if (layerId === "pnoa-3d") {
      if (activeView !== "3d") {
        return;
      }
      const next = !capaActiva["pnoa-3d"];
      const lod1Activa = capaActiva["lod1-noroeste"];
      if (next && lod1Activa) {
        desactivarLod1();
      }
      activarCapaExclusiva(capaActiva, "pnoa-3d", next);
      sincronizarControlesCapas(root, { vista: activeView, capaActiva });
      sincronizarAtribucion(activeView);
      if (next) {
        status.textContent = lod1Activa
          ? "Capa de edificios LOD1 desactivada. Capa «Teselas 3D PNOA» activada. Cargando teselas 3D…"
          : "Capa «Teselas 3D PNOA» activada. Cargando teselas 3D…";
        void asegurarPnoa3D().then(
          () => {
            if (activeView === "3d" && capaActiva["pnoa-3d"]) {
              status.textContent = "Teselas 3D PNOA activas.";
            }
          },
          (error: unknown) => {
            console.error("No se pudo activar la capa PNOA 3D.", error);
            if (!capaActiva["pnoa-3d"]) {
              return;
            }
            capaActiva["pnoa-3d"] = false;
            pnoaCoordinateTools?.setAvailable(false, PNOA_UNAVAILABLE_MESSAGE);
            sincronizarControlesCapas(root, { vista: activeView, capaActiva });
            sincronizarAtribucion(activeView);
            actualizarCapasOverlay();
            status.textContent =
              "No se pudo activar la capa «Teselas 3D PNOA». La capa sigue desactivada.";
          },
        );
      } else {
        pnoaCoordinateTools?.setAvailable(false, PNOA_UNAVAILABLE_MESSAGE);
        actualizarCapasOverlay();
        status.textContent = "Capa «Teselas 3D PNOA» desactivada.";
      }
      return;
    }
    if (layerId === "lod1-noroeste") {
      if (capaActiva["lod1-noroeste"]) {
        desactivarLod1();
      } else {
        activarLod1();
      }
    }
  });

  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      if (view === "2d" || view === "3d") {
        const url = construirUrlAplicacion(app, {
          vista: view,
          menuInicial: estadoInicial.menuInicial,
        });
        window.history.replaceState(null, "", url);
        void setView(view, { preserveCamera: true });
      }
    });
  }

  map.on("moveend", () => {
    actualizarResumenLod1();
    actualizarAvisoEncuadreLod1();
  });
  map.on("zoomend", () => {
    actualizarResumenLod1();
    actualizarAvisoEncuadreLod1();
  });

  map.on("error", ({ error }) => {
    console.error("Error al cargar los recursos geográficos del visor.", error);
    status.textContent =
      "No se pudieron cargar los recursos del mapa. Comprueba la conexión o el servicio de mapa base.";
  });

  map.on("click", (event) => {
    if (!capaActiva["lod1-noroeste"] || !lod1SelectedId || !overlay || !lod1Layer) {
      return;
    }
    if (
      activeView === "3d" &&
      capaActiva["pnoa-3d"] &&
      pnoaCoordinateTools?.isQueryActive()
    ) {
      return;
    }
    try {
      const picked = overlay.pickObject({
        x: event.point.x,
        y: event.point.y,
        radius: 0,
        layerIds: ["lod1-noroeste"],
      });
      if (!picked?.object) {
        seleccionarEdificio(null);
      }
    } catch (error) {
      console.warn("No se pudo comprobar la selección LOD1 en el clic.", error);
    }
  });

  const sincronizarUrlCatalogo = (refs: string): void => {
    const url = new URL(window.location.href);
    if (refs) {
      url.searchParams.set(CATALOGO_PARAM, refs);
    } else {
      url.searchParams.delete(CATALOGO_PARAM);
    }
    window.history.replaceState(null, "", url);
  };

  void cargarCatalogo()
    .then((catalogo: Catalogo) => {
      const gestor = crearGestorCapasCatalogo(map, catalogo, {
        onChange: (capas) => {
          sincronizarUrlCatalogo(serializarReferencias(capas));
          atribucionesDeCatalogo = atribucionesCatalogo(catalogo, capas);
          sincronizarAtribucion(activeView, true);
          catalogPanels?.refrescar();
          catalogPopup?.sincronizar(capas);
          tablaAtributos?.sincronizar(capas);
        },
        onMensaje: (mensaje) => {
          status.textContent = mensaje;
        },
      });
      catalogPopup = crearPopupCatalogo(map, catalogo, {
        obtenerCapas: () => gestor.capas(),
        idsCapasMapa: () => gestor.idsCapasMapa(),
        onMensaje: (mensaje) => {
          status.textContent = mensaje;
        },
      });
      const resalte = crearResalte(map);
      const mapArea = root.querySelector<HTMLElement>(".viewer-map-area");
      if (mapArea) {
        tablaAtributos = crearTablaAtributos({
          contenedor: mapArea,
          obtenerDatos: (ref) => gestor.datos(ref),
          nombreCapa: (ref) => buscarRecurso(catalogo, ref)?.recurso.nombre ?? ref,
          limitesVista: () => {
            const [[oeste, sur], [este, norte]] = map.getBounds().toArray() as [
              [number, number],
              [number, number],
            ];
            return [oeste, sur, este, norte];
          },
          alMoverMapa: (callback) => {
            map.on("moveend", callback);
            return () => {
              map.off("moveend", callback);
            };
          },
          irAEntidad: (ref, fila, alturaPanel) => {
            if (!fila.geometria || !fila.limites) return;
            resalte.mostrar(fila.geometria);
            const [oeste, sur, este, norte] = fila.limites;
            // Arriba se deja sitio al popup, que se abre hacia arriba sobre la entidad.
            const bottom = alturaPanel + 40;
            const top = Math.max(
              60,
              Math.min(170, map.getContainer().clientHeight - bottom - 120),
            );
            const padding = { top, left: 60, right: 60, bottom };
            if (oeste === este && sur === norte) {
              map.easeTo({ center: [oeste, sur], zoom: 17, padding, duration: 600 });
            } else {
              map.fitBounds(
                [
                  [oeste, sur],
                  [este, norte],
                ],
                { padding, maxZoom: 18, duration: 600 },
              );
            }
            const punto = puntoRepresentativo(fila.geometria, fila.limites);
            if (punto) catalogPopup?.mostrarEntidad(ref, fila.propiedades, punto);
          },
          limpiarResalte: () => {
            resalte.limpiar();
            catalogPopup?.cerrar();
          },
          onMensaje: (mensaje) => {
            status.textContent = mensaje;
          },
          onCambio: () => catalogPanels?.refrescar(),
          devolverFoco: (ref) => catalogPanels?.enfocarTabla(ref),
        });
      }
      // Registrado aparte del clic de LOD1; solo abre si ninguna otra herramienta
      // consume el clic (mediciones, consulta PNOA 3D, selección de edificio LOD1).
      map.on("click", (event) => {
        if (
          (measurementTools?.isActive() ?? false) ||
          (pnoaCoordinateTools?.isQueryActive() ?? false)
        ) {
          catalogPopup?.cerrar();
          return;
        }
        if (capaActiva["lod1-noroeste"] && overlay && lod1Layer) {
          try {
            const picked = overlay.pickObject({
              x: event.point.x,
              y: event.point.y,
              radius: 0,
              layerIds: ["lod1-noroeste"],
            });
            if (picked?.object) {
              catalogPopup?.cerrar();
              return;
            }
          } catch (error) {
            console.warn("No se pudo comprobar LOD1 antes del popup.", error);
          }
        }
        catalogPopup?.alClic(event);
      });
      catalogPanels = setupPanelesCatalogo(root, catalogo, gestor, {
        tabla: tablaAtributos ?? undefined,
        onMensaje: (mensaje) => {
          status.textContent = mensaje;
        },
        onOpen: () => {
          toolMenus.close();
          searchController?.close();
          basemapUi?.close();
          lod1StatsUi?.close();
        },
      });
      const refs = parsearReferencias(window.location.search);
      if (refs.length > 0) {
        void gestor.cargarVarias(refs);
      }
    })
    .catch((error: unknown) => {
      console.error("No se pudo cargar el catálogo en el visor.", error);
      status.textContent = "No se pudo cargar el catálogo de datos.";
    });

  map.on("style.load", prepararMapa);
  map.on("load", prepararMapa);
  if (map.isStyleLoaded()) {
    prepararMapa();
  }
}
