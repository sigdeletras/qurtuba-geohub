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
          datos y de mi experiencia profesional y comunitaria.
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
            <img
              class="author-photo"
              src="./media/autor/patricio-soriano.webp"
              width="320"
              height="320"
              loading="lazy"
              decoding="async"
              alt="Patricio Soriano Castro"
            />
            <p>
              Soy <strong>Patricio Soriano Castro</strong>, geógrafo y desarrollador
              especializado en tecnologías de información geográfica. Mi trabajo
              combina dirección de proyectos geoespaciales, implantación de SIG,
              infraestructuras de datos y desarrollo de aplicaciones cartográficas open
              source. Parto siempre de comprender el territorio y el problema que hay que
              resolver.
              Puedes conocer mi trayectoria en
              <a class="text-link" href="https://sigdeletras.com/sobre-mi/">SIGdeletras</a>,
              mi actividad en
              <a class="text-link" href="https://github.com/sigdeletras">GitHub</a>
              y mi perfil en
              <a class="text-link" href="https://es.linkedin.com/in/patriciosorianocastro">LinkedIn</a>.
            </p>
            <p>
              Desde mi responsabilidad actual en el Área de Sistemas de
              Información Geográfica y Desarrollo de
              <a class="text-link" href="https://geoinnova.org/quienes-somos/">Geoinnova</a>,
              y a través de
              <a class="text-link" href="https://sigdeletras.com/">SIGdeletras</a>,
              impulso un espacio para explorar el territorio, compartir
              conocimiento y experimentar con tecnologías geoespaciales abiertas.
              La
              <a class="text-link" href="https://sigdeletras.com/formacion/">formación</a>
              y las
              <a class="text-link" href="https://sigdeletras.com/presentaciones/">ponencias</a>
              forman parte de esa línea de transferencia.
            </p>
            <p>
              Mi relación con el ecosistema abierto incluye la organización de
              <a class="text-link" href="https://geoinquietos.org/grupos/cordoba">Geoinquietos Córdoba</a>,
              la pertenencia a
              <a class="text-link" href="https://www.osgeo.org/">OSGeo</a>,
              como miembro con derecho a voto de su capítulo hispanohablante, a la
              Asociación QGIS España y a GeoDevelopers, y la colaboración en
              OpenStreetMap.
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
