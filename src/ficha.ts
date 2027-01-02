import {
  ETIQUETA_MODULO,
  getAplicacionesDisponibles,
  resolverAplicacionDeFicha,
  urlFichaAplicacion,
  type Aplicacion,
} from "./viewer-apps";
import {
  getFichaAplicacion,
  versionDeFicha,
  type Apartado,
  type EnEstudio,
  type EntradaHistorial,
  type FichaAplicacion,
  type Planificado,
  type Tarea,
  type TipoCambio,
} from "./fichas-aplicaciones";
import { renderSiteFooter } from "./footer";
import { REPOSITORIO_URL } from "./site-links";

const NOMBRE_TIPO: Record<TipoCambio, string> = {
  novedad: "Novedad",
  mejora: "Mejora",
  correccion: "Corrección",
};

/** Fechas del historial que se ven sin desplegar. */
const FECHAS_VISIBLES = 3;

const FORMATO_FECHA = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function renderLista(items: string[]): string {
  return `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

function renderSeccion(
  id: string,
  titulo: string,
  contenido: string,
  ancha = false,
): string {
  return `
    <section class="sheet-section${ancha ? " sheet-section-ancha" : ""}" aria-labelledby="${id}">
      <h2 id="${id}">${titulo}</h2>
      ${contenido}
    </section>
  `;
}

function renderApartado(id: string, titulo: string, apartado: Apartado): string {
  const detalle = apartado.detalle
    ? `<details class="sheet-detalle">
        <summary>Detalle técnico<span class="visually-hidden"> de ${titulo.toLowerCase()}</span></summary>
        ${renderLista(apartado.detalle)}
      </details>`
    : "";
  return renderSeccion(id, titulo, renderLista(apartado.visible) + detalle);
}

function renderPasos(tareas: Tarea[]): string {
  const bloques = tareas.map(
    (tarea) => `
      <div class="sheet-tarea">
        <h3>${tarea.titulo}</h3>
        <ol>${tarea.pasos.map((paso) => `<li>${paso}</li>`).join("")}</ol>
      </div>
    `,
  );
  return `<div class="sheet-tareas">${bloques.join("")}</div>`;
}

function renderHerramientas(aplicacion: Aplicacion, notas: string[] = []): string {
  const vistas = aplicacion.vistas.map((vista) => `Vista ${vista.toUpperCase()}`);
  const herramientas = aplicacion.modulos.map((modulo) => ETIQUETA_MODULO[modulo]);
  return renderSeccion(
    "sheet-vistas-title",
    "Vistas y herramientas",
    `<h3>Vistas</h3>
      ${renderLista(vistas)}
      <h3>Herramientas</h3>
      ${renderLista(herramientas)}
      ${notas.map((nota) => `<p class="sheet-nota">${nota}</p>`).join("")}`,
  );
}

function renderEntrada({ fecha, cambios }: EntradaHistorial): string {
  const lineas = cambios.map((cambio) => {
    const enlaces = cambio.pr
      .map((pr) => `<a href="${REPOSITORIO_URL}/pull/${pr}">PR #${pr}</a>`)
      .join(", ");
    return `<li><strong>${NOMBRE_TIPO[cambio.tipo]}:</strong> ${cambio.texto} <span class="sheet-refs">${enlaces}</span></li>`;
  });
  return `
    <div class="sheet-entrada">
      <h3><time datetime="${fecha}">${FORMATO_FECHA.format(new Date(fecha))}</time></h3>
      <ul>${lineas.join("")}</ul>
    </div>
  `;
}

export function renderHistorial(historial: EntradaHistorial[]): string {
  const recientes = historial.slice(0, FECHAS_VISIBLES).map(renderEntrada);
  const anteriores = historial.slice(FECHAS_VISIBLES).map(renderEntrada);
  const plegadas = anteriores.length
    ? `<details class="sheet-detalle">
        <summary>Ver cambios anteriores</summary>
        ${anteriores.join("")}
      </details>`
    : "";
  return renderSeccion(
    "sheet-historial",
    "Historial de cambios",
    `${recientes.join("")}${plegadas}
      <p class="sheet-nota">Hasta el 28 de diciembre de 2026, las tres aplicaciones eran un único visor.</p>`,
    true,
  );
}

function renderPlanificado({ texto, feature }: Planificado): string {
  return `<li>${texto} <a href="${REPOSITORIO_URL}/blob/master/docs/specs/${feature}.md">Especificación<span class="visually-hidden">: ${texto}</span></a></li>`;
}

function renderEnEstudio({ texto, issue, idea }: EnEstudio): string {
  const enlace = issue
    ? `<a href="${REPOSITORIO_URL}/issues/${issue}">Issue #${issue}</a>`
    : `<a href="${REPOSITORIO_URL}/blob/master/ideas.md">${idea ?? "Idea"} en el registro de ideas</a>`;
  return `<li>${texto} ${enlace}</li>`;
}

export function renderProximosPasos(
  ficha: Pick<FichaAplicacion, "planificado" | "enEstudio">,
): string {
  const planificado = ficha.planificado.length
    ? `<ul>${ficha.planificado.map(renderPlanificado).join("")}</ul>`
    : "<p>Nada planificado por ahora.</p>";
  const enEstudio = ficha.enEstudio.length
    ? `<ul>${ficha.enEstudio.map(renderEnEstudio).join("")}</ul>`
    : "<p>Ninguna idea registrada por ahora.</p>";
  return renderSeccion(
    "sheet-proximos",
    "Próximos pasos",
    `<div class="sheet-proximos">
      <div>
        <h3>Planificado</h3>
        <p class="sheet-nota">Tiene alcance aprobado. Sin fecha comprometida.</p>
        ${planificado}
      </div>
      <div>
        <h3>En estudio</h3>
        <p class="sheet-nota">Ideas sin aprobar: pueden cambiar o no hacerse.</p>
        ${enEstudio}
      </div>
    </div>`,
    true,
  );
}

function renderCabecera(): string {
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
  `;
}

function renderFichaAplicacion(aplicacion: Aplicacion): string {
  const ficha = getFichaAplicacion(aplicacion.id);
  const permite = renderLista(ficha.tareas.map((tarea) => tarea.titulo));
  return `
    ${renderCabecera()}
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Aplicación</p>
        <h1 id="sheet-title">${aplicacion.nombre}</h1>
        <p class="sheet-task">${aplicacion.lema}</p>
        <p class="sheet-summary">${ficha.resumen}</p>
        <p class="sheet-version">Versión ${versionDeFicha(ficha)} · <a href="#sheet-historial">Historial de cambios</a></p>
        <div class="sheet-actions">
          <a class="primary-link" href="./${aplicacion.entrada}">Abrir ${aplicacion.nombre}</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
        <div class="sheet-grid">
          ${renderSeccion("sheet-que-permite", "Qué permite", permite, true)}
          ${renderSeccion("sheet-como-se-usa", "Cómo se usa", renderPasos(ficha.tareas), true)}
          ${renderHerramientas(aplicacion, ficha.notaHerramientas)}
          ${renderApartado("sheet-alcance", "Alcance", ficha.alcance)}
          ${renderApartado("sheet-datos", "Datos y procedencia", ficha.datos)}
          ${renderApartado("sheet-limitaciones", "Limitaciones", ficha.limitaciones)}
          ${renderHistorial(ficha.historial)}
          ${renderProximosPasos(ficha)}
        </div>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

function renderFichaGeneral(): string {
  const items = getAplicacionesDisponibles()
    .map(
      (aplicacion) =>
        `<li><a href="./${aplicacion.entrada}">${aplicacion.nombre}</a>: ${aplicacion.lema} Versión ${versionDeFicha(getFichaAplicacion(aplicacion.id))}. <a href="${urlFichaAplicacion(aplicacion.id)}">Ficha de ${aplicacion.nombre}</a></li>`,
    )
    .join("");
  return `
    ${renderCabecera()}
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Aplicaciones</p>
        <h1 id="sheet-title">Aplicaciones de Qurtuba GeoHub</h1>
        <p class="sheet-task">
          Elige según lo que quieras hacer: ver datos abiertos y medir sobre el mapa,
          conocer los edificios de Córdoba o mirar la ciudad en 3D.
        </p>
        <div class="sheet-actions">
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
        <div class="sheet-grid">
          <section class="sheet-section" aria-labelledby="sheet-aplicaciones-title">
            <h2 id="sheet-aplicaciones-title">Aplicaciones disponibles</h2>
            <ul>${items}</ul>
          </section>
        </div>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

function renderFichaNoEncontrada(): string {
  return `
    ${renderCabecera()}
    <main class="sheet-main">
      <article class="sheet">
        <p class="eyebrow">Aplicación</p>
        <h1>Aplicación no encontrada</h1>
        <p class="sheet-summary">
          La aplicación solicitada no existe o no está disponible. Puedes volver a la
          portada o abrir el Explorador.
        </p>
        <div class="sheet-actions">
          <a class="primary-link" href="./visor.html">Abrir el Explorador</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

export function renderFicha(root: HTMLElement, aplicacionId: string | null): void {
  if (!aplicacionId) {
    document.title = "Aplicaciones · Qurtuba GeoHub";
    root.innerHTML = renderFichaGeneral();
    return;
  }

  const aplicacion = resolverAplicacionDeFicha(aplicacionId);
  if (!aplicacion || aplicacion.estado !== "disponible") {
    document.title = "Aplicación no encontrada · Qurtuba GeoHub";
    root.innerHTML = renderFichaNoEncontrada();
    return;
  }

  document.title = `${aplicacion.nombre} · Qurtuba GeoHub`;
  root.innerHTML = renderFichaAplicacion(aplicacion);
}
