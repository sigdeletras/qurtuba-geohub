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
import {
  configEfectiva,
  construirUrlVisor,
  getAplicacionesDisponibles,
  getHerramientasDeAplicacion,
  getHerramientasDeMenu,
  getMenusDeAplicacion,
  getVistasDeAplicacion,
  resolverEstadoVisor,
  type Aplicacion,
  type MenuHerramientas,
  type Herramienta,
  type Vista,
} from "./apps";
import { PNOA_TILESET_URL, LOD1_NOROESTE_URL } from "./viewer-sources";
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
import { createMeasurementTools } from "./viewer-measurements-2d";
import type {
  Lod1BuildingFeature,
  Lod1Collection,
  Lod1ColorMode,
  Lod1DwellingScale,
  Lod1EditionScale,
  Lod1SelectionPanel,
} from "./viewer-lod1";
import { LOD1_USE_COLORS, LOD1_USE_LEGEND, rgbaCss } from "./viewer-lod1-legend";
import {
  buildLod1StatsPoints,
  createLod1StatsPanel,
  summarizeLod1Visible,
  type Lod1StatsPanel,
  type Lod1StatsPoint,
} from "./viewer-lod1-stats";
import {
  CATASTRO_ICON,
  COPY_ICON,
  setupViewerSearch,
  type ViewerSearchController,
} from "./viewer-search";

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
  "seleccionar-edificio":
    '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/></svg>',
};

const SHEET_ICON =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';

const SEARCH_ICON =
  '<svg class="viewer-search-toggle-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>';

const STATS_ICON =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';

function renderLod1StatsToggle(): string {
  return `<button type="button" class="tool-button" id="lod1-stats-toggle" aria-expanded="false" aria-controls="lod1-stats-panel" aria-label="Mostrar u ocultar el resumen de la zona visible" title="Resumen de la zona visible">${STATS_ICON}<span class="tool-label">Resumen</span></button>`;
}

function renderLod1StatsPanel(aplicacion: Aplicacion | null): string {
  if (aplicacion?.recurso3d !== "lod1") {
    return "";
  }
  return `
    <aside class="lod1-stats" id="lod1-stats-panel" aria-labelledby="lod1-stats-heading" hidden>
      <header class="lod1-stats-header">
        <div>
          <p class="lod1-stats-kicker">Zona visible</p>
          <h2 id="lod1-stats-heading">Resumen de edificios</h2>
        </div>
        <button type="button" class="lod1-stats-close" id="lod1-stats-close" aria-label="Cerrar resumen de la zona visible" title="Cerrar">×</button>
      </header>
      <p class="lod1-stats-scope" id="lod1-stats-scope" role="status" aria-live="polite"></p>
      <dl class="lod1-stats-kpis" id="lod1-stats-kpis"></dl>
      <div class="lod1-stats-charts" id="lod1-stats-charts"></div>
      <details class="lod1-stats-table" id="lod1-stats-table-details">
        <summary>Ver datos en tabla</summary>
        <div class="lod1-stats-table-content" id="lod1-stats-table"></div>
      </details>
      <p class="lod1-stats-note">Resumen calculado en tu navegador sobre los edificios publicados del piloto dentro del encuadre. Los 7 edificios excluidos por falta de altimetría no se incluyen; no es una estadística oficial.</p>
    </aside>
  `;
}

function renderLod1Legend(): string {
  return `
    <div class="lod1-legend" role="group" aria-label="Leyenda: Uso del edificio">
      <p class="lod1-legend-title" id="lod1-legend-title">Uso del edificio</p>
      <ul class="lod1-legend-list" id="lod1-legend-list">
        ${LOD1_USE_LEGEND.map(
          ({ use, label }) =>
            `<li><span class="lod1-legend-swatch" style="background:${rgbaCss(
              LOD1_USE_COLORS[use],
            )}"></span>${label}</li>`,
        ).join("")}
      </ul>
    </div>
  `;
}

function renderSearchToggle(): string {
  return `
    <button type="button" class="viewer-search-toggle" id="viewer-search-toggle" aria-expanded="false" aria-controls="viewer-search-panel" aria-label="Abrir buscador geográfico" title="Buscar">
      ${SEARCH_ICON}<span class="viewer-search-toggle-label">Buscar</span>
    </button>
  `;
}

function renderSearchPanel(): string {
  return `
    <section class="viewer-search" id="viewer-search-panel" aria-label="Búsqueda geográfica" hidden>
      <form class="viewer-search-form" role="search" novalidate>
        <label class="visually-hidden" for="viewer-search-input">Buscar dirección, lugar, referencia catastral o coordenadas</label>
        <div class="viewer-search-field">
          <svg class="viewer-search-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
          <input id="viewer-search-input" type="search" role="combobox" aria-autocomplete="list" aria-controls="viewer-search-results" aria-expanded="false" placeholder="Buscar dirección, lugar o coordenadas" autocomplete="off" spellcheck="false">
          <button type="button" id="viewer-search-help-toggle" class="viewer-search-icon-button" aria-expanded="false" aria-controls="viewer-search-help" aria-label="Mostrar ayuda de búsqueda" title="Ayuda">?</button>
          <button type="button" id="viewer-search-clear" class="viewer-search-clear" aria-label="Limpiar búsqueda" title="Limpiar búsqueda">×</button>
          <button type="button" id="viewer-search-panel-close" class="viewer-search-icon-button" aria-label="Cerrar buscador" title="Cerrar buscador">×</button>
        </div>
        <div id="viewer-search-help" class="viewer-search-help" role="region" aria-label="Ejemplos de búsqueda" tabindex="-1" hidden>
          <p class="viewer-search-help-title">Ejemplos</p>
          <dl>
            <dt>Dirección o lugar</dt><dd><code>Calle Plata 2</code> · <code>Plaza de las Tendillas</code></dd>
            <dt>Portal</dt><dd><code>Avenida de Medina Azahara 1</code></dd>
            <dt>Referencia catastral</dt><dd><code>6250102UG4965S</code></dd>
            <dt>WGS84 (EPSG:4326)</dt><dd>Longitud, latitud: <code>-4.7794, 37.8847</code></dd>
            <dt>UTM 30N (EPSG:25830)</dt><dd>X (Este), Y (Norte): <code>343522.9, 4194514.7</code></dd>
          </dl>
          <p class="viewer-search-help-note">No inviertas el orden de los ejes. La búsqueda se limita al término municipal de Córdoba.</p>
        </div>
        <ul id="viewer-search-results" class="viewer-search-results" role="listbox" aria-label="Sugerencias de búsqueda" hidden></ul>
      </form>
      <p id="viewer-search-status" class="viewer-search-status" role="status" aria-live="polite"></p>
    </section>
  `;
}

function renderSelectedResult(): string {
  return `
    <div id="viewer-search-selected" class="viewer-search-selected" aria-live="polite" hidden>
      <button type="button" id="viewer-search-selected-open" class="viewer-search-selected-copy" aria-label="Abrir el buscador para cambiar la selección">
        <strong id="viewer-search-selected-title"></strong>
        <span id="viewer-search-selected-detail"></span>
      </button>
      <div class="viewer-search-selected-actions">
        <button type="button" id="viewer-search-selected-copy-action" class="viewer-search-icon-action" aria-label="Copiar datos del resultado" title="Copiar datos del resultado">
          ${COPY_ICON}
        </button>
        <a id="viewer-search-selected-catastro" class="viewer-search-icon-action viewer-search-catastro" href="https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCBusqueda.aspx" target="_blank" rel="noopener noreferrer" aria-label="Buscar en la Sede Electrónica del Catastro" title="Buscar en la Sede Electrónica del Catastro" hidden>
          ${CATASTRO_ICON}
        </a>
        <button type="button" id="viewer-search-result-clear" aria-label="Quitar resultado del mapa" title="Quitar resultado">×</button>
      </div>
      <p id="viewer-search-selected-feedback" class="visually-hidden" role="status" aria-live="polite"></p>
    </div>
  `;
}

function renderToolButton(tool: Herramienta): string {
  const icon = TOOL_ICONS[tool.id] ?? "";
  const content = `${icon}<span class="tool-label">${tool.etiqueta}</span>`;
  if (tool.id === "pnoa-coordinate") {
    return `<button type="button" class="tool-button" id="pnoa-coordinate-toggle" aria-expanded="false" aria-controls="pnoa-coordinate-context" aria-label="${tool.nombreAccesible}" title="${tool.etiqueta}">${content}</button>`;
  }
  return `<button type="button" class="tool-button" data-measure-mode="${tool.id}" aria-pressed="false" aria-label="${tool.nombreAccesible}" title="${tool.etiqueta}">${content}</button>`;
}

function renderAppTabs(aplicacion: Aplicacion | null): string {
  const aplicaciones = getAplicacionesDisponibles();
  const entradas = [
    {
      nombre: "Explorar",
      href: "./visor.html",
      activa: aplicacion === null,
    },
    ...aplicaciones.map((app) => ({
      nombre: app.nombre,
      href: construirUrlVisor(app, app.vistaInicial),
      activa: aplicacion?.id === app.id,
    })),
  ];

  return `
    <nav class="viewer-app-nav" aria-label="Aplicaciones del visor" tabindex="0">
      <ul class="viewer-app-tabs">
        ${entradas
          .map(
            (entrada) =>
              `<li><a href="${entrada.href}"${entrada.activa ? ' aria-current="page"' : ""}>${entrada.nombre}</a></li>`,
          )
          .join("")}
      </ul>
    </nav>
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

function renderMenuButtons(aplicacion: Aplicacion, vistaActiva: Vista): string {
  const disponibles = new Set(
    getMenusDeAplicacion(aplicacion, vistaActiva).map((menu) => menu.id),
  );
  const menus = getMenusDeAplicacion(aplicacion, "2d")
    .concat(getMenusDeAplicacion(aplicacion, "3d"))
    .filter(
      (menu, index, todos) =>
        todos.findIndex((candidato) => candidato.id === menu.id) === index,
    );

  return menus
    .map((menu) => {
      if (menu.id === "edificios") {
        return `
        <div class="tool-group" data-menu="${menu.id}"${disponibles.has(menu.id) ? "" : " hidden"}>
          <button type="button" class="tool-button" id="lod1-panel-toggle" aria-expanded="false" aria-controls="lod1-selection" aria-label="Mostrar u ocultar el panel de edificios" title="Panel de edificios">
            ${TOOL_ICONS["seleccionar-edificio"]}<span class="tool-label">${menu.etiqueta}</span>
          </button>
        </div>
      `;
      }
      return `
        <div class="tool-group" data-menu="${menu.id}"${disponibles.has(menu.id) ? "" : " hidden"}>
          <button type="button" class="tool-group-toggle" aria-expanded="false" aria-controls="menu-${menu.id}">
            <span class="tool-group-label">${menu.etiqueta}</span>
          </button>
        </div>
      `;
    })
    .join("");
}

function renderMenuPanel(
  aplicacion: Aplicacion,
  menuId: MenuHerramientas,
  etiqueta: string,
  vistaActiva: Vista,
): string {
  const herramientas = getHerramientasDeAplicacion(aplicacion).filter(
    (herramienta) => herramienta.tipo === "operacion" && herramienta.menu === menuId,
  );
  if (menuId === "edificios" || herramientas.length === 0) {
    return "";
  }

  const gruposVista = (["2d", "3d"] as Vista[])
    .map((vista) => {
      const items = herramientas.filter((herramienta) =>
        herramienta.vistas.includes(vista),
      );
      if (items.length === 0) {
        return "";
      }
      const domId =
        menuId === "mediciones"
          ? vista === "2d"
            ? "measurement-tools-2d"
            : "pnoa-coordinate-tools-3d"
          : `menu-${menuId}-${vista}`;
      const ariaLabel =
        menuId === "mediciones"
          ? vista === "2d"
            ? "Medición 2D"
            : "Consulta PNOA 3D"
          : `${etiqueta} ${vista.toUpperCase()}`;
      const oculto = vistaActiva === vista ? "" : " hidden";
      return `<div class="tool-group-items" id="${domId}" role="group" aria-label="${ariaLabel}"${oculto}>${items
        .map(renderToolButton)
        .join("")}</div>`;
    })
    .join("");

  return `
    <div class="tool-group-panel" id="menu-${menuId}" role="group" aria-label="Herramientas de ${etiqueta}" hidden>
      ${gruposVista}
    </div>
  `;
}

function renderMenuPanels(aplicacion: Aplicacion, vistaActiva: Vista): string {
  const menus = getMenusDeAplicacion(aplicacion, "2d")
    .concat(getMenusDeAplicacion(aplicacion, "3d"))
    .filter(
      (menu, index, todos) =>
        todos.findIndex((candidato) => candidato.id === menu.id) === index,
    );
  const paneles = menus
    .map((menu) => renderMenuPanel(aplicacion, menu.id, menu.etiqueta, vistaActiva))
    .join("");
  return paneles ? `<div class="viewer-menu-panels">${paneles}</div>` : "";
}

function renderToolDock(aplicacion: Aplicacion | null, vistaActiva: Vista): string {
  const toolbar = `
    <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
      ${renderSearchToggle()}
      ${renderViewControl(aplicacion, vistaActiva)}
      ${renderBasemapToggle()}
      ${aplicacion ? renderMenuButtons(aplicacion, vistaActiva) : ""}
      ${aplicacion?.recurso3d === "lod1" ? renderLod1StatsToggle() : ""}
      ${
        aplicacion
          ? `<a class="viewer-app-sheet-link" href="./ficha.html?app=${aplicacion.id}" aria-label="Ficha de ${aplicacion.nombre}">
          ${SHEET_ICON}<span class="viewer-app-sheet-label">Ficha</span>
        </a>`
          : ""
      }
    </div>
  `;

  return `
    <div class="viewer-tool-dock">
      ${toolbar}
      <div class="viewer-tool-stack">
        ${renderSearchPanel()}
        ${renderBasemapPanel()}
        ${aplicacion ? renderMenuPanels(aplicacion, vistaActiva) : ""}
        ${renderSelectedResult()}
        ${renderContextPanels(aplicacion)}
      </div>
    </div>
  `;
}

function renderContextPanels(aplicacion: Aplicacion | null): string {
  if (!aplicacion) {
    return "";
  }
  const hasMeasurement2d =
    getHerramientasDeMenu(aplicacion, "mediciones", "2d").length > 0;
  const hasPnoa3d = getHerramientasDeMenu(aplicacion, "mediciones", "3d").length > 0;
  const hasLod1 =
    getHerramientasDeMenu(aplicacion, "edificios", "2d").length > 0 ||
    getHerramientasDeMenu(aplicacion, "edificios", "3d").length > 0;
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
        <div class="tool-actions tool-actions-3d" role="group" aria-label="Acciones de consulta PNOA 3D">
          <button type="button" data-pnoa-action="copy" disabled>Copiar</button>
          <button type="button" data-pnoa-action="clear">Limpiar</button>
        </div>
        <p class="tool-result" id="pnoa-coordinate-result" role="status" aria-live="polite">Haz clic en el terreno 3D para consultar una intersección.</p>
      </div>
    `);
  }

  if (hasLod1) {
    paneles.push(`
      <section class="tool-context lod1-selection" id="lod1-selection" aria-labelledby="lod1-selection-heading" hidden>
        <div class="tool-actions tool-actions-3d" role="group" aria-label="Acciones de la capa LOD1">
          <button type="button" data-lod1-action="clear" disabled>Limpiar selección</button>
        </div>
        <h2 class="lod1-selection-heading" id="lod1-selection-heading">Edificio seleccionado</h2>
        <div class="lod1-theme" role="group" aria-label="Temática de la capa LOD1">
          <button type="button" class="lod1-theme-button" data-lod1-theme="use" aria-pressed="true">Uso</button>
          <button type="button" class="lod1-theme-button" data-lod1-theme="dwellings" aria-pressed="false">Viviendas</button>
          <button type="button" class="lod1-theme-button" data-lod1-theme="edition" aria-pressed="false">Edición</button>
        </div>
        ${renderLod1Legend()}
        <dl class="lod1-attributes" id="lod1-selection-fields"></dl>
        <p class="tool-result" id="lod1-selection-status" role="status" aria-live="polite">Haz clic en un edificio del Distrito Noroeste para consultar sus atributos; haz clic fuera o pulsa Limpiar selección para deseleccionar.</p>
        <p class="lod1-note">Un volumen por edificio: huella del Catastro y altura agregada de sus partes. Delimitación manual y datum vertical sin verificar; no se combina con PNOA 3D.</p>
      </section>
    `);
  }

  return paneles.length > 0
    ? `<div class="viewer-tool-context">${paneles.join("")}</div>`
    : "";
}

export function setupToolMenus(
  root: HTMLElement,
  options: { onOpen?: () => void } = {},
): { close: () => void } {
  const toolbar = root.querySelector<HTMLElement>(".viewer-toolbar");
  const toggles = Array.from(
    root.querySelectorAll<HTMLButtonElement>(".tool-group-toggle"),
  );

  const panelDe = (toggle: HTMLButtonElement): HTMLElement | null => {
    const id = toggle.getAttribute("aria-controls");
    return id ? root.querySelector<HTMLElement>(`#${id}`) : null;
  };

  const cerrar = (devolverFoco = false): void => {
    for (const toggle of toggles) {
      if (toggle.getAttribute("aria-expanded") !== "true") {
        continue;
      }
      toggle.setAttribute("aria-expanded", "false");
      const panel = panelDe(toggle);
      if (panel) {
        panel.hidden = true;
      }
      if (devolverFoco) {
        toggle.focus();
      }
    }
  };

  if (!toolbar || toggles.length === 0) {
    return { close: () => cerrar() };
  }

  for (const toggle of toggles) {
    toggle.addEventListener("click", () => {
      const abierto = toggle.getAttribute("aria-expanded") === "true";
      cerrar();
      if (abierto) {
        return;
      }
      options.onOpen?.();
      toggle.setAttribute("aria-expanded", "true");
      const panel = panelDe(toggle);
      if (panel) {
        panel.hidden = false;
      }
    });

    const panel = panelDe(toggle);
    panel?.addEventListener("click", (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button, a")) {
        cerrar();
      }
    });
  }

  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    if (toolbar.contains(target)) {
      return;
    }
    if (toggles.some((toggle) => panelDe(toggle)?.contains(target))) {
      return;
    }
    cerrar();
  });

  document.addEventListener("keydown", (event) => {
    if (!root.isConnected || event.key !== "Escape") {
      return;
    }
    const hayAbierto = toggles.some(
      (toggle) => toggle.getAttribute("aria-expanded") === "true",
    );
    if (hayAbierto) {
      event.stopImmediatePropagation();
      cerrar(true);
    }
  });

  return { close: () => cerrar() };
}

export function renderViewerLayout(
  root: HTMLElement,
  aplicacion: Aplicacion | null = null,
  vistaActiva: Vista = aplicacion?.vistaInicial ?? "2d",
): HTMLDivElement {
  root.innerHTML = `
    <main class="viewer-shell">
      <header class="viewer-header">
        <a class="viewer-brand" href="./" aria-label="Volver a la portada">Qurtuba GeoHub</a>
        ${renderAppTabs(aplicacion)}
      </header>
      <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
        <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
        <div class="viewer-tools">
          ${renderToolDock(aplicacion, vistaActiva)}
          <p class="viewer-status visually-hidden" id="viewer-status" role="status" aria-live="polite">
            Cargando mapa base…
          </p>
        </div>
        ${renderLod1StatsPanel(aplicacion)}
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
  let searchController: ViewerSearchController | null = null;
  const toolMenus = setupToolMenus(root, {
    onOpen: () => {
      searchController?.close();
      basemapUi?.close();
      lod1StatsUi?.close();
    },
  });

  if (!status) {
    throw new Error("No se encontraron los controles esperados del visor.");
  }

  const activeTab = root.querySelector<HTMLElement>(
    '.viewer-app-tabs [aria-current="page"]',
  );
  activeTab?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  for (const tab of root.querySelectorAll<HTMLAnchorElement>(".viewer-app-tabs a")) {
    tab.addEventListener("focus", () => {
      tab.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
  }

  const hasMeasurement =
    aplicacion !== null &&
    getHerramientasDeMenu(aplicacion, "mediciones", "2d").length > 0;
  const hasPnoa =
    aplicacion !== null &&
    getHerramientasDeMenu(aplicacion, "mediciones", "3d").length > 0;
  const config = configEfectiva(aplicacion, vista);
  const esLod1 = aplicacion?.recurso3d === "lod1";
  const initialBasemap = DEFAULT_BASEMAP_ID;
  let activeView: Vista = vista;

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
    const next = esLod1
      ? "LOD1 piloto: Catastro (Building y BuildingPart) y MDT02 · IGN/CNIG."
      : view === "3d"
        ? `<a href="${PNOA_TILESET_URL}" target="_blank" rel="noreferrer">Teselas 3D PNOA · IDEE</a>`
        : undefined;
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
  };

  map.addControl(new NavigationControl({ visualizePitch: true }));
  map.addControl(new ScaleControl({ unit: "metric" }));
  sincronizarAtribucion(vista, true);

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
  let searchResult: GeoSearchResult | null = null;
  let createSearchHighlightLayers:
    typeof import("./viewer-search-3d").createSearchHighlightLayers | undefined;
  let lod1Api: typeof import("./viewer-lod1") | undefined;
  let lod1Collection: Lod1Collection | undefined;
  let lod1Layer: Layer | undefined;
  let lod1SelectedId: string | null = null;
  let lod1ColorMode: Lod1ColorMode = "use";
  let lod1DwellingScale: Lod1DwellingScale | null = null;
  let lod1EditionScale: Lod1EditionScale | null = null;
  let lod1Ui: Lod1SelectionPanel | undefined;
  let lod1StatsPoints: Lod1StatsPoint[] | null = null;
  let lod1LoadPromise: Promise<void> | null = null;

  const actualizarResaltadoBusqueda = (): void => {
    if (!overlay) {
      return;
    }
    const layers: Layer[] = [];
    if (activeView === "3d" && pnoaLayer) {
      layers.push(pnoaLayer);
    }
    if (lod1Layer) {
      layers.push(lod1Layer);
    }
    if (activeView === "3d" && createSearchHighlightLayers) {
      layers.push(...createSearchHighlightLayers(searchResult));
    }
    if (layers.length === 0) {
      return;
    }
    overlay.setProps({ layers });
  };

  const seleccionarEdificio = (buildingId: string | null): void => {
    lod1SelectedId = buildingId;
    const feature: Lod1BuildingFeature | undefined = buildingId
      ? lod1Collection?.features.find(
          (item) => item.properties.building_id === buildingId,
        )
      : undefined;
    if (feature && lod1Ui && lod1Api) {
      lod1Ui.show(lod1Api.describeLod1Building(feature));
      status.textContent = `Edificio ${feature.properties.building_id} seleccionado.`;
    } else {
      lod1Ui?.clear();
    }
    actualizarCapaLod1();
  };

  function actualizarLeyendaLod1(): void {
    if (!lod1Ui || !lod1Api) {
      return;
    }
    lod1Ui.setTheme(lod1ColorMode);
    lod1Ui.setLegend(
      lod1Api.lod1Legend(lod1ColorMode, lod1DwellingScale, lod1EditionScale),
    );
  }

  function actualizarCapaLod1(): void {
    if (!esLod1 || !lod1Collection || !lod1Api) {
      return;
    }
    lod1Layer = lod1Api.createLod1Layer(
      lod1Collection,
      lod1SelectedId,
      seleccionarEdificio,
      {
        colorMode: lod1ColorMode,
        dwellingScale: lod1DwellingScale,
        editionScale: lod1EditionScale,
        extruded: activeView === "3d",
      },
    );
    actualizarResaltadoBusqueda();
  }

  searchController = setupViewerSearch(root, map, {
    initialView: vista,
    onOpen: () => {
      toolMenus.close();
      basemapUi?.close();
      lod1StatsUi?.close();
    },
    onResultChange: (result) => {
      searchResult = result;
      actualizarResaltadoBusqueda();
    },
  });

  const asegurarLod1Cargado = (): Promise<void> => {
    if (lod1Api && lod1Collection && lod1StatsPoints) {
      return Promise.resolve();
    }
    if (!lod1LoadPromise) {
      lod1LoadPromise = (async () => {
        const api = (lod1Api ??= await import("./viewer-lod1"));
        let collection = lod1Collection;
        if (!collection) {
          collection = await api.loadLod1Collection(LOD1_NOROESTE_URL);
          lod1DwellingScale = api.lod1DwellingScale(collection);
          lod1EditionScale = api.lod1EditionScale(collection);
          lod1Collection = collection;
        }
        lod1StatsPoints ??= buildLod1StatsPoints(collection);
      })().finally(() => {
        lod1LoadPromise = null;
      });
    }
    return lod1LoadPromise;
  };

  const actualizarResumenLod1 = (): void => {
    if (!esLod1 || !lod1StatsUi?.isOpen() || !lod1Collection || !lod1StatsPoints) {
      return;
    }
    const bounds = map.getBounds();
    lod1StatsUi.update(
      summarizeLod1Visible(
        lod1Collection,
        lod1StatsPoints,
        {
          west: bounds.getWest(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          north: bounds.getNorth(),
        },
        {
          dwellingScale: lod1DwellingScale,
          editionScale: lod1EditionScale,
        },
      ),
    );
  };

  const abrirResumenLod1 = (): void => {
    searchController?.close();
    basemapUi?.close();
    if (lod1Collection && lod1StatsPoints) {
      actualizarResumenLod1();
      return;
    }
    lod1StatsUi?.setLoading();
    void asegurarLod1Cargado().then(
      () => {
        actualizarResumenLod1();
      },
      (error: unknown) => {
        console.error("No se pudo cargar el resumen del LOD1.", error);
        lod1StatsUi?.setError(
          "No se pudieron cargar los datos del piloto LOD1. Comprueba la conexión.",
        );
      },
    );
  };

  const lod1StatsUi: Lod1StatsPanel | undefined = esLod1
    ? createLod1StatsPanel(root, { onOpen: abrirResumenLod1 })
    : undefined;
  map.on("moveend", actualizarResumenLod1);
  map.on("zoomend", actualizarResumenLod1);

  const actualizarGruposVista = (view: Vista): void => {
    if (!aplicacion) {
      return;
    }
    const disponibles = new Set(
      getMenusDeAplicacion(aplicacion, view).map((menu) => menu.id),
    );
    for (const grupo of root.querySelectorAll<HTMLElement>(".tool-group[data-menu]")) {
      grupo.hidden = !disponibles.has(grupo.dataset.menu as MenuHerramientas);
    }
    const measurementGroup = root.querySelector<HTMLElement>("#measurement-tools-2d");
    if (measurementGroup) {
      measurementGroup.hidden = view !== "2d";
    }
    const pnoaGroup = root.querySelector<HTMLElement>("#pnoa-coordinate-tools-3d");
    if (pnoaGroup) {
      pnoaGroup.hidden = view !== "3d";
    }
  };

  let vistaInicializada = false;
  const inicializarVista = (): void => {
    if (vistaInicializada) {
      return;
    }
    vistaInicializada = true;
    if (vista === "3d" || esLod1) {
      void setView(vista, { immediate: true }).then(() => {
        if (mensaje) {
          status.textContent = mensaje;
        }
      });
      return;
    }
    status.textContent = mensaje ?? `Mapa base: ${nombreMapaBase()} · vista 2D.`;
  };
  const prepararMapa = (): void => {
    estiloListo = true;
    flushPendingBasemap();
    inicializarVista();
  };
  map.on("style.load", prepararMapa);
  map.on("load", prepararMapa);
  if (map.isStyleLoaded()) {
    prepararMapa();
  }
  map.on("error", ({ error }) => {
    console.error("Error al cargar los recursos geográficos del visor.", error);
    status.textContent =
      "No se pudieron cargar los recursos del mapa. Comprueba la conexión o el servicio de mapa base.";
  });
  map.on("click", (event) => {
    if (!esLod1 || !lod1SelectedId || !overlay || !lod1Layer) {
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
    toolMenus.close();
    basemapUi?.close();
    sincronizarAtribucion(view);
    searchController?.setView(view);
    actualizarGruposVista(view);
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    }
    aplicarConfiguracion(view, Boolean(options.immediate));
    measurementTools?.setEnabled(!is3d);

    if (esLod1) {
      pnoaCoordinateTools?.setEnabled(false);
      if (lod1Collection && lod1Api) {
        actualizarCapaLod1();
      }
      status.textContent = "Cargando LOD1 del Distrito Noroeste…";
      try {
        await asegurarLod1Cargado();
        const api = lod1Api;
        const collection = lod1Collection;
        if (!api || !collection) {
          return;
        }
        if (is3d && !createSearchHighlightLayers) {
          ({ createSearchHighlightLayers } = await import("./viewer-search-3d"));
        }
        if (activeView !== view) {
          return;
        }
        overlay ??= api.createLod1Overlay();
        if (!map.hasControl(overlay)) {
          map.addControl(overlay);
        }
        lod1Ui ??= api.createLod1SelectionPanel(root, {
          onClear: () => {
            lod1SelectedId = null;
            actualizarCapaLod1();
          },
          onThemeChange: (mode) => {
            lod1ColorMode = mode;
            actualizarLeyendaLod1();
            actualizarCapaLod1();
          },
        });
        lod1Ui.setEnabled(true);
        actualizarLeyendaLod1();
        actualizarCapaLod1();
        if (lod1SelectedId) {
          const feature = collection.features.find(
            (item) => item.properties.building_id === lod1SelectedId,
          );
          if (feature) {
            lod1Ui.show(api.describeLod1Building(feature));
          }
        }
        actualizarResumenLod1();
        status.textContent = is3d
          ? `LOD1 del Distrito Noroeste cargado: ${collection.features.length} edificios. Haz clic en un volumen para consultar la ficha del edificio.`
          : `LOD1 del Distrito Noroeste cargado: ${collection.features.length} edificios en vista cenital. Haz clic en un edificio para consultar su ficha.`;
      } catch (error) {
        console.error("No se pudo cargar el LOD1 del Distrito Noroeste.", error);
        if (activeView === view) {
          status.textContent = is3d
            ? "No se pudo cargar el LOD1 del Distrito Noroeste. La vista 2D sigue disponible."
            : "No se pudo cargar el LOD1 del Distrito Noroeste. Comprueba la conexión.";
        }
      }
      return;
    }

    if (!is3d) {
      pnoaCoordinateTools?.setEnabled(false);
      overlay?.setProps({ layers: [] });
      status.textContent = `Mapa base: ${nombreMapaBase()} · vista 2D.`;
      return;
    }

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
      if (!createSearchHighlightLayers) {
        ({ createSearchHighlightLayers } = await import("./viewer-search-3d"));
      }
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
      actualizarResaltadoBusqueda();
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
