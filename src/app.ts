import { getAplicacionesDisponibles, urlFichaAplicacion } from "./viewer-apps";
import { initChapterIndex } from "./chapter-index";
import { renderSiteFooter } from "./footer";
import { renderSiteHeader } from "./site-chrome";

export const SIGNIFICADO_ESTADOS = {
  Disponible: "publicado y utilizable ahora.",
  "En desarrollo": "en construcción; una parte puede estar ya publicada.",
  Planificado: "previsto, todavía no disponible.",
} as const;

type Estado = keyof typeof SIGNIFICADO_ESTADOS;

export const ESTADO_ELEMENTOS = {
  explorar: "Disponible",
  catalogo: "Disponible",
  cuaderno: "Disponible",
  datos: "En desarrollo",
  laboratorio: "En desarrollo",
  buscador: "En desarrollo",
  analizar: "Planificado",
  observatorio: "Planificado",
  iot: "Planificado",
} as const satisfies Record<string, Estado>;

const AMBITOS = [
  {
    id: "datos",
    numero: "01",
    titulo: "Datos",
    descripcion:
      "Catálogo de datos abiertos, ya disponible, con la fuente, la procedencia y la licencia de cada conjunto; y observatorio, con estadísticas y calidad de los datos, todavía pendiente.",
  },
  {
    id: "explorar",
    numero: "02",
    titulo: "Explorar",
    descripcion:
      "Tres aplicaciones para explorar Córdoba: el Explorador, para consultar datos abiertos y medir en planta; el Gemelo urbano, para analizar sus edificios en 2D y 3D; y la Vista aérea 3D, para mirar la ciudad tal como se ve desde el aire.",
    enlace: "./visor.html",
    enlaceTexto: "Abrir el Explorador",
  },
  {
    id: "analizar",
    numero: "03",
    titulo: "Analizar",
    descripcion:
      "Indicadores, estadísticas y análisis espacial para construir conocimiento territorial con método explicable.",
  },
  {
    id: "laboratorio",
    numero: "04",
    titulo: "Laboratorio",
    descripcion:
      "Prototipos, datos dinámicos, IoT, 3D y experimentación con tecnologías geoespaciales.",
    enlace: "#laboratorio",
    enlaceTexto: "Ver IA en Qurtuba",
  },
  {
    id: "cuaderno",
    numero: "05",
    titulo: "Cuaderno",
    descripcion:
      "Memoria editorial de metodologías, decisiones técnicas, formación y transferencia de conocimiento.",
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

function estadoTarjeta(estado: Estado): string {
  const disponible = estado === "Disponible";
  return `<span class="card-status${disponible ? " card-status-available" : ""}">${estado}</span>`;
}

function renderEstadoHero(): string {
  const disponibles = [
    ["explorar", "aplicaciones"],
    ["catalogo", "catálogo"],
    ["cuaderno", "Cuaderno"],
  ] as const;
  const nombres = disponibles
    .filter(([clave]) => ESTADO_ELEMENTOS[clave] === "Disponible")
    .map(([, nombre]) => nombre);
  return `Disponible: ${new Intl.ListFormat("es", { style: "long", type: "conjunction" }).format(nombres)}`;
}

function renderLeyenda(): string {
  const entradas = (Object.keys(SIGNIFICADO_ESTADOS) as Estado[])
    .map(
      (estado) => `
        <div>
          <dt>${estado}</dt>
          <dd>${SIGNIFICADO_ESTADOS[estado]}</dd>
        </div>
      `,
    )
    .join("");
  return `<dl class="status-legend">${entradas}</dl>`;
}

function renderPendientes(): string {
  const pendientes = [
    ["observatorio", "Observatorio de datos abiertos."],
    ["iot", "Información IoT y otras capas temáticas."],
    ["analizar", "Indicadores y análisis territorial."],
  ] as const;
  return pendientes
    .map(
      ([clave, texto]) =>
        `<li>${texto} <span class="pending-status">${ESTADO_ELEMENTOS[clave]}</span></li>`,
    )
    .join("");
}

function renderCapacidadesVisor(): string {
  const aplicaciones = getAplicacionesDisponibles();
  if (aplicaciones.length === 0) {
    return "";
  }

  const tarjetas = aplicaciones
    .map(
      (aplicacion) => `
        <article class="app-card">
          <div class="app-card__head">
            <span class="card-number">Aplicación</span>
            <span class="card-status card-status-available">Disponible</span>
          </div>
          <h4>${aplicacion.nombre}</h4>
          <p>${aplicacion.lema} ${aplicacion.subtitulo}.</p>
          <div class="app-card-actions">
            <a class="card-link" href="./${aplicacion.entrada}">Abrir ${aplicacion.nombre}</a>
            <a class="card-link card-link-secondary" href="${urlFichaAplicacion(aplicacion.id)}">Ficha</a>
          </div>
        </article>
      `,
    )
    .join("");

  return `
    <section class="subchapter apps" aria-labelledby="capacidades-visor-title">
      <div class="subchapter-head">
        <p class="eyebrow">Aplicaciones</p>
        <h3 id="capacidades-visor-title">Cada aplicación, para una tarea.</h3>
      </div>
      <p class="section-intro apps-intro">
        Consulta los datos abiertos de Córdoba en el
        <a class="text-link" href="./visor.html">Explorador</a> y analiza sus
        edificios (Noroeste, Santa Cruz y Las Quemadas) en el
        <a class="text-link" href="./gemelo.html">Gemelo urbano</a>, o mira la
        ciudad desde el aire en la
        <a class="text-link" href="./vista-aerea-3d.html">Vista aérea 3D</a>.
      </p>
      <div class="app-list">${tarjetas}</div>
    </section>
  `;
}

function renderAmbitos(): string {
  return AMBITOS.map((ambito) => {
    const estado = ESTADO_ELEMENTOS[ambito.id];
    const disponible = estado === "Disponible";
    const enlace =
      "enlace" in ambito
        ? `<a class="card-link" href="${ambito.enlace}">${ambito.enlaceTexto}</a>`
        : "";

    return `
      <article class="scope-card${ambito.id === "laboratorio" ? " scope-card-lab" : ""}">
        <div class="scope-card-top">
          <span class="card-number">${ambito.numero}</span>
          <span class="scope-status${disponible ? " scope-status-available" : ""}">${estado}</span>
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
    ${renderSiteHeader({
      homeHref: "#inicio",
      projectHref: "#proyecto",
      base: "./",
    })}
    <main>
      <section class="hero" id="inicio" aria-labelledby="hero-title">
        <div class="hero-contours" aria-hidden="true">
          <div class="hero-contours__ink"></div>
        </div>
        <p class="eyebrow">Córdoba · datos abiertos · información geoespacial</p>
        <h1 id="hero-title">Comprender Córdoba a través de sus datos.</h1>
        <p class="hero-copy">
          Una plataforma abierta para explorar, analizar y experimentar con
          información geoespacial de Córdoba. Un laboratorio de datos
          territoriales y desarrollo progresivo del
          <a
            class="text-link"
            href="https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos"
            >gemelo digital urbano</a
          >.
        </p>
        <div class="hero-actions">
          <a class="primary-link" href="./visor.html">Explorar Córdoba</a>
          <a class="secondary-link" href="#plataforma">Cómo se organiza</a>
        </div>
        <p class="hero-status">
          <span class="status-indicator" aria-hidden="true"></span>
          ${renderEstadoHero()}
        </p>
      </section>

      <nav class="chapter-index" aria-label="Capítulos de la portada">
        <ol>
          <li><a href="#proyecto"><span class="chapter-index__number">01</span>Proyecto</a></li>
          <li><a href="#plataforma"><span class="chapter-index__number">02</span>Modelo</a></li>
          <li><a href="#laboratorio"><span class="chapter-index__number">03</span>IA en Qurtuba</a></li>
          <li><a href="#capacidades"><span class="chapter-index__number">04</span>Capacidades</a></li>
          <li><a href="#cuaderno"><span class="chapter-index__number">05</span>Cuaderno</a></li>
          <li><a href="#principios"><span class="chapter-index__number">06</span>Principios</a></li>
        </ol>
      </nav>

      <section class="chapter chapter--paper purpose" data-chapter="01" id="proyecto" aria-labelledby="proyecto-title">
        <header class="chapter-head">
          <p class="eyebrow">El proyecto</p>
        </header>
        <div class="chapter-grid chapter-grid--split">
          <div class="chapter-lead">
            <h2 id="proyecto-title">Un laboratorio abierto de datos territoriales.</h2>
            <blockquote class="pull-quote">
              Un gemelo digital urbano no es solo una vista en 3D.
            </blockquote>
          </div>
          <div class="prose">
            <p>
              Qurtuba GeoHub reúne información geoespacial sobre Córdoba para
              facilitar su consulta, comparación y reutilización. El proyecto
              conecta datos abiertos, representación cartográfica, análisis
              territorial y experimentación tecnológica.
            </p>
            <p>
              Un gemelo digital urbano requiere datos de calidad, metadatos de
              procedencia, interoperabilidad, dimensión temporal y herramientas para
              consultar y analizar la ciudad. La plataforma aporta valor antes
              de alcanzar ese horizonte y declara con claridad qué capacidades
              existen en cada momento.
            </p>
            <p class="origin-reference">
              Conoce el
              <a class="text-link" href="./origen.html">origen y el enfoque profesional</a>
              de esta iniciativa.
            </p>
          </div>
        </div>
      </section>

      <section class="chapter chapter--mist platform" data-chapter="02" id="plataforma" aria-labelledby="plataforma-title">
        <header class="chapter-head">
          <p class="eyebrow">Modelo de plataforma</p>
        </header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="plataforma-title">Cinco ámbitos, un mismo territorio.</h2>
          <p class="section-intro">
            Datos, Explorar, Analizar, Laboratorio y Cuaderno organizan la
            plataforma sin exigir que todas las capacidades estén disponibles a
            la vez. Los estados indican la situación real de cada ámbito.
          </p>
        </div>
        ${renderLeyenda()}
        <div class="scope-grid">${renderAmbitos()}</div>
      </section>

      <section class="chapter chapter--lab lab" data-chapter="03" id="laboratorio" aria-labelledby="laboratorio-title">
        <header class="chapter-head">
          <p class="eyebrow">Línea transversal · Laboratorio y Cuaderno</p>
        </header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="laboratorio-title">IA en Qurtuba</h2>
          <p class="section-intro">
            La inteligencia artificial forma parte de cómo construimos Qurtuba
            y abre nuevas posibilidades de experimentación en el ámbito
            geoespacial.
          </p>
        </div>
        <div class="lab-primary">
          <div class="lab-primary__content">
            <p class="eyebrow">Línea principal · Método actual</p>
            <h3>Desarrollo agéntico</h3>
            <p>
              Qurtuba GeoHub se está construyendo con el apoyo activo de la
              inteligencia artificial mediante un enfoque de desarrollo
              agéntico.
            </p>
            <p>
              Los agentes participan en distintas fases de ingeniería de
              software: análisis, especificación, planificación, programación,
              documentación y validación.
            </p>
            <p>
              La dirección técnica, las decisiones y la supervisión del proceso
              corresponden a una persona. La revisión y la validación final
              siguen siendo humanas.
            </p>
            <a class="text-link" href="./como-se-construye.html">Cómo se construye Qurtuba →</a>
          </div>
          <aside class="lab-note" aria-labelledby="lab-note-title">
            <h3 id="lab-note-title">Criterio y supervisión humana.</h3>
            <p>
              La IA amplía la capacidad de trabajo, pero no sustituye el
              conocimiento geográfico, el criterio técnico ni la responsabilidad
              sobre el resultado.
            </p>
          </aside>
        </div>
        <div class="lab-secondary-grid">
          <article class="lab-secondary-card">
            <p class="eyebrow">Experimentación y transferencia</p>
            <h3>IA aplicada a SIG y análisis geográfico</h3>
            <p>
              Investigación y experimentación con datos ráster y vectoriales,
              análisis territorial, automatización de procesos SIG y herramientas
              geoespaciales. Una línea de aprendizaje y transferencia profesional,
              no una capacidad que se dé por integrada en Qurtuba.
            </p>
          </article>
          <article class="lab-secondary-card">
            <p class="eyebrow">Línea exploratoria</p>
            <h3>IA integrada en la plataforma</h3>
            <p>
              Investigación sobre posibles aplicaciones para consultar,
              interpretar y explotar información geoespacial. Su desarrollo
              dependerá de casos de uso justificados y de evaluar utilidad,
              coste, privacidad y mantenimiento. No hay funcionalidades de IA
              comprometidas ni asistentes conversacionales en producción.
            </p>
          </article>
        </div>
      </section>

      <section class="chapter chapter--paper capabilities" data-chapter="04" id="capacidades" aria-labelledby="capacidades-title">
        <header class="chapter-head">
          <p class="eyebrow">Capacidades actuales</p>
        </header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="capacidades-title">Lo que ya puedes hacer.</h2>
          <p class="section-intro">
            Aquí encuentras las capacidades que ya puedes usar, las
            aplicaciones publicadas y lo que todavía falta.
          </p>
        </div>
        <div class="capability-grid">
          <article class="capability-card">
            ${estadoTarjeta(ESTADO_ELEMENTOS.buscador)}
            <h3>Buscador y geolocalizador</h3>
            <p>
              Localiza direcciones, entidades geográficas y referencias
              catastrales mediante CartoCiudad, con resultados representados
              en el mapa y acceso a la ficha del Catastro cuando procede.
            </p>
            <a class="card-link" href="./visor.html">Probar en el Explorador</a>
          </article>
          <article class="capability-card">
            ${estadoTarjeta(ESTADO_ELEMENTOS.cuaderno)}
            <h3>Cuaderno editorial</h3>
            <p>
              Publica metodologías, experiencias, decisiones técnicas,
              formación y aplicaciones profesionales de la IA a los SIG. No es
              un blog corporativo ni un registro automático de actividad.
            </p>
            <a class="card-link" href="./cuaderno/">Abrir Cuaderno</a>
          </article>
        </div>
        ${renderCapacidadesVisor()}
        <section class="subchapter status" aria-labelledby="estado-title">
          <div class="subchapter-head">
            <p class="eyebrow">Estado del proyecto</p>
            <h3 id="estado-title">Lo que todavía no está disponible.</h3>
          </div>
          <div class="capacity-notes">
            <aside class="areas-note" aria-labelledby="areas-title">
              <h4 id="areas-title">Áreas demostrativas</h4>
              <p>
                El Explorador trabaja con el ámbito municipal. El Gemelo urbano
                cubre los tres ámbitos LOD1 vigentes: Distrito Noroeste, Santa
                Cruz y Pol. Ind. Las Quemadas. La Vista aérea 3D se limita a la
                zona cubierta por la malla PNOA del IGN. La delimitación de las
                áreas demostrativas sigue pendiente.
              </p>
            </aside>
            <aside class="pending-note" aria-labelledby="pendiente-title">
              <h4 id="pendiente-title">Todavía pendiente</h4>
              <ul>
                ${renderPendientes()}
              </ul>
            </aside>
          </div>
        </section>
      </section>

      <section class="chapter chapter--mist notebook" data-chapter="05" id="cuaderno" aria-labelledby="cuaderno-title">
        <header class="chapter-head">
          <p class="eyebrow">Cuaderno</p>
        </header>
        <div class="notebook-grid">
          <div class="chapter-lead">
            <h2 id="cuaderno-title">Memoria de método y aprendizaje.</h2>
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

      <section class="chapter chapter--dark principles" data-chapter="06" id="principios" aria-labelledby="principios-title">
        <header class="chapter-head">
          <p class="eyebrow">Cómo se trabaja</p>
        </header>
        <div class="chapter-grid chapter-grid--principles">
          <h2 id="principios-title">Apertura, interoperabilidad y trazabilidad.</h2>
          <p class="chapter-deck">
            Cuatro criterios que ordenan cómo se publica, se documenta y se
            valida la información.
          </p>
        </div>
        <div class="principle-grid">${renderPrincipios()}</div>
      </section>
    </main>
    ${renderSiteFooter("#inicio")}
  `;

  initChapterIndex(root);
}
