import { LICENCIA_URL, REPOSITORIO_URL } from "./site-links.ts";

type SiteSection = "catalogo" | "cuaderno" | "origen";

interface SiteHeaderOptions {
  homeHref: string;
  projectHref: string;
  base: string;
  current?: SiteSection;
}

function currentAttr(section: SiteSection, current?: SiteSection): string {
  return current === section ? ' aria-current="page"' : "";
}

// Los nombres de las aplicaciones se escriben aquí y no se importan de
// viewer-apps.ts: scripts/cuaderno.mjs carga este módulo directamente con Node
// y los imports sin extensión de viewer-apps.ts fallarían. Un test los contrasta.
export function renderSiteHeader({
  homeHref,
  projectHref,
  base,
  current,
}: SiteHeaderOptions): string {
  return `
    <header class="site-header">
      <a class="wordmark" href="${homeHref}">Qurtuba GeoHub</a>
      <button type="button" class="site-menu-toggle" aria-expanded="false" aria-controls="site-nav">Menú</button>
      <nav class="site-nav" id="site-nav" aria-label="Navegación principal">
        <a href="${projectHref}">Proyecto</a>
        <div class="site-nav-apps" role="group" aria-labelledby="site-nav-apps">
          <span class="site-nav-apps__label" id="site-nav-apps">Aplicaciones</span>
          <a href="${base}visor.html">Explorador</a>
          <a href="${base}gemelo.html">Gemelo urbano</a>
          <a href="${base}vista-aerea-3d.html">Vista aérea 3D</a>
        </div>
        <a href="${base}catalogo.html"${currentAttr("catalogo", current)}>Catálogo</a>
        <a href="${base}cuaderno/"${currentAttr("cuaderno", current)}>Cuaderno</a>
        <a href="${base}origen.html"${currentAttr("origen", current)}>Origen</a>
      </nav>
      <span class="project-status">Iniciativa abierta en desarrollo</span>
    </header>
  `;
}

// scriptMenuCabecera() serializa esta función para el Cuaderno: no puede usar
// nada de fuera de su cuerpo (imports, constantes ni otras funciones).
export function activarMenuCabecera(documento: Document): void {
  const raiz = documento.documentElement;
  if (raiz.classList.contains("con-menu")) return;
  raiz.classList.add("con-menu");

  const menuAbierto = () =>
    documento.querySelector<HTMLElement>('.site-menu-toggle[aria-expanded="true"]');

  // Delegación en el documento: el catálogo vuelve a pintar la cabecera.
  documento.addEventListener("click", (evento) => {
    if (!(evento.target instanceof Element)) return;
    const boton = evento.target.closest(".site-menu-toggle");
    if (boton) {
      const abierto = boton.getAttribute("aria-expanded") === "true";
      boton.setAttribute("aria-expanded", String(!abierto));
    } else if (evento.target.closest(".site-nav a")) {
      menuAbierto()?.setAttribute("aria-expanded", "false");
    }
  });

  documento.addEventListener("keydown", (evento) => {
    const boton = menuAbierto();
    if (evento.key !== "Escape" || !boton) return;
    const focoDentro = boton.closest(".site-header")?.contains(documento.activeElement);
    boton.setAttribute("aria-expanded", "false");
    if (focoDentro) boton.focus();
  });
}

export function scriptMenuCabecera(): string {
  return `<script>(${activarMenuCabecera.toString()})(document);</script>`;
}

export function renderSiteFooter(homeHref: string, base = "./"): string {
  return `
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-main">
          <div class="footer-brand">
            <a class="wordmark footer-wordmark" href="${homeHref}">Qurtuba GeoHub</a>
            <p class="footer-mission">
              Iniciativa abierta sobre Córdoba, creada por
              <a href="${base}origen.html">Patricio Soriano Castro</a>.
            </p>
            <p class="footer-status">
              <span class="status-indicator" aria-hidden="true"></span>
              Datos abiertos · Explorador, Gemelo urbano y Vista aérea 3D · En desarrollo
            </p>
          </div>
          <nav class="footer-nav" aria-label="Enlaces del proyecto">
            <div class="footer-col">
              <h2>Plataforma</h2>
              <a href="${base}visor.html">Explorador</a>
              <a href="${base}gemelo.html">Gemelo urbano</a>
              <a href="${base}vista-aerea-3d.html">Vista aérea 3D</a>
              <a href="${base}catalogo.html">Catálogo de datos</a>
              <a href="${base}cuaderno/">Cuaderno</a>
              <a href="${base}#capacidades">Capacidades</a>
            </div>
            <div class="footer-col">
              <h2>Proyecto</h2>
              <a href="${base}origen.html">Origen</a>
              <a href="${base}como-se-construye.html">Cómo se construye Qurtuba</a>
            </div>
            <div class="footer-col">
              <h2>Recursos</h2>
              <a href="${LICENCIA_URL}">Licencia</a>
              <a href="${REPOSITORIO_URL}/issues">Incidencias y sugerencias</a>
              <a href="${REPOSITORIO_URL}#readme">Documentación</a>
            </div>
          </nav>
        </div>
        <div class="footer-base">
          <p>
            Contenido publicado con atribución, procedencia y licencias de cada
            fuente.
          </p>
          <a class="footer-top-link" href="${homeHref}">
            Volver al inicio <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  `;
}
