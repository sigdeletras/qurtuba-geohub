import { LICENCIA_URL, REPOSITORIO_URL, VISION_URL } from "./site-links";

export function renderSiteFooter(homeHref: string): string {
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
              Datos abiertos · Visor 2D/3D · En desarrollo
            </p>
          </div>
          <nav class="footer-nav" aria-label="Enlaces del proyecto">
            <div class="footer-col">
              <h2>Plataforma</h2>
              <a href="./visor.html">Visor 2D/3D</a>
              <a href="./cuaderno/">Cuaderno</a>
              <a href="./#capacidades">Capacidades</a>
            </div>
            <div class="footer-col">
              <h2>Proyecto</h2>
              <a href="./origen.html">Origen</a>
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
