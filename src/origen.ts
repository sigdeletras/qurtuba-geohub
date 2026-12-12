const REPOSITORIO_URL = "https://github.com/sigdeletras/qurtuba-geohub";
const VISION_URL =
  "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md";
const LICENCIA_URL =
  "https://github.com/sigdeletras/qurtuba-geohub/blob/master/LICENSE";

export function renderOrigen(root: HTMLElement): void {
  root.innerHTML = `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <nav class="site-nav" aria-label="Navegación principal">
        <a href="./#proyecto">Proyecto</a>
        <a href="./visor.html">Explorar</a>
        <a href="./cuaderno/">Cuaderno</a>
        <a href="./origen.html" aria-current="page">Origen</a>
      </nav>
    </header>
    <main class="sheet-main">
      <article class="sheet origin-page" aria-labelledby="origin-title">
        <p class="eyebrow">Origen y enfoque</p>
        <h1 id="origin-title">Una iniciativa abierta sobre Córdoba.</h1>
        <p class="sheet-summary">
          Qurtuba GeoHub nace del interés por comprender Córdoba a través de sus
          datos y de la experiencia profesional y comunitaria de su impulsor.
        </p>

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
            al desarrollo es otra línea de experimentación y aprendizaje:
            análisis de datos ráster y vectoriales, desarrollo asistido,
            automatización, evaluación de modelos y transferencia. Se documenta
            en la
            <a class="text-link" href="${VISION_URL}">visión del proyecto</a> y
            en el <a class="text-link" href="./cuaderno/">Cuaderno</a>, sin
            convertirla en una funcionalidad de producción.
          </p>
          <p>
            Qurtuba GeoHub se mantiene como una iniciativa independiente, abierta
            a la reutilización y orientada a que el conocimiento sobre el
            territorio sea comprensible y verificable. Su identidad y sus
            objetivos pueden crecer con la participación de otras personas.
          </p>
        </div>

        <div class="sheet-actions">
          <a class="primary-link" href="./">Volver a la portada</a>
          <a class="secondary-link" href="${VISION_URL}">Leer la visión del proyecto</a>
        </div>
      </article>
    </main>
    <footer class="site-footer">
      <div class="footer-brand">
        <span class="wordmark">Qurtuba GeoHub</span>
        <p>
          Iniciativa abierta sobre Córdoba, impulsada desde la experiencia
          profesional y comunitaria.
        </p>
      </div>
      <nav class="footer-nav" aria-label="Enlaces del proyecto">
        <a href="${REPOSITORIO_URL}">Repositorio</a>
        <a href="${VISION_URL}">Visión</a>
        <a href="${LICENCIA_URL}">Licencia</a>
        <a href="./cuaderno/">Cuaderno</a>
        <a href="./origen.html">Origen</a>
      </nav>
    </footer>
  `;
}
