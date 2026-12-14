import { initChapterIndex } from "./chapter-index";
import { renderSiteFooter } from "./footer";
import { renderSiteHeader } from "./site-chrome";
import { VISION_URL } from "./site-links";

export function renderOrigen(root: HTMLElement): void {
  root.innerHTML = `
    ${renderSiteHeader({
      homeHref: "./",
      projectHref: "./#proyecto",
      base: "./",
      current: "origen",
    })}
    <main>
      <section class="chapter chapter--paper origin-hero" aria-labelledby="origin-title">
        <p class="eyebrow">Origen y enfoque</p>
        <h1 id="origin-title">Una iniciativa abierta sobre Córdoba.</h1>
        <p class="hero-copy">
          Qurtuba GeoHub nace del interés por comprender Córdoba a través de sus
          datos y de la experiencia profesional y comunitaria de su impulsor.
        </p>
        <p class="hero-status">
          <span class="status-indicator" aria-hidden="true"></span>
          Iniciativa independiente · Córdoba · Conocimiento verificable
        </p>
      </section>

      <nav class="chapter-index chapter-index--origin" aria-label="Apartados de la página">
        <ol>
          <li><a href="#trayectoria"><span class="chapter-index__number">01</span>Trayectoria</a></li>
          <li><a href="#criterio"><span class="chapter-index__number">02</span>Criterio</a></li>
        </ol>
      </nav>

      <section class="chapter chapter--mist origin-trayectoria" data-chapter="01" id="trayectoria" aria-labelledby="trayectoria-title">
        <header class="chapter-head">
          <p class="eyebrow">Trayectoria y enfoque</p>
        </header>
        <div class="chapter-grid chapter-grid--split">
          <div class="chapter-lead">
            <h2 id="trayectoria-title">Experiencia profesional, comunidad y transferencia.</h2>
            <blockquote class="pull-quote">
              Una iniciativa independiente, abierta a la reutilización.
            </blockquote>
          </div>
          <div class="origin-body prose">
            <p>
              <strong>Patricio Soriano Castro</strong> es geógrafo y desarrollador
              especializado en tecnologías de información geográfica. Su trabajo
              combina análisis territorial, implantación de SIG, desarrollo de
              aplicaciones cartográficas open source y dirección de proyectos.
              Puedes conocer su trayectoria en
              <a class="text-link" href="https://sigdeletras.com/sobre-mi/">SIGdeletras</a>,
              su actividad en
              <a class="text-link" href="https://github.com/sigdeletras">GitHub</a>
              y su perfil en
              <a class="text-link" href="https://es.linkedin.com/in/patriciosorianocastro">LinkedIn</a>.
            </p>
            <p>
              Desde su responsabilidad actual en el Área de Sistemas de
              Información Geográfica y Desarrollo de
              <a class="text-link" href="https://geoinnova.org/quienes-somos/">Geoinnova</a>,
              y a través de
              <a class="text-link" href="https://sigdeletras.com/">SIGdeletras</a>,
              impulsa un espacio para explorar el territorio, compartir
              conocimiento y experimentar con tecnologías geoespaciales abiertas.
              La
              <a class="text-link" href="https://sigdeletras.com/formacion/">formación</a>
              y las
              <a class="text-link" href="https://sigdeletras.com/presentaciones/">ponencias</a>
              forman parte de esa línea de transferencia.
            </p>
            <p>
              Su relación con el ecosistema abierto incluye la organización y
              dinamización de
              <a class="text-link" href="https://geoinquietos.org/grupos/cordoba">Geoinquietos Córdoba</a>,
              la pertenencia a
              <a class="text-link" href="https://www.osgeo.org/">OSGeo</a> y la
              participación en comunidades relacionadas con QGIS y OpenStreetMap.
              Entre los proyectos públicos se encuentra el complemento QGIS
              <a
                class="text-link"
                href="https://github.com/sigdeletras/Spanish_Inspire_Catastral_Downloader"
                >Spanish INSPIRE Catastral Downloader</a
              >.
            </p>
            <p>
              La aplicación profesional de la inteligencia artificial a los SIG y
              al análisis geográfico es otra línea de experimentación y
              aprendizaje: análisis de datos ráster y vectoriales, automatización
              de geoprocesos y evaluación de herramientas geoespaciales. Se
              documenta en la
              <a class="text-link" href="${VISION_URL}">visión del proyecto</a> y
              en el <a class="text-link" href="./cuaderno/">Cuaderno</a>, sin
              convertirla en una funcionalidad de producción.
            </p>
          </div>
        </div>
      </section>

      <section class="chapter chapter--dark origin-closing" data-chapter="02" id="criterio" aria-labelledby="criterio-title">
        <header class="chapter-head">
          <p class="eyebrow">Criterio abierto</p>
        </header>
        <div class="chapter-grid chapter-grid--principles">
          <h2 id="criterio-title">El conocimiento territorial, comprensible y verificable.</h2>
          <p class="chapter-deck">
            Qurtuba GeoHub se mantiene como una iniciativa independiente, abierta
            a la reutilización. Su identidad y sus objetivos pueden crecer con la
            participación de otras personas.
          </p>
        </div>
        <div class="sheet-actions">
          <a class="primary-link" href="./">Volver a la portada</a>
          <a class="secondary-link" href="${VISION_URL}">Leer la visión del proyecto</a>
        </div>
      </section>
    </main>
    ${renderSiteFooter("./")}
  `;

  initChapterIndex(root);
}
