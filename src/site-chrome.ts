import { LICENCIA_URL, REPOSITORIO_URL, VISION_URL } from "./site-links.ts";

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
      <nav class="site-nav" aria-label="Navegación principal">
        <a href="${projectHref}">Proyecto</a>
        <a href="${base}visor.html">Explorador</a>
        <a href="${base}gemelo.html">Gemelo urbano</a>
        <a href="${base}vista-aerea-3d.html">Vista aérea 3D</a>
        <a href="${base}catalogo.html"${currentAttr("catalogo", current)}>Catálogo</a>
        <a href="${base}cuaderno/"${currentAttr("cuaderno", current)}>Cuaderno</a>
        <a href="${base}origen.html"${currentAttr("origen", current)}>Origen</a>
      </nav>
      <span class="project-status">Iniciativa abierta en desarrollo</span>
    </header>
  `;
}

export function renderSiteFooter(homeHref: string, base = "./"): string {
  return `
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-main">
          <div class="footer-brand">
            <a class="wordmark footer-wordmark" href="${homeHref}">Qurtuba GeoHub</a>
            <p class="footer-mission">
              Iniciativa abierta sobre Córdoba, impulsada desde la experiencia
              profesional y comunitaria.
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
              <a href="${VISION_URL}">Visión</a>
              <a href="${REPOSITORIO_URL}">Repositorio</a>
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
