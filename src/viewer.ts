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
import { icono } from "./viewer-icons";
import {
  MEDICIONES,
  configEfectiva,
  crearEstadoVisor,
  getHerramientasDeCapacidad,
  getHerramientasDeMenu,
  type CapaId,
  type EstadoVisor,
  type Vista,
} from "./viewer-capabilities";
import {
  configVistaDeCobertura,
  normalizarUrlAplicacion,
  resolverEstadoAplicacion,
  tieneModulo,
  vistaInicialDeComposicion,
  type ComposicionVisor,
} from "./viewer-apps";
import {
  PNOA_TILESET_URL,
  esFalloServicioPnoa,
  esTilesetValido,
} from "./viewer-sources";
import { buscarRecurso, cargarCatalogo, type Catalogo } from "./catalogo-data";
import {
  CATALOGO_PARAM,
  atribucionesCatalogo,
  crearGestorCapasCatalogo,
  parsearReferencias,
  serializarReferencias,
  type CapaCatalogo,
  type GestorCapasCatalogo,
} from "./viewer-catalog-layers";
import {
  renderCatalogoPaneles,
  renderCatalogoToggles,
  setupPanelesCatalogo,
  type PanelesCatalogo,
} from "./viewer-catalog-panels";
import { capasDeTema } from "./catalogo-presentacion";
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
  Lod1EnrichmentController,
  Lod1SelectionPanel,
} from "./viewer-lod1";
import {
  buildLod1StatsPoints,
  createLod1Dashboard,
  lod1Destacados,
  lod1FeatureCenter,
  lod1PointInBounds,
  lod1ResumenContexto,
  resumirCalidadLod1Ambito,
  summarizeLod1Ambito,
  summarizeLod1Filtros,
  type Lod1StatsPoint,
} from "./viewer-lod1-stats";
import {
  LOD1_FILTRO_CLAVES,
  LOD1_SIN_FILTROS,
  hayFiltros,
  leerLod1Filtros,
  lod1Decadas,
  lod1Tramos,
  serializarLod1Filtros,
  type Lod1FiltroClave,
  type Lod1Filtros,
} from "./viewer-lod1-filters";
import { renderGemeloLayout, setupGemeloDashboard } from "./viewer-gemelo-dashboard";
import { createZoneDraw, type ControladorZona } from "./viewer-zone-draw";
import type { PnoaCoordinateTools } from "./viewer-3d";
import { setupViewerSearch, type ViewerSearchController } from "./viewer-search";
import {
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
import { calcularCamaraVista, type EncuadreMapa } from "./viewer-camera";
import { leerVista, serializarVista, type Camara } from "./viewer-share";
import {
  renderSharePanel,
  renderShareToggle,
  setupSharePanel,
} from "./viewer-share-panel";

export { colapsarControlAtribucion, setupToolMenus, setupToolbarLayout };
export { calcularCamaraVista, type EncuadreMapa };

function renderMenuPanel(vistaActiva: Vista, app: ComposicionVisor): string {
  const herramientas = getHerramientasDeCapacidad(MEDICIONES).filter(
    (herramienta) =>
      herramienta.tipo === "operacion" && herramienta.menu === "mediciones",
  );
  const paneles: string[] = [];

  if (tieneModulo(app, "mediciones-2d")) {
    const items = herramientas.filter(
      (herramienta) =>
        herramienta.id !== "pnoa-coordinate" && herramienta.vistas.includes("2d"),
    );
    if (items.length > 0) {
      const oculto = vistaActiva === "2d" ? "" : " hidden";
      paneles.push(`
    <div class="tool-group-panel" id="menu-mediciones" role="group" aria-label="Herramientas de Mediciones" hidden>
      ${renderPanelHead("Mediciones", "menu-mediciones", "el menú de mediciones")}
      <div class="tool-group-items" id="measurement-tools-2d" role="group" aria-label="Medición 2D"${oculto}>${items.map(renderToolButton).join("")}</div>
      ${
        tieneModulo(app, "selector-vista")
          ? `<div class="tool-unavailable" id="measurement-unavailable" role="note"${vistaActiva === "2d" ? " hidden" : ""}>
        <p>Las mediciones se hacen en planta, solo en vista 2D.</p>
        <button type="button" class="tool-unavailable-action" data-measure-switch-2d>Cambiar a vista 2D</button>
      </div>`
          : ""
      }
    </div>`);
    }
  }

  if (tieneModulo(app, "consulta-pnoa")) {
    const items = herramientas.filter(
      (herramienta) => herramienta.id === "pnoa-coordinate",
    );
    if (items.length > 0) {
      paneles.push(`
    <div class="tool-group-panel" id="menu-consulta" role="group" aria-label="Herramientas de Consulta" hidden>
      ${renderPanelHead("Consulta", "menu-consulta", "el menú de consulta")}
      <div class="tool-group-items" id="pnoa-coordinate-tools-3d" role="group" aria-label="Consulta PNOA 3D">${items
        .map(renderToolButton)
        .join(
          "",
        )}<p class="tool-hint" id="pnoa-coordinate-unavailable" role="note" hidden></p></div>
    </div>`);
    }
  }

  return paneles.join("");
}

function renderFichaLink(app: ComposicionVisor): string {
  const href = `./ficha.html?app=${app.id}`;
  const nombre = app.nombre ?? app.id;
  return `
      <a class="viewer-app-sheet-link" href="${href}" aria-label="Ficha: ${nombre}">
        ${icono("app-sheet")}<span class="viewer-app-sheet-label">Ficha</span>
      </a>`;
}

function renderToolDock(estado: EstadoVisor, app: ComposicionVisor): string {
  const toolbar = `
    <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
      ${tieneModulo(app, "buscador") ? renderSearchToggle() : ""}
      ${tieneModulo(app, "selector-vista") ? renderViewControl(estado.vista) : ""}
      ${tieneModulo(app, "mapas-base") ? renderBasemapToggle() : ""}
      ${tieneModulo(app, "catalogo") ? renderCatalogoToggles() : ""}
      ${renderMenuButtons({
        mediciones: tieneModulo(app, "mediciones-2d"),
        consulta: tieneModulo(app, "consulta-pnoa"),
      })}
      ${renderShareToggle()}
      ${renderFichaLink(app)}
    </div>
  `;

  return `
    <div class="viewer-tool-dock">
      ${toolbar}
      <div class="viewer-tool-stack">
        ${tieneModulo(app, "buscador") ? renderSearchPanel() : ""}
        ${tieneModulo(app, "mapas-base") ? renderBasemapPanel() : ""}
        ${tieneModulo(app, "catalogo") ? renderCatalogoPaneles() : ""}
        ${renderSharePanel()}
        <div class="viewer-menu-panels">${renderMenuPanel(estado.vista, app)}</div>
        ${tieneModulo(app, "buscador") ? renderSelectedResult() : ""}
        ${renderContextPanels(app)}
      </div>
    </div>
  `;
}

function renderContextPanels(app: ComposicionVisor): string {
  const hasMeasurement2d =
    tieneModulo(app, "mediciones-2d") &&
    getHerramientasDeMenu(MEDICIONES, "mediciones", "2d").length > 0;
  const hasPnoa3d =
    tieneModulo(app, "consulta-pnoa") &&
    getHerramientasDeMenu(MEDICIONES, "mediciones", "3d").length > 0;
  const paneles: string[] = [];

  if (hasMeasurement2d) {
    paneles.push(`
      <div class="tool-context" id="measurement-context" hidden>
        <p class="tool-result tool-result-main" id="measurement-result" role="status" aria-live="polite">Selecciona una herramienta para empezar.</p>
        <div class="tool-actions" role="group" aria-label="Acciones de medición 2D">
          <button type="button" data-measure-action="finish" disabled>${icono("finish")}<span>Terminar</span></button>
          <button type="button" data-measure-action="undo" disabled>${icono("undo")}<span>Deshacer</span></button>
          <button type="button" data-measure-action="cancel">${icono("cancel")}<span>Cancelar</span></button>
          <button type="button" data-measure-action="clear">${icono("remove")}<span>Limpiar</span></button>
        </div>
        <div class="tool-copy">
          <button type="button" data-measure-action="copy" disabled>${icono("copy")}<span>Copiar coord.</span></button>
        </div>
      </div>
    `);
  }

  if (hasPnoa3d) {
    paneles.push(`
      <div class="tool-context" id="pnoa-coordinate-context" hidden>
        ${renderPanelHead("Consulta", "pnoa-coordinate-context", "la consulta")}
        <div class="tool-actions tool-actions-3d" role="group" aria-label="Acciones de consulta PNOA 3D">
          <button type="button" data-pnoa-action="copy" disabled>${icono("copy")}<span>Copiar</span></button>
          <button type="button" data-pnoa-action="clear">${icono("remove")}<span>Limpiar</span></button>
        </div>
        <p class="tool-result" id="pnoa-coordinate-result" role="status" aria-live="polite">Haz clic en la malla 3D para consultar una intersección.</p>
      </div>
    `);
  }

  return paneles.length > 0
    ? `<div class="viewer-tool-context">${paneles.join("")}</div>`
    : "";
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

function renderErrorServicio(app: ComposicionVisor): string {
  return `
        <div class="viewer-service-error" id="viewer-service-error" role="alert" hidden>
          <p>No se pudo cargar la malla 3D del IGN. El resto de la aplicación sigue disponible.</p>
          <p><a href="./ficha.html?app=${app.id}">Consulta la ficha</a> para ver la zona cubierta, la fuente y las limitaciones.</p>
        </div>`;
}

export function renderViewerLayout(
  root: HTMLElement,
  estado: EstadoVisor = crearEstadoVisor(),
  app: ComposicionVisor,
): HTMLDivElement {
  if (tieneModulo(app, "lod1")) {
    root.innerHTML = renderGemeloLayout(estado, app, {
      menuPanels: renderMenuPanel(estado.vista, app),
      contextPanels: renderContextPanels(app),
      fichaLink: renderFichaLink(app),
    });
    return contenedorDelMapa(root);
  }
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
        ${tieneModulo(app, "pnoa-3d") ? renderErrorServicio(app) : ""}
      </section>
    </main>
  `;

  return contenedorDelMapa(root);
}

function contenedorDelMapa(root: HTMLElement): HTMLDivElement {
  const mapContainer = root.querySelector<HTMLDivElement>("#cordoba-map");
  if (!mapContainer) {
    throw new Error("No se encontró el contenedor del mapa.");
  }
  return mapContainer;
}

/** Margen para que cargue alguna tesela visible tras un primer error de la malla. */
const ESPERA_TESELAS_MS = 5000;

/** Plazo sin ninguna tesela visible aunque el servicio no devuelva errores (petición colgada). */
const ESPERA_SIN_RESPUESTA_MS = 20_000;

const NOMBRE_FILTRO: Record<Lod1FiltroClave, string> = {
  uso: "uso",
  inmuebles: "inmuebles residenciales",
  construccion: "construcción",
  zona: "zona",
};

const NOMBRE_TEMATICA: Record<Lod1ColorMode, string> = {
  use: "Uso prioritario",
  dwellings: "Inmuebles residenciales",
  construction: "Década de construcción",
};

/** Con este ancho, el panel de capas taparía el mapa. */
const PANTALLA_ESTRECHA = "(max-width: 740px)";

/** Único anuncio al terminar de abrir las capas de un enlace o de una temática. */
function resumenApertura(
  tematica: string | undefined,
  capas: readonly CapaCatalogo[],
  fallidas: readonly string[],
): string {
  const visibles = capas.filter((capa) => capa.visible).length;
  const apagadas = capas.length - visibles;
  let resumen = `${visibles} ${visibles === 1 ? "recurso visible" : "recursos visibles"}`;
  if (apagadas > 0) {
    resumen += ` y ${apagadas} ${apagadas === 1 ? "apagado" : "apagados"}`;
  }
  if (tematica) resumen = `Temática «${tematica}» abierta: ${resumen}`;
  const errores = fallidas.length
    ? ` No se pudieron cargar: ${fallidas.join(", ")}.`
    : "";
  return `${resumen}.${errores}`;
}

export function renderViewer(root: HTMLElement, app: ComposicionVisor): void {
  const conPnoa = tieneModulo(app, "pnoa-3d");
  const conMapasBase = tieneModulo(app, "mapas-base");
  const conCatalogo = tieneModulo(app, "catalogo");
  const conMediciones = tieneModulo(app, "mediciones-2d");
  const conLod1 = tieneModulo(app, "lod1");
  const cobertura = app.cobertura?.bbox;
  const estadoInicial = resolverEstadoAplicacion(app, window.location.search);
  const searchInicial = window.location.search;
  const urlNormalizada = normalizarUrlAplicacion(
    app,
    { vista: estadoInicial.vista, menuInicial: estadoInicial.menuInicial },
    searchInicial,
  );
  if (`./${app.entrada}${searchInicial}` !== urlNormalizada) {
    window.history.replaceState(null, "", urlNormalizada);
  }

  // Configuración de cámara de cada vista, sin lo que pida el enlace.
  const configDe = (vista: Vista): ReturnType<typeof configEfectiva> =>
    configVistaDeCobertura(app, vista) ??
    configEfectiva(
      estadoInicial.capaInicial === "lod1-noroeste" ? "lod1-noroeste" : null,
      vista,
    );
  const config = configDe(estadoInicial.vista);
  const enlace = leerVista(searchInicial, app, {
    vista: estadoInicial.vista,
    zoomMin: config.zoomMin,
    zoomMax: config.zoomMax,
  });
  const camaraEnlace = enlace.camara;
  const refsEnlace = conCatalogo ? parsearReferencias(searchInicial) : [];
  /** La temática conservada en la barra, mientras no cambien las capas. */
  let tematicaEnUrl = enlace.tematica !== undefined;
  /** Las capas se anuncian juntas: no hay otros mensajes de apertura. */
  const conResumen = refsEnlace.length > 0 || tematicaEnUrl;
  if (app.id === "explorador") {
    const url = new URL(window.location.href);
    // De `tematica` y `catalogo` queda en la barra solo el que se aplica.
    const sobran = tematicaEnUrl
      ? ["catalogo", "ocultas"]
      : url.searchParams.get("tematica") && url.searchParams.get(CATALOGO_PARAM)
        ? ["tematica"]
        : [];
    if (sobran.some((clave) => url.searchParams.has(clave))) {
      for (const clave of sobran) url.searchParams.delete(clave);
      window.history.replaceState(null, "", url);
    }
  }
  /** Añade avisos del enlace al mensaje de apertura, visible y anunciado. */
  const sumarAvisos = (avisos: readonly string[]): void => {
    estadoInicial.mensaje =
      [estadoInicial.mensaje, ...avisos].filter(Boolean).join(" ") || null;
  };
  sumarAvisos(enlace.avisos);

  const mapContainer = renderViewerLayout(root, estadoInicial, app);
  const status = (() => {
    const element = root.querySelector<HTMLElement>("#viewer-status");
    if (!element) {
      throw new Error("No se encontraron los controles esperados del visor.");
    }
    return element;
  })();
  /** Aviso visible que solo vale hasta la siguiente búsqueda. */
  let avisoBusqueda: string | null = null;
  /**
   * Refleja en el aviso visible lo acumulado después de pintar el visor. El anuncio
   * al lector de pantalla lo hace `#viewer-status`.
   */
  const mostrarAviso = (): void => {
    const texto = [estadoInicial.mensaje, avisoBusqueda].filter(Boolean).join(" ");
    let aviso = root.querySelector<HTMLElement>("#viewer-notice");
    if (!texto) {
      aviso?.remove();
      return;
    }
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.className = "viewer-notice";
      aviso.id = "viewer-notice";
      root.querySelector(".viewer-map-area")?.append(aviso);
    }
    if (aviso.textContent !== texto) {
      aviso.textContent = texto;
    }
  };
  const avisarBusqueda = (mensaje: string | null): void => {
    avisoBusqueda = mensaje;
    mostrarAviso();
  };
  const modeButtons = root.querySelectorAll<HTMLButtonElement>(".view-button");
  const capaActiva: Record<CapaId, boolean> = { ...estadoInicial.capaActiva };
  let activeView: Vista = estadoInicial.vista;
  let searchController: ViewerSearchController | null = null;
  let lod1Ui: Lod1SelectionPanel | undefined;
  /** Control que abrió la ficha; sin él, el foco vuelve al mapa. */
  let fichaAbridor: HTMLElement | null = null;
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
      catalogPanels?.close();
      sharePanel?.close();
      zonaDraw?.cerrarAviso();
      gemelo?.plegarPanel();
    },
  });

  // La barra del Gemelo va sobre el mapa y salta de línea: no tiene modo compacto.
  if (!conLod1) {
    setupToolbarLayout(root);
  }

  const initialBasemap = enlace.base ?? DEFAULT_BASEMAP_ID;

  mapContainer.addEventListener("pointerdown", () => {
    window.getSelection()?.removeAllRanges();
  });

  const map = new MapLibreMap({
    container: mapContainer,
    center: camaraEnlace ? [camaraEnlace.lon, camaraEnlace.lat] : config.centro,
    zoom: camaraEnlace?.zoom ?? config.zoom,
    pitch: camaraEnlace?.pitch ?? config.pitch ?? 0,
    bearing: camaraEnlace?.bearing ?? config.bearing ?? 0,
    attributionControl: false,
    maxBounds: cobertura
      ? [
          [cobertura[0], cobertura[1]],
          [cobertura[2], cobertura[3]],
        ]
      : undefined,
    style: conMapasBase
      ? {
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
        }
      : {
          // Sin mapas base: fondo neutro; la cobertura la delimita `maxBounds`.
          version: 8,
          sources: {},
          layers: [
            {
              id: "fondo-neutro",
              type: "background",
              paint: { "background-color": "#e4e8e5" },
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

  const basemapUi: BasemapSelector | undefined = conMapasBase
    ? setupBasemapSelector(root, {
        initial: initialBasemap,
        onOpen: () => {
          toolMenus.close();
          searchController?.close();
          catalogPanels?.close();
          sharePanel?.close();
          zonaDraw?.cerrarAviso();
          gemelo?.plegarPanel();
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
      })
    : undefined;

  let measurementTools: ReturnType<typeof createMeasurementTools> | undefined;
  if (
    conMediciones &&
    getHerramientasDeMenu(MEDICIONES, "mediciones", "2d").length > 0
  ) {
    // Mediciones y la zona no se dibujan a la vez.
    measurementTools = createMeasurementTools(map, root, () => zonaDraw?.cancelar());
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
  let lod1ColorMode: Lod1ColorMode = enlace.tema ?? "use";
  /** Ámbito del enlace; solo hasta que termina la carga. */
  let lod1AmbitoPendiente = enlace.ambito;
  /** Ámbito de análisis: la única copia; selector, Resumen, capa, aviso y enlace la leen. */
  let lod1AmbitoActivo: string | null = null;
  /** Primer ámbito del registro: el que se omite en los enlaces. */
  let lod1PrimerAmbito: string | null = null;
  /** Filtros del enlace sin validar; solo hasta que termina la carga. */
  let lod1FiltrosPendientes = enlace.filtros;
  /** Filtros del ámbito activo: la única copia. */
  let lod1Filtros: Lod1Filtros = LOD1_SIN_FILTROS;
  /** Edificios que los cumplen, para el mapa y la ficha; `null` sin filtros. */
  let lod1Cumplen: ReadonlySet<string> | null = null;
  let lod1DwellingScale: Lod1DwellingScale | null = null;
  let lod1StatsPoints: Lod1StatsPoint[] | null = null;
  let lod1LoadPromise: Promise<void> | null = null;
  let lod1AddressState: "idle" | "pending" | "ready" | "unavailable" = "idle";
  let lod1Enrichment: Lod1EnrichmentController | undefined;
  let zonaDraw: ControladorZona | undefined;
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

  const errorServicio = root.querySelector<HTMLElement>("#viewer-service-error");
  let teselasCargadas = 0;
  let erroresTesela = 0;
  let esperaTeselas: ReturnType<typeof setTimeout> | undefined;
  let esperaSinRespuesta: ReturnType<typeof setTimeout> | undefined;

  /** Estado de error visible si la malla del IGN no responde (spec, escenario 7). */
  const MENSAJE_ERROR_SERVICIO =
    "No se pudo cargar la malla 3D del IGN. Consulta la ficha de la aplicación.";
  function mostrarErrorServicio(visible: boolean): void {
    if (!errorServicio || errorServicio.hidden === !visible) {
      return;
    }
    errorServicio.hidden = !visible;
    if (visible) {
      status.textContent = MENSAJE_ERROR_SERVICIO;
    } else if (status.textContent === MENSAJE_ERROR_SERVICIO) {
      status.textContent = "Teselas 3D PNOA cargadas.";
    }
  }

  /** Una petición retenida no genera error: el aviso sale al agotar el plazo. */
  function vigilarFaltaDeRespuesta(): void {
    if (!conPnoa) {
      return;
    }
    esperaSinRespuesta ??= setTimeout(() => {
      if (teselasCargadas === 0) {
        mostrarErrorServicio(true);
      }
    }, ESPERA_SIN_RESPUESTA_MS);
  }

  /**
   * Con tres errores y ninguna tesela visible, el aviso es inmediato. Con menos (por
   * ejemplo, si solo falla el subtileset de Córdoba) se da un margen a las demás.
   */
  function registrarEventoTesela(cargada: boolean): void {
    if (cargada) {
      teselasCargadas += 1;
      clearTimeout(esperaTeselas);
      clearTimeout(esperaSinRespuesta);
      mostrarErrorServicio(false);
      return;
    }
    erroresTesela += 1;
    if (teselasCargadas > 0) {
      return;
    }
    if (erroresTesela >= 3) {
      mostrarErrorServicio(true);
    } else {
      esperaTeselas ??= setTimeout(() => {
        if (teselasCargadas === 0) {
          mostrarErrorServicio(true);
        }
      }, ESPERA_TESELAS_MS);
    }
  }

  /** Comprobación del `tileset.json` al abrir: el fallo del servicio no depende de los eventos de deck.gl. */
  function comprobarServicioPnoa(): void {
    if (!conPnoa || typeof fetch !== "function") {
      return;
    }
    void fetch(PNOA_TILESET_URL, { method: "GET", cache: "force-cache" })
      .then(
        async (respuesta) => respuesta.ok && esTilesetValido(await respuesta.json()),
      )
      .catch(() => false)
      .then((disponible) => {
        if (!disponible) {
          mostrarErrorServicio(true);
        }
      });
  }

  if (conPnoa) {
    // deck.gl no captura el fallo de red ni la respuesta de error del `tileset.json`: se traduce al estado de error.
    window.addEventListener("unhandledrejection", (evento) => {
      if (teselasCargadas === 0 && esFalloServicioPnoa(evento.reason)) {
        evento.preventDefault();
        mostrarErrorServicio(true);
      } else if (teselasCargadas === 0 && evento.reason instanceof SyntaxError) {
        // Una respuesta que no es JSON llega sin su URL: se confirma con el propio servicio.
        evento.preventDefault();
        console.error("Respuesta no válida al cargar la vista 3D.", evento.reason);
        comprobarServicioPnoa();
      }
    });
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
      registrarEventoTesela,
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
      // Encima de los edificios, y aparte: un vértice no rehace su capa.
      if (lod1Api) {
        layers.push(
          ...lod1Api.createLod1ZonaLayers(
            lod1Filtros.zona,
            zonaDraw?.borrador() ?? null,
          ),
        );
      }
    }
    if (activeView === "3d" && createSearchHighlightLayers) {
      layers.push(...createSearchHighlightLayers(searchResult));
    }
    overlay.setProps({ layers });
  }

  /** Los gráficos hacen de leyenda; de la del mapa solo queda «Sin dato». */
  function actualizarLeyendaLod1(): void {
    dashboard?.setSinAnio(
      lod1Collection?.features.some(
        (feature) => feature.properties.construction_year === null,
      ) ?? false,
    );
  }

  function cambiarTematica(mode: Lod1ColorMode): void {
    if (mode === lod1ColorMode) {
      return;
    }
    lod1ColorMode = mode;
    actualizarCapaLod1();
    status.textContent = `Temática del mapa: ${NOMBRE_TEMATICA[mode]}.`;
  }

  function seleccionarEdificio(
    buildingId: string | null,
    origen: { abridor?: HTMLElement } = {},
  ): void {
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
      actualizarNotaFichaLod1();
      fichaAbridor = origen.abridor ?? null;
      gemelo?.alSeleccionarEdificio();
      // Después: cerrar la tabla de atributos también se anuncia.
      status.textContent = `Edificio ${feature.properties.building_id} seleccionado.`;
      gemelo?.mostrarEnMapa(lod1FeatureCenter(feature));
      if (origen.abridor) {
        gemelo?.enfocarFicha();
      }
    } else {
      lod1Ui?.clear();
      gemelo?.alDeseleccionar();
      if (!buildingId && lod1Api && capaActiva["lod1-noroeste"]) {
        status.textContent = "Selección de edificio limpiada.";
      }
    }
    actualizarCapaLod1();
  }

  function cerrarFicha(): void {
    if (!lod1SelectedId || !lod1Ui?.isOpen()) {
      return;
    }
    const devolverFoco = gemelo?.prepararCierreDeFicha(fichaAbridor);
    fichaAbridor = null;
    seleccionarEdificio(null);
    devolverFoco?.();
  }

  /** El panel estrecho y las herramientas no se ven a la vez. */
  function cerrarHerramientas(incluirTabla: boolean): void {
    toolMenus.close();
    searchController?.close();
    basemapUi?.close();
    catalogPanels?.close();
    sharePanel?.close();
    zonaDraw?.cerrarAviso();
    if (incluirTabla) tablaAtributos?.cerrar();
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
      (buildingId) => {
        // Dibujando, la pulsación pone un vértice, también la que cierra la zona.
        if (zonaDraw?.consumeClic()) return;
        if (gemelo) gemelo.trasPulsacion(() => seleccionarEdificio(buildingId));
        else seleccionarEdificio(buildingId);
      },
      {
        colorMode: lod1ColorMode,
        dwellingScale: lod1DwellingScale,
        extruded: activeView === "3d",
        pickable: !queryActive,
        overTiles: true,
        ambitoId: lod1AmbitoActivo,
        destacados: lod1Cumplen,
      },
    );
    actualizarCapasOverlay();
  }

  const dashboard = conLod1
    ? createLod1Dashboard(root, {
        onThemeChange: cambiarTematica,
        onFiltrar: (cambio) => aplicarFiltros(cambio(lod1Filtros)),
      })
    : undefined;
  dashboard?.setTheme(lod1ColorMode);
  const gemelo = conLod1
    ? setupGemeloDashboard(root, map, {
        onAmbitoChange: (ambitoId) => cambiarAmbito(ambitoId),
        onCenter: () => centrarEnAmbito(),
        onCerrarFicha: () => cerrarFicha(),
        onCerrarHerramientas: cerrarHerramientas,
      })
    : undefined;
  if (conLod1) {
    zonaDraw = createZoneDraw(root, map, {
      vista: () => activeView,
      onInicio: () => {
        measurementTools?.cancelar();
        cerrarHerramientas(true);
        gemelo?.plegarPanel();
      },
      onAviso: () => {
        cerrarHerramientas(false);
        gemelo?.plegarPanel();
      },
      onCambiarA2d: () =>
        root.querySelector<HTMLButtonElement>('.view-button[data-view="2d"]')?.click(),
      onBorrador: actualizarCapasOverlay,
      // Sobre los filtros vigentes al terminar, no al empezar.
      onTerminar: (zona) => aplicarFiltros({ ...lod1Filtros, zona }),
      anunciar: (mensaje) => {
        status.textContent = mensaje;
      },
    });
  }
  const fichaEdificio = {
    buscar: (referencia: string): string | null =>
      (lod1Ui &&
        lod1Collection?.features.find(
          (item) => item.properties.building_id.slice(0, 14) === referencia,
        )?.properties.building_id) ||
      null,
    abrir: (buildingId: string, abridor: HTMLElement): void =>
      seleccionarEdificio(buildingId, { abridor }),
  };

  searchController = setupViewerSearch(root, map, {
    ...(conLod1 ? { fichaEdificio } : {}),
    initialView: estadoInicial.vista,
    cobertura,
    onFueraDeCobertura: (mensaje) => {
      status.textContent = mensaje;
      avisarBusqueda(mensaje);
    },
    onOpen: () => {
      avisarBusqueda(null);
      toolMenus.close();
      basemapUi?.close();
      catalogPanels?.close();
      sharePanel?.close();
      zonaDraw?.cerrarAviso();
      gemelo?.plegarPanel();
    },
    onResultChange: (result) => {
      searchResult = result;
      avisarBusqueda(null);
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
          lod1Collection = collection;
          lod1PrimerAmbito = load.primero;
          lod1AmbitoActivo =
            (
              load.ambitos.find((item) => item.id === lod1AmbitoPendiente) ??
              load.ambitos[0]
            )?.id ?? null;
        }
        lod1StatsPoints ??= buildLod1StatsPoints(collection);
      })().finally(() => {
        lod1LoadPromise = null;
      });
    }
    return lod1LoadPromise;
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
    const hayEdificios = lod1StatsPoints.some(
      (point) =>
        point.feature.properties.ambito?.id === lod1AmbitoActivo &&
        lod1PointInBounds(point.lon, point.lat, bounds),
    );
    warning.hidden = hayEdificios;
  }

  function ambitoActivo(): Lod1Ambito | undefined {
    return lod1Ambitos.loaded.find((item) => item.id === lod1AmbitoActivo);
  }

  /** Solo al terminar la carga y al cambiar de ámbito o de filtros. */
  function actualizarResumenLod1(): void {
    const ambito = ambitoActivo();
    if (!capaActiva["lod1-noroeste"] || !lod1Collection || !ambito) {
      return;
    }
    dashboard?.update(
      summarizeLod1Ambito(lod1Collection, ambito.id, {
        dwellingScale: lod1DwellingScale,
      }),
      ambito,
      resumirCalidadLod1Ambito(lod1Collection, ambito.id),
      hayFiltros(lod1Filtros)
        ? summarizeLod1Filtros(
            lod1Collection,
            ambito.id,
            lod1Filtros,
            lod1ResumenContexto(lod1Collection, lod1DwellingScale),
          )
        : undefined,
    );
  }

  /** Fija los filtros y recalcula los edificios que los cumplen; no redibuja. */
  function fijarFiltrosLod1(filtros: Lod1Filtros): void {
    lod1Filtros = filtros;
    zonaDraw?.setZona(filtros.zona);
    lod1Cumplen =
      hayFiltros(filtros) && lod1Collection && lod1AmbitoActivo
        ? lod1Destacados(lod1Collection, lod1AmbitoActivo, filtros, lod1DwellingScale)
        : null;
  }

  function actualizarNotaFichaLod1(): void {
    const feature = lod1Collection?.features.find(
      (item) => item.properties.building_id === lod1SelectedId,
    );
    lod1Ui?.setFueraDeFiltros(
      lod1Cumplen !== null &&
        feature?.properties.ambito?.id === lod1AmbitoActivo &&
        !lod1Cumplen.has(feature!.properties.building_id),
    );
  }

  /** «N de M edificios.» sobre el ámbito activo. */
  function recuentoFiltradoLod1(): string {
    const total =
      lod1Collection?.features.filter(
        (feature) => feature.properties.ambito?.id === lod1AmbitoActivo,
      ).length ?? 0;
    const formato = new Intl.NumberFormat("es-ES", { useGrouping: true });
    return `${formato.format(lod1Cumplen?.size ?? total)} de ${formato.format(total)} edificios.`;
  }

  /** Filtrar no mueve la cámara, la temática ni el ámbito. */
  function aplicarFiltros(filtros: Lod1Filtros): void {
    fijarFiltrosLod1(filtros);
    actualizarCapaLod1();
    actualizarResumenLod1();
    actualizarNotaFichaLod1();
    status.textContent = recuentoFiltradoLod1();
  }

  /** Valida con los datos ya cargados los filtros del enlace; devuelve sus avisos. */
  function aplicarFiltrosDelEnlace(ambitoDisponible: boolean): string[] {
    const pendientes = lod1FiltrosPendientes;
    lod1FiltrosPendientes = undefined;
    if (!pendientes || !lod1Collection) {
      return [];
    }
    if (!ambitoDisponible) {
      return [
        "Los filtros del enlace se han ignorado porque su ámbito no está disponible.",
      ];
    }
    const { minYear, maxYear } = lod1ResumenContexto(lod1Collection, lod1DwellingScale);
    const { filtros, invalidos } = leerLod1Filtros(pendientes, {
      tramos: lod1Tramos(lod1DwellingScale),
      decadas: lod1Decadas(minYear, maxYear),
    });
    fijarFiltrosLod1(filtros);
    return LOD1_FILTRO_CLAVES.filter((clave) => invalidos.includes(clave)).map(
      (clave) =>
        `El filtro de ${NOMBRE_FILTRO[clave]} del enlace no es válido y se ha ignorado.`,
    );
  }

  /**
   * Centra en el ámbito activo, descontando lo que tapa el mapa, y lo anuncia.
   * MapLibre omite la animación con movimiento reducido.
   */
  function centrarEnAmbito(inmediato = false): void {
    const ambito = ambitoActivo();
    if (!capaActiva["lod1-noroeste"] || !ambito || !gemelo) {
      return;
    }
    status.textContent = `Vista centrada en ${ambito.nombre}.`;
    // El piloto conserva el giro y la inclinación de su configuración por vista.
    const propia =
      ambito.id === "noroeste" ? configEfectiva("lod1-noroeste", activeView) : null;
    const [west, south, east, north] = ambito.bbox;
    map.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      {
        padding: gemelo.paddingDeEncuadre(),
        maxZoom: 17,
        bearing: propia?.bearing ?? 0,
        pitch: activeView === "3d" ? (propia?.pitch ?? 55) : 0,
        ...(inmediato ? { duration: 0 } : {}),
      },
    );
  }

  function cambiarAmbito(ambitoId: string): void {
    if (ambitoId === lod1AmbitoActivo) {
      return;
    }
    lod1AmbitoActivo = ambitoId;
    // El anuncio es el del centrado.
    zonaDraw?.cancelar(false);
    fijarFiltrosLod1(LOD1_SIN_FILTROS);
    if (lod1SelectedId) gemelo?.alDeseleccionar();
    lod1SelectedId = null;
    lod1Ui?.clear();
    // Hasta que la cámara llegue, el aviso no se puede evaluar.
    const warning = root.querySelector<HTMLElement>("#lod1-frame-warning");
    if (warning) {
      warning.hidden = true;
    }
    centrarEnAmbito();
    actualizarCapaLod1();
    actualizarResumenLod1();
  }

  function crearControlesLod1(): void {
    const api = lod1Api;
    if (!api) {
      return;
    }
    lod1Ui ??= api.createLod1SelectionPanel(root, { onClose: () => cerrarFicha() });
    lod1Ui.setEnabled(true);
    gemelo?.setAmbitos(lod1Ambitos.loaded, lod1Ambitos.unavailable);
    if (lod1AmbitoActivo) {
      gemelo?.setAmbito(lod1AmbitoActivo);
    }
    gemelo?.habilitar(true);
    zonaDraw?.setEnabled(true);
    lod1Ui.setAddressStatus(
      lod1AddressState === "ready" || lod1AddressState === "unavailable"
        ? lod1AddressState
        : "pending",
    );
    actualizarLeyendaLod1();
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
      asegurarOverlay(() => api.createLod1Overlay());
      crearControlesLod1();
      const avisoAmbito =
        lod1AmbitoPendiente && lod1AmbitoPendiente !== lod1AmbitoActivo
          ? "El ámbito del enlace no está disponible."
          : null;
      // Sin `ambito`, el enlace se refiere al primero del registro.
      const avisosFiltros = aplicarFiltrosDelEnlace(
        (lod1AmbitoPendiente ?? lod1PrimerAmbito) === lod1AmbitoActivo,
      );
      if (avisosFiltros.length > 0) {
        sumarAvisos(avisosFiltros);
        mostrarAviso();
      }
      lod1AmbitoPendiente = undefined;
      // Con `cam` manda el enlace; las capas del enlace conservan su encuadre del piloto.
      const centrar =
        !camaraEnlace && (lod1AmbitoActivo !== "noroeste" || refsEnlace.length === 0);
      if (centrar) {
        centrarEnAmbito(true);
      }
      actualizarCapaLod1();
      actualizarResumenLod1();
      // Con la cámara en camino, el aviso lo evalúa `moveend` al llegar.
      if (!centrar) {
        actualizarAvisoEncuadreLod1();
      }
      const estadoCargado =
        activeView === "3d"
          ? `LOD1 cargado: ${collection.features.length} edificios de ${lod1Ambitos.loaded.length} ámbitos. Haz clic en un volumen para consultar la ficha del edificio.`
          : `LOD1 cargado: ${collection.features.length} edificios de ${lod1Ambitos.loaded.length} ámbitos en vista cenital. Haz clic en un edificio para consultar su ficha.`;
      searchController?.actualizarFicha();
      status.textContent = [
        mensajePrevio,
        avisoAmbito,
        ...avisosFiltros,
        estadoCargado,
        lod1Cumplen ? recuentoFiltradoLod1() : null,
      ]
        .filter(Boolean)
        .join(" ");
      iniciarEnriquecimientoLod1();
    } catch (error) {
      console.error("No se pudo cargar el LOD1.", error);
      if (token !== lod1Token) {
        return;
      }
      capaActiva["lod1-noroeste"] = false;
      lod1Layer = undefined;
      lod1SelectedId = null;
      lod1Ui?.setEnabled(false);
      gemelo?.habilitar(false);
      zonaDraw?.setEnabled(false);
      sincronizarAtribucion(activeView);
      actualizarCapasOverlay();
      const mensajeError =
        "No se pudieron cargar los edificios LOD1. Puedes reintentarlo; el resto del visor sigue disponible.";
      status.textContent = mensajePrevio
        ? `${mensajePrevio} ${mensajeError}`
        : mensajeError;
      dashboard?.setError(mensajeError, reintentarLod1);
    }
  }

  /** Repite la carga sin recargar la página. */
  function reintentarLod1(): void {
    capaActiva["lod1-noroeste"] = true;
    sincronizarAtribucion(activeView);
    dashboard?.setLoading();
    status.textContent = "Cargando LOD1…";
    void cargarYMostrarLod1(++lod1Token);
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
    pnoaCoordinateTools.setAvailable(capaActiva["pnoa-3d"], "");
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
    // El menú Mediciones sigue visible en 3D: avisa de que solo mide en 2D.
    const noDisponible = root.querySelector<HTMLElement>("#measurement-unavailable");
    if (noDisponible) {
      noDisponible.hidden = view === "2d";
    }
  }

  const aplicarConfiguracion = (
    view: Vista,
    immediate: boolean,
    preserveCamera: boolean,
  ): void => {
    const viewConfig = configDe(view);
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
      /** La cámara ya es la del enlace: solo se fijan los límites de zoom. */
      camaraDelEnlace?: boolean;
    } = {},
  ): Promise<void> => {
    activeView = view;
    const token = ++viewToken;
    const is3d = view === "3d";
    if (!options.preserveMenus) {
      toolMenus.close();
      basemapUi?.close();
      sharePanel?.close();
    }
    sincronizarAtribucion(view);
    searchController?.setView(view);
    const zonaCancelada = zonaDraw?.alCambiarVista(view);
    actualizarGruposVista(view);
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    }
    if (options.camaraDelEnlace) {
      const limites = calcularCamaraVista(view, configDe(view), null);
      map.setMinZoom(limites.zoomMin);
      map.setMaxZoom(limites.zoomMax);
    } else {
      aplicarConfiguracion(
        view,
        Boolean(options.immediate),
        Boolean(options.preserveCamera),
      );
    }
    measurementTools?.setEnabled(!is3d);

    if (!is3d) {
      pnoaCoordinateTools?.setEnabled(false);
      if (capaActiva["lod1-noroeste"] && lod1Collection && lod1Api) {
        actualizarCapaLod1();
      } else {
        actualizarCapasOverlay();
      }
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
        : "Vista 3D.";
    if (zonaCancelada) {
      status.textContent = `Dibujo de la zona cancelado. ${status.textContent}`;
    }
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
    comprobarServicioPnoa();
    vigilarFaltaDeRespuesta();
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
      const token = ++lod1Token;
      status.textContent = "Cargando LOD1…";
      void cargarYMostrarLod1(token, estadoInicial.mensaje);
      return;
    }
    // Con capas que abrir, los avisos del enlace van delante de su resumen.
    if (estadoInicial.mensaje && !conResumen) {
      status.textContent = estadoInicial.mensaje;
    }
  }

  function inicializarVista(): void {
    if (vistaInicializada) {
      return;
    }
    vistaInicializada = true;
    if (estadoInicial.vista === "3d") {
      const vista = setView(estadoInicial.vista, {
        immediate: true,
        preserveMenus: true,
        camaraDelEnlace: Boolean(camaraEnlace),
      });
      // La cámara inicial ya está puesta: el encuadre de las capas va después.
      encuadrePendiente?.();
      void vista.then(() => {
        finalizarEstadoInicial();
      });
      return;
    }
    actualizarGruposVista(estadoInicial.vista);
    if (!estadoInicial.mensaje && !capaActiva["lod1-noroeste"] && !conResumen) {
      status.textContent = `Mapa base: ${nombreMapaBase()} · vista 2D.`;
    }
    finalizarEstadoInicial();
  }

  function prepararMapa(): void {
    estiloListo = true;
    flushPendingBasemap();
    inicializarVista();
  }

  root
    .querySelector<HTMLButtonElement>("[data-measure-switch-2d]")
    ?.addEventListener("click", () => {
      root.querySelector<HTMLButtonElement>('.view-button[data-view="2d"]')?.click();
      // El menú se cierra con el botón pulsado dentro.
      root
        .querySelector<HTMLButtonElement>('[aria-controls="menu-mediciones"]')
        ?.focus();
    });

  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      if (view === "2d" || view === "3d") {
        const url = normalizarUrlAplicacion(
          app,
          { vista: view, menuInicial: estadoInicial.menuInicial },
          window.location.search,
        );
        window.history.replaceState(null, "", url);
        void setView(view, { preserveCamera: true });
      }
    });
  }

  // Las cifras no dependen del encuadre: el mapa solo actualiza el aviso.
  map.on("moveend", actualizarAvisoEncuadreLod1);
  map.on("zoomend", actualizarAvisoEncuadreLod1);

  map.on("error", ({ error }) => {
    console.error("Error al cargar los recursos geográficos del visor.", error);
    status.textContent =
      "No se pudo cargar el mapa. Comprueba la conexión o el servicio de mapa base.";
  });

  map.on("click", (event) => {
    if (zonaDraw?.consumeClic()) return;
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

  let gestorCatalogo: GestorCapasCatalogo | null = null;
  /** Capas tal como las abrió la temática, para detectar el primer cambio. */
  let capasAbiertas: readonly { ref: string; visible: boolean }[] = [];
  let encuadrePendiente: (() => void) | null = null;

  /** Mismas capas, orden y visibilidad; un fallo de descarga no es un cambio. */
  const comoSeAbrio = (capas: CapaCatalogo[]): boolean =>
    capas.length === capasAbiertas.length &&
    capas.every((capa, indice) => {
      const abierta = capasAbiertas[indice]!;
      const visible =
        capa.visible ||
        (abierta.visible && Boolean(gestorCatalogo?.apagadaPorFallo(capa.ref)));
      return capa.ref === abierta.ref && visible === abierta.visible;
    });

  const sincronizarUrlCatalogo = (capas: CapaCatalogo[]): void => {
    const url = new URL(window.location.href);
    if (tematicaEnUrl) {
      if (comoSeAbrio(capas)) return;
      tematicaEnUrl = false;
      url.searchParams.delete("tematica");
    }
    const refs = serializarReferencias(capas);
    if (refs) {
      url.searchParams.set(CATALOGO_PARAM, refs);
    } else {
      url.searchParams.delete(CATALOGO_PARAM);
    }
    const ocultas = capas.filter((capa) => !capa.visible).map((capa) => capa.ref);
    if (ocultas.length > 0) {
      url.searchParams.set("ocultas", ocultas.join(","));
    } else {
      url.searchParams.delete("ocultas");
    }
    window.history.replaceState(null, "", url);
  };

  /** Cámara real; con márgenes activos (tabla abierta) toma el centro de la pantalla. */
  const camaraActual = (): Camara => {
    const padding = map.getPadding?.();
    let centro = map.getCenter();
    if (padding && Object.values(padding).some((margen) => margen > 0)) {
      const contenedor = map.getContainer();
      centro = map.unproject([contenedor.clientWidth / 2, contenedor.clientHeight / 2]);
    }
    return {
      lon: centro.lng,
      lat: centro.lat,
      zoom: map.getZoom(),
      bearing: map.getBearing(),
      pitch: map.getPitch(),
    };
  };

  // El menú se consulta antes de abrir el panel, que lo cierra.
  let menuAlCompartir: "mediciones" | null = null;
  const sharePanel = setupSharePanel(root, {
    onOpen: () => {
      menuAlCompartir =
        root
          .querySelector('.tool-group-toggle[aria-controls="menu-mediciones"]')
          ?.getAttribute("aria-expanded") === "true"
          ? "mediciones"
          : null;
      toolMenus.close();
      searchController?.close();
      basemapUi?.close();
      catalogPanels?.close();
      zonaDraw?.cerrarAviso();
      gemelo?.plegarPanel();
    },
    incluyeZona: () =>
      lod1FiltrosPendientes
        ? lod1FiltrosPendientes.zona !== undefined
        : lod1Filtros.zona !== null,
    crearEnlace: () =>
      new URL(
        serializarVista(app, {
          camara: camaraActual(),
          vista: activeView,
          vistaPorDefecto: vistaInicialDeComposicion(app),
          base: basemapUi?.getSelected(),
          // Antes de cargar el índice, las capas que pide el enlace.
          capas:
            gestorCatalogo?.capas() ??
            refsEnlace.map((ref) => ({ ref, visible: !enlace.ocultas.includes(ref) })),
          tema: lod1ColorMode,
          ambito:
            lod1AmbitoPendiente ??
            (lod1AmbitoActivo === lod1PrimerAmbito ? null : lod1AmbitoActivo),
          filtros:
            lod1FiltrosPendientes ??
            serializarLod1Filtros(lod1Filtros, lod1Tramos(lod1DwellingScale)),
          menu: menuAlCompartir,
        }),
        window.location.href,
      ).href,
  });

  // Las capas de una temática no se conocen hasta cargar el índice.
  const botonCompartir = root.querySelector<HTMLButtonElement>("#share-toggle");
  if (botonCompartir && tematicaEnUrl) botonCompartir.disabled = true;
  const habilitarCompartir = (): void => {
    if (botonCompartir) botonCompartir.disabled = false;
  };

  /** Abre a la vez las capas del enlace o de la temática y las anuncia juntas. */
  const abrirCapasIniciales = (
    catalogo: Catalogo,
    gestor: GestorCapasCatalogo,
  ): void => {
    const tema = catalogo.temas.find((item) => item.id === enlace.tematica);
    const delTema = tema ? capasDeTema(catalogo, tema.id) : null;
    if (enlace.tematica && !delTema) {
      tematicaEnUrl = false;
      const url = new URL(window.location.href);
      url.searchParams.delete("tematica");
      window.history.replaceState(null, "", url);
      sumarAvisos(["La temática del enlace no existe."]);
      status.textContent = estadoInicial.mensaje;
      mostrarAviso();
      return;
    }
    const refs = delTema?.map((capa) => capa.ref) ?? refsEnlace;
    if (!delTema && refs.length === 0) return;
    let inexistentes: string | null = null;
    if (refs.some((ref) => !buscarRecurso(catalogo, ref))) {
      inexistentes = "El enlace incluye recursos que no existen en el catálogo.";
      sumarAvisos([inexistentes]);
      mostrarAviso();
    }
    capasAbiertas = delTema ?? [];
    const carga = gestor.cargarVarias(refs, {
      encuadrar: false,
      ocultas:
        delTema?.filter((capa) => !capa.visible).map((capa) => capa.ref) ??
        enlace.ocultas,
    });
    // Con `cam`, el encuadre lo fija el enlace.
    if (!camaraEnlace) {
      const visibles = gestor.capas().filter((capa) => capa.visible);
      const encuadradas = (visibles.length ? visibles : gestor.capas()).map(
        (capa) => capa.ref,
      );
      encuadrePendiente = () => {
        encuadrePendiente = null;
        gestor.encuadrarVarias(encuadradas);
      };
      // En 3D, la cámara inicial se aplica con el estilo y pisaría el encuadre.
      if (estadoInicial.vista === "2d" || vistaInicializada) encuadrePendiente();
    }
    if (delTema && !window.matchMedia?.(PANTALLA_ESTRECHA).matches) {
      catalogPanels?.abrirCapas();
    }
    void carga.then((fallidas) => {
      const capas = gestor.capas();
      const nombres = fallidas.map(
        (ref) => buscarRecurso(catalogo, ref)?.recurso.nombre ?? ref,
      );
      // El Gemelo anuncia los avisos del enlace junto a los edificios.
      const avisos = capaActiva["lod1-noroeste"] ? inexistentes : estadoInicial.mensaje;
      status.textContent = [
        avisos,
        capas.length ? resumenApertura(tema?.nombre, capas, nombres) : null,
      ]
        .filter(Boolean)
        .join(" ");
    });
  };

  if (conCatalogo)
    void cargarCatalogo()
      .then((catalogo: Catalogo) => {
        const gestor = crearGestorCapasCatalogo(map, catalogo, {
          onChange: (capas) => {
            sincronizarUrlCatalogo(capas);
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
        gestorCatalogo = gestor;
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
            onCambio: () => {
              catalogPanels?.refrescar();
              if (tablaAtributos?.abiertaRef()) gemelo?.plegarPanel();
            },
            devolverFoco: (ref) => catalogPanels?.enfocarTabla(ref),
          });
        }
        // Registrado aparte del clic de LOD1; solo abre si ninguna otra herramienta
        // consume el clic (mediciones, consulta PNOA 3D, selección de edificio LOD1).
        map.on("click", (event) => {
          if (
            (zonaDraw?.consumeClic() ?? false) ||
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
            sharePanel?.close();
            zonaDraw?.cerrarAviso();
            gemelo?.plegarPanel();
          },
        });
        abrirCapasIniciales(catalogo, gestor);
        habilitarCompartir();
      })
      .catch((error: unknown) => {
        console.error("No se pudo cargar el catálogo en el visor.", error);
        // La barra conserva `tematica`, para poder recargar.
        habilitarCompartir();
        status.textContent = [
          conResumen ? estadoInicial.mensaje : null,
          "No se pudo cargar el catálogo de datos.",
        ]
          .filter(Boolean)
          .join(" ");
      });

  map.on("style.load", prepararMapa);
  map.on("load", prepararMapa);
  if (map.isStyleLoaded()) {
    prepararMapa();
  }
}
