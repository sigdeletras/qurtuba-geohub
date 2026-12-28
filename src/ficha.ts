import {
  ETIQUETA_MODULO,
  composicionPublicada,
  getAplicacionesDisponibles,
  resolverAplicacionDeFicha,
  urlFichaAplicacion,
  type Aplicacion,
} from "./viewer-apps";
import { renderSiteFooter } from "./footer";

function renderLista(items: string[], ordered = false): string {
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`;
}

function renderCabecera(): string {
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
  `;
}

function renderHerramientas(aplicacion: Aplicacion): string {
  aplicacion = composicionPublicada(aplicacion);
  const vistas = aplicacion.vistas.map(
    (vista) => `<li>Vista ${vista.toUpperCase()}</li>`,
  );
  const herramientas = aplicacion.modulos.map(
    (modulo) => `<li>${ETIQUETA_MODULO[modulo]}</li>`,
  );
  return `
    <section class="sheet-section" aria-labelledby="sheet-vistas-title">
      <h2 id="sheet-vistas-title">Vistas y herramientas</h2>
      <h3>Vistas</h3>
      <ul>${vistas.join("")}</ul>
      <h3>Herramientas</h3>
      <ul>${herramientas.join("")}</ul>
    </section>
  `;
}

function renderFichaAplicacion(aplicacion: Aplicacion): string {
  const ficha = aplicacion.ficha;
  if (!ficha) {
    return renderFichaNoEncontrada();
  }
  return `
    ${renderCabecera()}
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Aplicación</p>
        <h1 id="sheet-title">${aplicacion.nombre}</h1>
        <p class="sheet-task">${aplicacion.lema}</p>
        <p class="sheet-summary">${ficha.resumen}</p>
        <div class="sheet-actions">
          <a class="primary-link" href="./${aplicacion.entrada}">Abrir ${aplicacion.nombre}</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
        <div class="sheet-grid">
          <section class="sheet-section" aria-labelledby="sheet-que-permite">
            <h2 id="sheet-que-permite">Qué permite</h2>
            <p>${ficha.quePermite}</p>
          </section>
          <section class="sheet-section" aria-labelledby="sheet-como-se-usa">
            <h2 id="sheet-como-se-usa">Cómo se usa</h2>
            ${renderLista(ficha.comoSeUsa, true)}
          </section>
          ${renderHerramientas(aplicacion)}
          <section class="sheet-section" aria-labelledby="sheet-alcance">
            <h2 id="sheet-alcance">Alcance</h2>
            ${renderLista(ficha.alcance)}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-datos">
            <h2 id="sheet-datos">Datos y procedencia</h2>
            ${renderLista(ficha.datos)}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-limitaciones">
            <h2 id="sheet-limitaciones">Limitaciones</h2>
            ${renderLista(ficha.limitaciones)}
          </section>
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
        `<li><a href="./${aplicacion.entrada}">${aplicacion.nombre}</a>: ${aplicacion.lema} <a href="${urlFichaAplicacion(aplicacion.id)}">Ficha de ${aplicacion.nombre}</a></li>`,
    )
    .join("");
  return `
    ${renderCabecera()}
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Aplicaciones</p>
        <h1 id="sheet-title">Aplicaciones de Qurtuba GeoHub</h1>
        <p class="sheet-task">
          Elige la aplicación que se ajusta a lo que quieres hacer: consultar datos
          abiertos y medir en planta, o analizar los edificios de Córdoba.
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
  if (!aplicacion || aplicacion.estado !== "disponible" || !aplicacion.ficha) {
    document.title = "Aplicación no encontrada · Qurtuba GeoHub";
    root.innerHTML = renderFichaNoEncontrada();
    return;
  }

  document.title = `${aplicacion.nombre} · Qurtuba GeoHub`;
  root.innerHTML = renderFichaAplicacion(aplicacion);
}
