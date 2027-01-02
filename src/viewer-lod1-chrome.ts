/** Marcado de los bloques LOD1 del Gemelo urbano: indicadores, gráficos, calidad y ficha. */

import { icono } from "./viewer-icons";
import { CONSTRUCTION_NO_DATA_COLOR, rgbaCss } from "./viewer-lod1-legend";

export function renderLod1Indicadores(): string {
  return `
    <section class="gemelo-indicadores" id="gemelo-indicadores" aria-labelledby="gemelo-indicadores-heading" tabindex="-1">
      <h2 class="visually-hidden" id="gemelo-indicadores-heading">Indicadores del ámbito</h2>
      <p class="gemelo-aviso" id="lod1-ambitos-notice" role="status" aria-live="polite" hidden></p>
      <div id="gemelo-kpis"></div>
    </section>
  `;
}

/** Fila de filtros activos, entre los indicadores y el mapa; oculta sin filtros. */
export function renderLod1Filtros(): string {
  return `
    <section class="gemelo-filtros" id="gemelo-filtros" aria-labelledby="gemelo-filtros-heading" hidden>
      <h2 class="visually-hidden" id="gemelo-filtros-heading">Filtros activos</h2>
      <p class="gemelo-filtros-cuenta" data-filtros-cuenta></p>
      <p class="gemelo-filtros-vacio" data-filtros-vacio hidden>Ningún edificio cumple todos los filtros.</p>
      <ul class="gemelo-filtros-lista" data-filtros-lista></ul>
      <p class="gemelo-nota gemelo-filtros-zona" data-filtros-zona hidden>Se incluyen los edificios cuyo punto central está dentro de la zona. La huella de un edificio puede quedar parcialmente fuera.</p>
      <button type="button" class="gemelo-boton" data-filtros-quitar>Quitar filtros</button>
    </section>
  `;
}

/** Resumen de los filtros sobre el mapa; solo se ve en la composición estrecha. */
export function renderLod1AvisoFiltros(): string {
  return `
    <div class="gemelo-filtros-aviso" id="gemelo-filtros-aviso" hidden>
      <p data-filtros-cuenta></p>
      <button type="button" class="gemelo-boton" data-filtros-quitar>Quitar filtros</button>
    </div>
  `;
}

/** Botón «Centrar en el ámbito» y aviso de ámbito fuera de la vista, sobre el mapa. */
export function renderLod1ControlesMapa(): string {
  return `
    <button type="button" class="gemelo-centrar" data-lod1-action="center" aria-label="Centrar en el ámbito" title="Centrar en el ámbito" disabled>${icono("center-scope", "gemelo-centrar-icon")}</button>
    <p class="lod1-frame-warning" id="lod1-frame-warning" role="status" aria-live="polite" hidden>El ámbito elegido queda fuera de la vista. Usa «Centrar en el ámbito» para volver a él.</p>
  `;
}

export function renderLod1Ficha(): string {
  return `
    <aside class="gemelo-ficha" id="lod1-selection" aria-labelledby="lod1-selection-heading" hidden>
      <header class="gemelo-ficha-cabecera">
        <div>
          <p class="gemelo-ficha-kicker" id="lod1-selection-kicker"></p>
          <h2 class="lod1-selection-heading" id="lod1-selection-heading" tabindex="-1"></h2>
        </div>
        <button type="button" class="panel-close" data-lod1-action="close" aria-label="Cerrar la ficha del edificio" title="Cerrar la ficha del edificio">${icono("close", "panel-close-icon")}</button>
      </header>
      <p class="gemelo-ficha-filtro" id="lod1-selection-filtro" hidden>No cumple los filtros activos</p>
      <div class="lod1-ficha" id="lod1-selection-fields"></div>
    </aside>
  `;
}

export function renderLod1Calidad(fichaHref: string): string {
  return `
    <section class="gemelo-calidad" aria-labelledby="gemelo-calidad-heading">
      <h2 id="gemelo-calidad-heading">Calidad y cobertura de los datos</h2>
      <ul class="gemelo-calidad-lista" id="gemelo-calidad-lista"></ul>
      <p class="gemelo-aviso" id="lod1-address-notice" role="status" hidden></p>
      <p class="gemelo-nota">No es una estadística oficial: las cifras se calculan en tu navegador sobre los edificios publicados del ámbito.</p>
      <a class="gemelo-enlace" href="${fichaHref}">Ficha de la aplicación</a>
    </section>
  `;
}

function renderGrafico(
  tema: string,
  titulo: string,
  {
    antes = "",
    despues = "",
    columnas = false,
  }: { antes?: string; despues?: string; columnas?: boolean } = {},
): string {
  return `
    <section class="gemelo-chart" data-tema="${tema}" aria-labelledby="gemelo-chart-${tema}">
      <div class="gemelo-chart-head">
        <h3 id="gemelo-chart-${tema}">${titulo}</h3>
        <button type="button" class="gemelo-boton" data-lod1-theme="${tema}"></button>
      </div>
      <p class="gemelo-chart-meta" data-chart-meta></p>
      ${antes}
      <ul class="gemelo-bars${columnas ? " is-columnas" : ""}" aria-labelledby="gemelo-chart-${tema}" data-chart-bars></ul>
      ${despues}
      <details class="gemelo-datos" data-chart-details>
        <summary>Ver datos en tabla</summary>
        <div class="gemelo-tabla" data-chart-table></div>
      </details>
    </section>
  `;
}

export function renderLod1Graficos(): string {
  return `
    <section class="gemelo-graficos" aria-labelledby="gemelo-graficos-heading">
      <h2 class="visually-hidden" id="gemelo-graficos-heading">Distribución del parque edificado</h2>
      <div class="gemelo-tematicas" role="group" aria-label="Temática del mapa">
        <button type="button" class="gemelo-boton" data-tematica="use">Uso</button>
        <button type="button" class="gemelo-boton" data-tematica="dwellings">Residenciales</button>
        <button type="button" class="gemelo-boton" data-tematica="construction">Construcción</button>
      </div>
      ${renderGrafico("use", "Uso prioritario")}
      ${renderGrafico("dwellings", "Inmuebles residenciales", {
        columnas: true,
        antes: `
      <div class="gemelo-unidad" role="group" aria-label="Unidad del gráfico">
        <button type="button" class="gemelo-boton" data-unidad="edificios" aria-pressed="true">Edificios</button>
        <button type="button" class="gemelo-boton" data-unidad="inmuebles" aria-pressed="false">Inmuebles</button>
      </div>`,
        despues: `<p class="gemelo-nota" id="gemelo-concentracion" hidden></p>`,
      })}
      ${renderGrafico("construction", "Década de construcción", {
        columnas: true,
        despues: `
      <div class="gemelo-decadas">
        <label>Desde <select data-decada="desde" disabled></select></label>
        <label>Hasta <select data-decada="hasta" disabled></select></label>
      </div>
      <p class="gemelo-nota" id="gemelo-sin-anio-fuera" hidden></p>
      <p class="gemelo-nota">Catastro informa solo el año de construcción.</p>
      <ul class="lod1-legend-list gemelo-leyenda" id="gemelo-leyenda" aria-label="Colores del mapa" hidden>
        <li><span class="lod1-legend-swatch" aria-hidden="true" style="background: ${rgbaCss(CONSTRUCTION_NO_DATA_COLOR)}"></span>Sin dato</li>
      </ul>`,
      })}
    </section>
  `;
}
