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
import { PNOA_TILESET_URL, PNOA_WMS_URL } from "./viewer-sources";
import { createMeasurementTools } from "./viewer-measurements-2d";
import { setupViewerSearch } from "./viewer-search";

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

const SHEET_ICON =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';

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
    .map(
      (menu) => `
        <div class="tool-group" data-menu="${menu.id}"${disponibles.has(menu.id) ? "" : " hidden"}>
          <button type="button" class="tool-group-toggle" aria-expanded="false" aria-controls="menu-${menu.id}">
            <span class="tool-group-label">${menu.etiqueta}</span>
          </button>
        </div>
      `,
    )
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
  if (herramientas.length === 0) {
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
  if (!aplicacion) {
    return `
      <div class="viewer-tool-dock">
        <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
          ${renderViewControl(aplicacion, vistaActiva)}
        </div>
      </div>
    `;
  }

  return `
    <div class="viewer-tool-dock">
      <div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
        ${renderViewControl(aplicacion, vistaActiva)}
        ${renderMenuButtons(aplicacion, vistaActiva)}
        <a class="viewer-app-sheet-link" href="./ficha.html?app=${aplicacion.id}" aria-label="Ficha de ${aplicacion.nombre}">
          ${SHEET_ICON}<span class="viewer-app-sheet-label">Ficha</span>
        </a>
      </div>
      ${renderMenuPanels(aplicacion, vistaActiva)}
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

  return paneles.length > 0
    ? `<div class="viewer-tool-context">${paneles.join("")}</div>`
    : "";
}

export function setupToolMenus(root: HTMLElement): { close: () => void } {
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
          <section class="viewer-search" aria-label="Búsqueda geográfica">
            <form class="viewer-search-form" role="search" novalidate>
              <label class="visually-hidden" for="viewer-search-input">Buscar dirección, lugar, referencia catastral o coordenadas</label>
              <div class="viewer-search-field">
                <svg class="viewer-search-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
                <input id="viewer-search-input" type="search" role="combobox" aria-autocomplete="list" aria-controls="viewer-search-results" aria-expanded="false" placeholder="Buscar dirección, lugar o coordenadas" autocomplete="off" spellcheck="false">
                <button type="button" id="viewer-search-clear" class="viewer-search-clear" aria-label="Limpiar búsqueda" title="Limpiar búsqueda">×</button>
              </div>
              <div id="viewer-search-coordinate-help" class="viewer-search-coordinate-help" aria-label="Formatos admitidos para coordenadas">
                <span><strong>EPSG:4326</strong> · Longitud, latitud: <code>-4.7794, 37.8847</code></span>
                <span><strong>EPSG:25830</strong> · X (Este), Y (Norte): <code>343522.9, 4194514.7</code></span>
              </div>
              <ul id="viewer-search-results" class="viewer-search-results" role="listbox" aria-label="Sugerencias de búsqueda" hidden></ul>
            </form>
            <p id="viewer-search-status" class="viewer-search-status" role="status" aria-live="polite"></p>
            <div id="viewer-search-selected" class="viewer-search-selected" aria-live="polite" hidden>
              <div class="viewer-search-selected-copy">
                <strong id="viewer-search-selected-title"></strong>
                <span id="viewer-search-selected-detail"></span>
              </div>
              <button type="button" id="viewer-search-result-clear" aria-label="Quitar resultado del mapa" title="Quitar resultado">×</button>
            </div>
          </section>
          ${renderToolDock(aplicacion, vistaActiva)}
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
  const toolMenus = setupToolMenus(root);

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

  setupViewerSearch(root, map);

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
    toolMenus.close();
    actualizarGruposVista(view);
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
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
