import { construirUrlVisor, getAplicacionesDisponibles } from "./apps";

const REPOSITORIO_URL = "https://github.com/sigdeletras/qurtuba-geohub";
const VISION_URL =
  "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md";
const LICENCIA_URL =
  "https://github.com/sigdeletras/qurtuba-geohub/blob/master/LICENSE";

const AMBITOS = [
  {
    id: "datos",
    numero: "01",
    titulo: "Datos",
    descripcion:
      "Catálogo y observatorio de información territorial: fuentes, procedencia, licencias, calidad y reutilización.",
    estado: "En preparación",
  },
  {
    id: "explorar",
    numero: "02",
    titulo: "Explorar",
    descripcion:
      "Visor geoespacial y aplicaciones temáticas para navegar, localizar y consultar el territorio en 2D y 3D.",
    estado: "Disponible",
    enlace: "./visor.html",
    enlaceTexto: "Abrir visor",
  },
  {
    id: "analizar",
    numero: "03",
    titulo: "Analizar",
    descripcion:
      "Indicadores, estadísticas y análisis espacial para construir conocimiento territorial con método explicable.",
    estado: "Propuesto",
  },
  {
    id: "laboratorio",
    numero: "04",
    titulo: "Laboratorio",
    descripcion:
      "Prototipos, datos dinámicos, IoT, 3D y experimentación con IA aplicada a SIG y al desarrollo geoespacial.",
    estado: "En preparación",
  },
  {
    id: "cuaderno",
    numero: "05",
    titulo: "Cuaderno",
    descripcion:
      "Memoria editorial de metodologías, decisiones técnicas, formación y transferencia de conocimiento.",
    estado: "Disponible",
    enlace: "./cuaderno/",
    enlaceTexto: "Abrir Cuaderno",
  },
] as const;

const PRINCIPIOS = [
  {
    titulo: "Apertura y reutilización",
    descripcion:
      "Priorizar datos, formatos y estándares abiertos, respetando en todo momento las licencias y los derechos de cada fuente.",
  },
  {
    titulo: "Interoperabilidad",
    descripcion:
      "Separar datos, servicios y aplicaciones, y adoptar estándares cuando exista una necesidad concreta y verificable.",
  },
  {
    titulo: "Trazabilidad",
    descripcion:
      "Conservar origen, fecha, licencia, atribución, cobertura, CRS y transformaciones de la información publicada.",
  },
  {
    titulo: "Calidad y reproducibilidad",
    descripcion:
      "Documentar métodos, parámetros y limitaciones. La visualización no sustituye la validación del dato.",
  },
] as const;

function renderAplicaciones(): string {
  const aplicaciones = getAplicacionesDisponibles();
  if (aplicaciones.length === 0) {
    return "";
  }

  const tarjetas = aplicaciones
    .map(
      (aplicacion) => `
        <article class="app-card">
          <span class="card-number">Aplicación</span>
          <h3>${aplicacion.nombre}</h3>
          <p>${aplicacion.resumen}</p>
          <span class="card-status card-status-available">Disponible</span>
          <div class="app-card-actions">
            <a class="card-link" href="${construirUrlVisor(aplicacion, aplicacion.vistaInicial)}">Abrir ${aplicacion.nombre}</a>
            <a class="card-link card-link-secondary" href="./ficha.html?app=${aplicacion.id}">Ficha</a>
          </div>
        </article>
      `,
    )
    .join("");

  return `
    <section class="apps" aria-labelledby="apps-title">
      <div class="section-heading">
        <p class="eyebrow">Aplicaciones del visor</p>
        <h2 id="apps-title">Empieza por lo que necesitas hacer.</h2>
      </div>
      <div class="app-grid">${tarjetas}</div>
    </section>
  `;
}

function renderAmbitos(): string {
  return AMBITOS.map((ambito) => {
    const disponible = ambito.estado === "Disponible";
    const enlace =
      "enlace" in ambito
        ? `<a class="card-link" href="${ambito.enlace}">${ambito.enlaceTexto}</a>`
        : "";

    return `
      <article class="scope-card${ambito.id === "laboratorio" ? " scope-card-lab" : ""}">
        <div class="scope-card-top">
          <span class="card-number">${ambito.numero}</span>
          <span class="scope-status${disponible ? " scope-status-available" : ""}">${ambito.estado}</span>
        </div>
        <h3>${ambito.titulo}</h3>
        <p>${ambito.descripcion}</p>
        ${enlace}
      </article>
    `;
  }).join("");
}

function renderPrincipios(): string {
  return PRINCIPIOS.map(
    (principio) => `
      <article class="principle-card">
        <h3>${principio.titulo}</h3>
        <p>${principio.descripcion}</p>
      </article>
    `,
  ).join("");
}

export function renderApp(root: HTMLElement): void {
  root.innerHTML = `
    <header class="site-header">
      <a class="wordmark" href="#inicio">Qurtuba GeoHub</a>
      <nav class="site-nav" aria-label="Navegación principal">
        <a href="#proyecto">Proyecto</a>
        <a href="./visor.html">Explorar</a>
        <a href="./cuaderno/">Cuaderno</a>
      </nav>
      <span class="project-status">Iniciativa abierta en desarrollo</span>
    </header>
    <main>
      <section class="hero" id="inicio" aria-labelledby="hero-title">
        <p class="eyebrow">Córdoba · datos abiertos · información geoespacial</p>
        <h1 id="hero-title">Comprender Córdoba a través de sus datos.</h1>
        <p class="hero-copy">
          Una plataforma abierta para explorar, analizar y experimentar con
          información geoespacial de Córdoba. Un laboratorio de datos
          territoriales y desarrollo progresivo del gemelo digital urbano.
        </p>
        <div class="hero-actions">
          <a class="primary-link" href="./visor.html">Explorar Córdoba</a>
          <a class="secondary-link" href="#plataforma">Cómo se organiza</a>
        </div>
        <p class="hero-status">
          <span class="status-indicator" aria-hidden="true"></span>
          Visor 2D/3D disponible · Cuaderno abierto · Catálogo en preparación
        </p>
      </section>

      <section class="section purpose" id="proyecto" aria-labelledby="proyecto-title">
        <div class="section-heading">
          <p class="eyebrow">El proyecto</p>
          <h2 id="proyecto-title">Un laboratorio abierto de datos territoriales.</h2>
        </div>
        <div class="purpose-grid">
          <div class="prose">
            <p>
              Qurtuba GeoHub reúne información geoespacial sobre Córdoba para
              facilitar su consulta, comparación y reutilización. El proyecto
              conecta datos abiertos, representación cartográfica, análisis
              territorial y experimentación tecnológica.
            </p>
            <p>
              Un gemelo digital urbano no es solo una vista en 3D. Requiere
              datos de calidad, metadatos de procedencia, interoperabilidad,
              dimensión temporal y herramientas para consultar y analizar la
              ciudad. La plataforma aporta valor antes de alcanzar ese
              horizonte y declara con claridad qué capacidades existen en cada
              momento.
            </p>
          </div>
          <aside class="scope-note" aria-labelledby="alcance-title">
            <h3 id="alcance-title">Una iniciativa propia y abierta</h3>
            <ul>
              <li>No es un portal oficial del Ayuntamiento de Córdoba.</li>
              <li>No es un producto, encargo ni proyecto corporativo de Geoinnova.</li>
              <li>No es una web personal, un CV ni un portafolio.</li>
              <li>El gemelo digital urbano es un horizonte transversal, no una sección ni un visor 3D.</li>
            </ul>
          </aside>
        </div>
      </section>

      <section class="section platform" id="plataforma" aria-labelledby="plataforma-title">
        <div class="section-heading">
          <p class="eyebrow">Modelo de plataforma</p>
          <h2 id="plataforma-title">Cinco ámbitos, un mismo territorio.</h2>
        </div>
        <p class="section-intro">
          Datos, Explorar, Analizar, Laboratorio y Cuaderno organizan la
          plataforma sin exigir que todas las capacidades estén disponibles a
          la vez. Los estados indican la situación real de cada ámbito.
        </p>
        <div class="scope-grid">${renderAmbitos()}</div>
        <aside class="ai-line" aria-labelledby="ia-title">
          <p class="eyebrow">Línea transversal · Laboratorio y Cuaderno</p>
          <h3 id="ia-title">IA aplicada a SIG y desarrollo</h3>
          <p>
            La aplicación profesional de la inteligencia artificial es una
            línea de experimentación, aprendizaje y transferencia, no una
            funcionalidad de producción de esta plataforma.
          </p>
          <ul class="ai-list">
            <li><strong>Análisis geográfico:</strong> exploración de datos ráster y vectoriales, metodologías y documentación territorial.</li>
            <li><strong>Desarrollo geoespacial:</strong> generación y revisión de código, automatización, pruebas y agentes especializados.</li>
            <li><strong>Infraestructuras de datos:</strong> integración controlada con PostgreSQL/PostGIS y servicios geoespaciales mediante protocolos como MCP.</li>
            <li><strong>Evaluación y formación:</strong> modelos y herramientas abiertas, privacidad, reproducibilidad y transferencia a profesionales del sector.</li>
          </ul>
          <p class="ai-note">
            El criterio geográfico y técnico sigue siendo imprescindible para
            formular el problema, elegir los datos, interpretar los resultados
            y validar su calidad.
          </p>
          <a class="text-link" href="${VISION_URL}">Leer la visión completa en GitHub</a>
        </aside>
      </section>

      <section class="section capabilities" id="capacidades" aria-labelledby="capacidades-title">
        <div class="section-heading">
          <p class="eyebrow">Capacidades actuales</p>
          <h2 id="capacidades-title">Lo que ya puedes hacer.</h2>
        </div>
        <div class="capability-grid">
          <article class="capability-card">
            <span class="card-status card-status-available">Disponible</span>
            <h3>Visor PNOA 2D y 3D</h3>
            <p>
              Navega por Córdoba con ortofotografía PNOA en 2D y contexto de
              teselas 3D. El ámbito actual es municipal; la delimitación de
              áreas demostrativas sigue pendiente.
            </p>
            <a class="card-link" href="./visor.html">Abrir visor de Córdoba</a>
          </article>
          <article class="capability-card">
            <span class="card-status">En evolución</span>
            <h3>Buscador y geolocalizador</h3>
            <p>
              Localiza direcciones, entidades geográficas y referencias
              catastrales mediante CartoCiudad, con resultados representados
              en el mapa y acceso a la ficha del Catastro cuando procede.
            </p>
            <a class="card-link" href="./visor.html">Probar en el visor</a>
          </article>
          <article class="capability-card">
            <span class="card-status card-status-available">Disponible</span>
            <h3>Cuaderno editorial</h3>
            <p>
              Publica metodologías, experiencias, decisiones técnicas,
              formación y aplicaciones profesionales de la IA a los SIG. No es
              un blog corporativo ni un registro automático de actividad.
            </p>
            <a class="card-link" href="./cuaderno/">Abrir Cuaderno</a>
          </article>
        </div>
        ${renderAplicaciones()}
        <div class="capacity-notes">
          <aside class="areas-note" aria-labelledby="areas-title">
            <h3 id="areas-title">Áreas demostrativas</h3>
            <p>
              La delimitación de las primeras áreas demostrativas sigue
              pendiente. El visor trabaja por ahora con el ámbito municipal y
              no atribuye cobertura temática a barrios concretos.
            </p>
          </aside>
          <aside class="pending-note" aria-labelledby="pendiente-title">
            <h3 id="pendiente-title">Todavía en preparación</h3>
            <ul>
              <li>Catálogo y observatorio de datos abiertos.</li>
              <li>Edificios LOD1 e información IoT.</li>
              <li>Indicadores y análisis territorial.</li>
              <li>Funcionalidades de IA en producción.</li>
            </ul>
          </aside>
        </div>
      </section>

      <section class="section profile" id="impulso" aria-labelledby="impulso-title">
        <div class="profile-grid">
          <div>
            <p class="eyebrow">Origen y enfoque profesional</p>
            <h2 id="impulso-title">Impulsado desde Córdoba.</h2>
            <p>
              Qurtuba GeoHub es una iniciativa abierta impulsada por
              <strong>Patricio Soriano Castro</strong>, geógrafo y desarrollador
              especializado en tecnologías de información geográfica. Su
              trayectoria en implantación de SIG, análisis territorial,
              desarrollo geoespacial open source y dirección de proyectos se
              combina con la participación en Geoinquietos Córdoba y OSGeo, la
              formación y la divulgación técnica.
            </p>
            <p>
              Desde su responsabilidad actual en el Área de Sistemas de
              Información Geográfica y Desarrollo de Geoinnova, y a través de
              SIGdeletras, impulsa un espacio para explorar el territorio,
              compartir conocimiento y experimentar con tecnologías
              geoespaciales abiertas y con la aplicación práctica de la IA a
              los SIG y al desarrollo de software. Entre sus proyectos públicos
              se encuentra el complemento QGIS
              <a class="text-link" href="https://github.com/sigdeletras/Spanish_Inspire_Catastral_Downloader">Spanish INSPIRE Catastral Downloader</a>.
            </p>
            <p class="profile-note">
              La referencia a Geoinnova describe el contexto profesional actual
              del impulsor. No atribuye a la organización la propiedad,
              financiación, patrocinio ni ejecución de Qurtuba GeoHub.
            </p>
          </div>
          <aside class="profile-links" aria-labelledby="profile-links-title">
            <h3 id="profile-links-title">Perfil y proyecto</h3>
            <ul>
              <li><a href="https://es.linkedin.com/in/patriciosorianocastro">LinkedIn profesional</a></li>
              <li><a href="https://geoinnova.org/quienes-somos/">Geoinnova</a></li>
              <li><a href="https://github.com/sigdeletras">GitHub</a></li>
              <li><a href="https://sigdeletras.com/sobre-mi/">SIGdeletras</a></li>
              <li><a href="https://sigdeletras.com/formacion/">Formación</a></li>
              <li><a href="https://sigdeletras.com/presentaciones/">Ponencias</a></li>
              <li><a href="https://www.osgeo.org/">OSGeo</a></li>
              <li><a href="https://geoinquietos.org/grupos/cordoba">Geoinquietos Córdoba</a></li>
              <li><a href="${REPOSITORIO_URL}">Repositorio del proyecto</a></li>
            </ul>
          </aside>
        </div>
      </section>

      <section class="section notebook" id="cuaderno" aria-labelledby="cuaderno-title">
        <div class="section-heading">
          <p class="eyebrow">Cuaderno</p>
          <h2 id="cuaderno-title">Memoria de método y aprendizaje.</h2>
        </div>
        <div class="notebook-grid">
          <div class="prose">
            <p>
              Cuaderno es la sección editorial de Qurtuba GeoHub. Recoge
              metodologías, experiencias profesionales, decisiones técnicas,
              formación y aplicaciones de la IA a los SIG con contexto y
              fuentes.
            </p>
            <p>
              No publica automáticamente actividad de redes sociales, no
              reproduce artículos completos sin revisar derechos y edición y no
              se convierte en un diario de commits. Cada texto debe aportar
              conocimiento reutilizable.
            </p>
          </div>
          <aside class="notebook-card" aria-labelledby="notebook-card-title">
            <p class="eyebrow">Acceso editorial</p>
            <h3 id="notebook-card-title">Leer, entender, reutilizar.</h3>
            <p>
              Una pieza de demostración publicada y un flujo editorial en
              evolución. El Cuaderno crecerá con metodologías, casos y
              aprendizajes del proyecto.
            </p>
            <a class="primary-link" href="./cuaderno/">Abrir Cuaderno</a>
          </aside>
        </div>
      </section>

      <section class="section principles" id="principios" aria-labelledby="principios-title">
        <div class="section-heading">
          <p class="eyebrow">Cómo se trabaja</p>
          <h2 id="principios-title">Apertura, interoperabilidad y trazabilidad.</h2>
        </div>
        <div class="principle-grid">${renderPrincipios()}</div>
      </section>
    </main>
    <footer class="site-footer">
      <div class="footer-brand">
        <span class="wordmark">Qurtuba GeoHub</span>
        <p>
          Iniciativa abierta sobre Córdoba. No es un portal oficial ni un
          producto de Geoinnova.
        </p>
      </div>
      <nav class="footer-nav" aria-label="Enlaces del proyecto">
        <a href="${REPOSITORIO_URL}">Repositorio</a>
        <a href="${VISION_URL}">Visión</a>
        <a href="${LICENCIA_URL}">Licencia</a>
        <a href="./cuaderno/">Cuaderno</a>
      </nav>
    </footer>
  `;
}
