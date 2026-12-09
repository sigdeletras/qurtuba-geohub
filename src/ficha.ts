import {
  construirUrlVisor,
  getAplicacion,
  getHerramientasDeAplicacion,
  getVistasDeAplicacion,
  type Aplicacion,
} from "./apps";

function renderLista(items: string[], ordered = false): string {
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`;
}

function renderVistasYHerramientas(aplicacion: Aplicacion): string {
  const vistas = getVistasDeAplicacion(aplicacion).map(
    (vista) => `<li>Vista ${vista.toUpperCase()}</li>`,
  );
  const herramientas = getHerramientasDeAplicacion(aplicacion)
    .filter((herramienta) => herramienta.tipo === "operacion")
    .map(
      (herramienta) =>
        `<li>${herramienta.nombreAccesible} · ${herramienta.vistas
          .map((vista) => vista.toUpperCase())
          .join(" y ")}</li>`,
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

function renderFichaEncontrada(aplicacion: Aplicacion): string {
  const ficha = aplicacion.contenidoFicha;
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Aplicación del visor</p>
        <h1 id="sheet-title">${aplicacion.nombre}</h1>
        <p class="sheet-task">${aplicacion.tarea}</p>
        <p class="sheet-summary">${aplicacion.resumen}</p>
        <div class="sheet-actions">
          <a class="primary-link" href="${construirUrlVisor(aplicacion, aplicacion.vistaInicial)}">Abrir aplicación</a>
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
          ${renderVistasYHerramientas(aplicacion)}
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
    <footer class="site-footer">
      <span>Qurtuba GeoHub</span>
      <span>Un proyecto abierto sobre Córdoba.</span>
    </footer>
  `;
}

function renderFichaNoEncontrada(): string {
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
    <main class="sheet-main">
      <article class="sheet">
        <p class="eyebrow">Aplicación del visor</p>
        <h1>Aplicación no encontrada</h1>
        <p class="sheet-summary">
          La aplicación solicitada no existe o no está disponible. Puedes volver a la
          portada o abrir el visor en modo Explorar.
        </p>
        <div class="sheet-actions">
          <a class="primary-link" href="./visor.html">Abrir el visor</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
      </article>
    </main>
    <footer class="site-footer">
      <span>Qurtuba GeoHub</span>
      <span>Un proyecto abierto sobre Córdoba.</span>
    </footer>
  `;
}

export function renderFicha(root: HTMLElement, aplicacionId: string | null): void {
  const aplicacion = aplicacionId ? getAplicacion(aplicacionId) : undefined;
  const disponible = aplicacion?.estado === "disponible" ? aplicacion : undefined;

  if (!disponible) {
    document.title = "Aplicación no encontrada · Qurtuba GeoHub";
    root.innerHTML = renderFichaNoEncontrada();
    return;
  }

  document.title = `${disponible.nombre} · Qurtuba GeoHub`;
  root.innerHTML = renderFichaEncontrada(disponible);
}
