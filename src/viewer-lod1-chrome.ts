import { LOD1_USE_COLORS, LOD1_USE_LEGEND, rgbaCss } from "./viewer-lod1-legend";
import { TOOL_ICONS } from "./viewer-chrome";

/** Elementos de interfaz de la capa LOD1 (edificios, Resumen y leyenda). */

export const STATS_ICON =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';

export function renderLod1StatsToggle(): string {
  return `<button type="button" class="tool-button" id="lod1-stats-toggle" aria-expanded="false" aria-controls="lod1-stats-panel" aria-label="Mostrar u ocultar el resumen del ámbito" title="Resumen del ámbito">${STATS_ICON}<span class="tool-label">Resumen</span></button>`;
}

export function renderLod1StatsPanel(activo: boolean): string {
  if (!activo) {
    return "";
  }
  return `
    <aside class="lod1-stats" id="lod1-stats-panel" aria-labelledby="lod1-stats-heading" hidden>
      <header class="lod1-stats-header">
        <div>
          <p class="lod1-stats-kicker">Ámbito de análisis</p>
          <h2 id="lod1-stats-heading">Resumen de edificios</h2>
        </div>
        <button type="button" class="lod1-stats-close" id="lod1-stats-close" aria-label="Cerrar el resumen del ámbito" title="Cerrar">×</button>
      </header>
      <p class="lod1-stats-scope" id="lod1-stats-scope"></p>
      <p class="lod1-stats-universe" id="lod1-stats-universe"></p>
      <dl class="lod1-stats-kpis" id="lod1-stats-kpis"></dl>
      <div class="lod1-stats-charts" id="lod1-stats-charts"></div>
      <details class="lod1-stats-table" id="lod1-stats-table-details">
        <summary>Ver datos en tabla</summary>
        <div class="lod1-stats-table-content" id="lod1-stats-table"></div>
      </details>
      <p class="lod1-stats-note">Resumen calculado en tu navegador sobre todos los edificios publicados del ámbito; no es una estadística oficial.</p>
    </aside>
  `;
}

export function renderLod1Legend(): string {
  return `
    <details class="lod1-legend" id="lod1-legend">
      <summary class="lod1-legend-summary">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><rect x="3" y="5" width="3" height="3" rx="0.6"/><rect x="3" y="11" width="3" height="3" rx="0.6"/><rect x="3" y="17" width="3" height="3" rx="0.6"/></svg>
        <span class="lod1-legend-summary-open">Ver leyenda</span>
        <span class="lod1-legend-summary-close">Ocultar leyenda</span>
      </summary>
      <p class="lod1-legend-title" id="lod1-legend-title">Uso prioritario</p>
      <ul class="lod1-legend-list" id="lod1-legend-list">
        ${LOD1_USE_LEGEND.map(
          ({ use, label }) =>
            `<li><span class="lod1-legend-swatch" style="background:${rgbaCss(
              LOD1_USE_COLORS[use],
            )}"></span>${label}</li>`,
        ).join("")}
      </ul>
    </details>
  `;
}

export function renderLod1BuildingsToggle(): string {
  return `
    <div class="tool-group" data-menu="edificios">
      <button type="button" class="tool-button" id="lod1-panel-toggle" aria-expanded="false" aria-controls="lod1-selection" aria-label="Mostrar u ocultar el panel de edificios" title="Panel de edificios">
        ${TOOL_ICONS["seleccionar-edificio"]}<span class="tool-label">Edificios</span>
      </button>
    </div>
  `;
}

export function renderLod1ToolbarControls(): string {
  return `${renderLod1BuildingsToggle()}${renderLod1StatsToggle()}`;
}
export function renderLod1SelectionPanel(): string {
  // El aviso va fuera del panel: se ve aunque «Edificios» esté cerrado.
  return `
    <p class="lod1-frame-warning" id="lod1-frame-warning" role="status" aria-live="polite" hidden>El ámbito elegido queda fuera de la vista. Usa «Centrar en el ámbito», en el panel Edificios, para volver a él.</p>
    <section class="tool-context lod1-selection" id="lod1-selection" aria-labelledby="lod1-selection-heading" hidden>
      <div class="lod1-ambito">
        <div class="lod1-ambito-head">
          <label class="lod1-ambito-label" for="lod1-ambito-select">Ámbito</label>
          <button type="button" class="lod1-panel-close" data-lod1-action="close" aria-label="Cerrar el panel de edificios" title="Cerrar el panel de edificios">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <div class="lod1-ambito-controls">
          <select id="lod1-ambito-select" class="lod1-ambito-select"></select>
          <button type="button" class="lod1-center-button" data-lod1-action="center" aria-label="Centrar en el ámbito" title="Centrar en el ámbito">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
          </button>
        </div>
      </div>
      <p class="lod1-address-notice" id="lod1-ambitos-notice" role="status" aria-live="polite" hidden></p>
      <h2 class="lod1-selection-heading" id="lod1-selection-heading">Edificio seleccionado</h2>
      <div class="lod1-ficha" id="lod1-selection-fields"></div>
      <p class="tool-result" id="lod1-selection-status">Selecciona un edificio en el mapa para ver su ficha.</p>
      <p class="lod1-address-notice" id="lod1-address-notice" role="status" aria-live="polite" hidden></p>
      <p class="visually-hidden" id="lod1-selection-announcement" role="status" aria-live="polite"></p>
      <div class="lod1-theme" role="group" aria-label="Temática de la capa LOD1">
        <button type="button" class="lod1-theme-button" data-lod1-theme="use" aria-pressed="true" aria-label="Uso prioritario" title="Uso prioritario">Uso</button>
        <button type="button" class="lod1-theme-button" data-lod1-theme="dwellings" aria-pressed="false" aria-label="Inmuebles residenciales" title="Inmuebles residenciales">Residenciales</button>
        <button type="button" class="lod1-theme-button" data-lod1-theme="construction" aria-pressed="false">Construcción</button>
      </div>
      ${renderLod1Legend()}
    </section>
  `;
}
