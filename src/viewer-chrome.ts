import { COPY_ICON, CATASTRO_ICON } from "./viewer-search";
import type { Herramienta, Vista } from "./viewer-capabilities";

/** Elementos de interfaz comunes del visor, independientes de la aplicación que los compone. */

export const TOOL_ICONS: Record<string, string> = {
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

export const SVG_ATTRS =
  'class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const VIEW_ICONS: Record<Vista, string> = {
  "2d": `<svg ${SVG_ATTRS}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>`,
  "3d": `<svg ${SVG_ATTRS}><path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>`,
};

export const ACTION_ICONS = {
  finish: `<svg ${SVG_ATTRS}><path d="m5 12 5 5 9-10"/></svg>`,
  undo: `<svg ${SVG_ATTRS}><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>`,
  cancel: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg>`,
  clear: `<svg ${SVG_ATTRS}><path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>`,
  copy: `<svg ${SVG_ATTRS}><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>`,
} as const;

export const MEASURE_ICON = `<svg ${SVG_ATTRS}><path d="m3 17 14-14 4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></svg>`;

export const LAYERS_ICON = `<svg ${SVG_ATTRS}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>`;

export const SHEET_ICON =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';

export const SEARCH_ICON =
  '<svg class="viewer-search-toggle-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>';

export function renderSearchToggle(): string {
  return `
    <button type="button" class="viewer-search-toggle" id="viewer-search-toggle" aria-expanded="false" aria-controls="viewer-search-panel" aria-label="Abrir buscador geográfico" title="Buscar">
      ${SEARCH_ICON}<span class="viewer-search-toggle-label">Buscar</span>
    </button>
  `;
}

export function renderSearchPanel(): string {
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

export function renderSelectedResult(): string {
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

export function renderToolButton(tool: Herramienta): string {
  const icon = TOOL_ICONS[tool.id] ?? "";
  const content = `${icon}<span class="tool-label">${tool.etiqueta}</span>`;
  if (tool.id === "pnoa-coordinate") {
    return `<button type="button" class="tool-button" id="pnoa-coordinate-toggle" aria-expanded="false" aria-controls="pnoa-coordinate-context" aria-label="${tool.nombreAccesible}" title="${tool.etiqueta}">${content}</button>`;
  }
  return `<button type="button" class="tool-button" data-measure-mode="${tool.id}" aria-pressed="false" aria-label="${tool.nombreAccesible}" title="${tool.etiqueta}">${content}</button>`;
}

export function renderViewControl(vistaActiva: Vista): string {
  return `
    <div class="view-switch" role="group" aria-label="Modo de visualización">
      ${(["2d", "3d"] as Vista[])
        .map(
          (vista) =>
            `<button type="button" class="view-button" data-view="${vista}" aria-pressed="${vista === vistaActiva}" aria-label="Vista ${vista.toUpperCase()}" title="Vista ${vista.toUpperCase()}">${VIEW_ICONS[vista]}<span class="tool-label">${vista.toUpperCase()}</span></button>`,
        )
        .join("")}
    </div>
  `;
}
export function renderMenuButtons(
  menus: { mediciones: boolean; consulta: boolean } = {
    mediciones: true,
    consulta: false,
  },
): string {
  const mediciones = menus.mediciones
    ? `
    <div class="tool-group" data-menu="mediciones">
      <button type="button" class="tool-group-toggle" aria-expanded="false" aria-controls="menu-mediciones" aria-label="Mediciones" title="Mediciones">
        ${MEASURE_ICON}<span class="tool-group-label">Mediciones</span>
      </button>
    </div>`
    : "";
  const consulta = menus.consulta
    ? `
    <div class="tool-group" data-menu="consulta">
      <button type="button" class="tool-group-toggle" aria-expanded="false" aria-controls="menu-consulta" aria-label="Consulta" title="Consulta">
        ${MEASURE_ICON}<span class="tool-group-label">Consulta</span>
      </button>
    </div>`
    : "";
  return `${mediciones}${consulta}`;
}

/**
 * Cambia la botonera a barra lateral solo de iconos cuando en horizontal
 * no cabría en una fila (necesitaría duplicar el espacio).
 */
export function setupToolbarLayout(root: HTMLElement): { update: () => void } {
  const dock = root.querySelector<HTMLElement>(".viewer-tool-dock");
  const toolbar = root.querySelector<HTMLElement>(".viewer-toolbar");
  const mapArea = root.querySelector<HTMLElement>(".viewer-map-area");
  if (!dock || !toolbar || !mapArea) {
    return { update: () => undefined };
  }

  const update = (): void => {
    // Medir siempre en horizontal con etiquetas: el desborde indica falta de espacio.
    dock.classList.remove("is-compact");
    if (toolbar.scrollWidth > toolbar.clientWidth + 1) {
      dock.classList.add("is-compact");
    }
  };

  update();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(update).observe(mapArea);
  } else {
    window.addEventListener("resize", update);
  }
  return { update };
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
      if (!(target instanceof Element)) {
        return;
      }
      if (target.closest("[data-layer]")) {
        return;
      }
      if (target.closest("button, a")) {
        // El panel se oculta: sin esto, el foco del botón pulsado caería en `body`.
        cerrar(panel.contains(document.activeElement));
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

export function colapsarControlAtribucion(container: ParentNode): void {
  const details = container.querySelector<HTMLElement>(".maplibregl-ctrl-attrib");
  if (!details) {
    return;
  }
  details.classList.remove("maplibregl-compact-show");
  details.removeAttribute("open");
}
