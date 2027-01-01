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
          Qurtuba GeoHub nace de mi interés por comprender Córdoba a través de sus
          datos y de mi experiencia profesional y en comunidades geoespaciales
          abiertas.
        </p>
        <p class="hero-status">
          <span class="status-indicator" aria-hidden="true"></span>
          Iniciativa independiente · Córdoba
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
            <h2 id="trayectoria-title">Quién está detrás del proyecto.</h2>
            <blockquote class="pull-quote">
              Parto siempre del territorio y del problema que hay que resolver.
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
              especializado en tecnologías de información geográfica. Dirijo
              proyectos geoespaciales, implanto SIG, trabajo con infraestructuras de
              datos y desarrollo aplicaciones cartográficas open source.
              Puedes conocer mi trayectoria en
              <a class="text-link" href="https://sigdeletras.com/sobre-mi/">SIGdeletras</a>,
              mi actividad en
              <a class="text-link" href="https://github.com/sigdeletras">GitHub</a>
              y mi perfil en
              <a class="text-link" href="https://es.linkedin.com/in/patriciosorianocastro">LinkedIn</a>.
            </p>
            <p>
              Actualmente tengo responsabilidades en el Área de Sistemas de
              Información Geográfica y Desarrollo de
              <a class="text-link" href="https://geoinnova.org/quienes-somos/">Geoinnova</a>.
              Allí y en
              <a class="text-link" href="https://sigdeletras.com/">SIGdeletras</a>
              exploro el territorio, comparto lo que aprendo y experimento con
              tecnologías geoespaciales abiertas. También imparto
              <a class="text-link" href="https://sigdeletras.com/formacion/">formación</a>
              y doy
              <a class="text-link" href="https://sigdeletras.com/presentaciones/">ponencias</a>.
            </p>
            <p>
              Participo en la organización de
              <a class="text-link" href="https://geoinquietos.org/grupos/cordoba">Geoinquietos Córdoba</a>
              y soy miembro de
              <a class="text-link" href="https://www.osgeo.org/">OSGeo</a>,
              con derecho a voto en su capítulo hispanohablante, de la Asociación
              QGIS España y de GeoDevelopers. También colaboro en OpenStreetMap.
              Entre mis proyectos públicos está el complemento de QGIS
              <a
                class="text-link"
                href="https://github.com/sigdeletras/Spanish_Inspire_Catastral_Downloader"
                >Spanish INSPIRE Catastral Downloader</a
              >.
            </p>
            <p>
              También pruebo cómo aplicar la inteligencia artificial a los SIG y al
              análisis geográfico: analizo datos ráster y vectoriales, automatizo
              geoprocesos y evalúo herramientas geoespaciales. Lo cuento en la
              <a class="text-link" href="${VISION_URL}">visión del proyecto</a> y
              en el <a class="text-link" href="./cuaderno/">Cuaderno</a>. Es
              experimentación y aprendizaje: Qurtuba no incluye funciones de IA.
            </p>
          </div>
        </div>
      </section>

      <section class="chapter chapter--dark origin-closing" data-chapter="02" id="criterio" aria-labelledby="criterio-title">
        <header class="chapter-head">
          <p class="eyebrow">Criterio abierto</p>
        </header>
        <div class="chapter-grid chapter-grid--principles">
          <h2 id="criterio-title">Un proyecto abierto a la participación.</h2>
          <p class="chapter-deck">
            Qurtuba GeoHub es una iniciativa independiente y abierta a la
            reutilización. Puede crecer con lo que aporten otras personas.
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
