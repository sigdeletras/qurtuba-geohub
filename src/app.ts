import { getAplicacionesDisponibles, urlFichaAplicacion } from "./viewer-apps";
import { initChapterIndex } from "./chapter-index";
import { renderSiteFooter } from "./footer";
import { renderSiteHeader } from "./site-chrome";

type Estado = "Disponible" | "En desarrollo" | "Planificado";

export const ESTADO_ELEMENTOS = {
  cuaderno: "Disponible",
  catalogo: "Disponible",
} as const satisfies Record<string, Estado>;

const AMBITOS = [
  {
    numero: "01",
    titulo: "Datos",
    descripcion:
      "Catálogo de datos abiertos, ya disponible, con la fuente, la procedencia y la licencia de cada conjunto; y observatorio, con estadísticas y calidad de los datos, todavía pendiente.",
  },
  {
    numero: "02",
    titulo: "Explorar",
    descripcion:
      "Tres aplicaciones para explorar Córdoba: el Explorador, para consultar datos abiertos y medir en planta (distancias y superficies sobre el mapa); el Gemelo urbano, para analizar sus edificios en 2D y 3D; y la Vista aérea 3D, para mirar la ciudad tal como se ve desde el aire.",
    enlace: "./visor.html",
    enlaceTexto: "Abrir el Explorador",
  },
  {
    numero: "03",
    titulo: "Analizar",
    descripcion:
      "Indicadores, estadísticas y análisis espacial para construir conocimiento territorial con método explicable.",
  },
  {
    numero: "04",
    titulo: "Laboratorio",
    descripcion:
      "Prototipos, datos dinámicos, IoT, 3D y experimentación con tecnologías geoespaciales.",
    enlace: "#laboratorio",
    enlaceTexto: "Ver IA en Qurtuba",
  },
  {
    numero: "05",
    titulo: "Cuaderno",
    descripcion:
      "Memoria editorial de metodologías, decisiones técnicas, formación y transferencia de conocimiento.",
    enlace: "./cuaderno/",
    enlaceTexto: "Abrir la sección editorial",
  },
] as const;

function estadoTarjeta(estado: Estado): string {
  const disponible = estado === "Disponible";
  return `<span class="card-status${disponible ? " card-status-available" : ""}">${estado}</span>`;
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
    const enlace =
      "enlace" in ambito
        ? `<a class="card-link" href="${ambito.enlace}">${ambito.enlaceTexto}</a>`
        : "";

    return `
      <article class="scope-card${ambito.titulo === "Laboratorio" ? " scope-card-lab" : ""}">
        <span class="card-number">${ambito.numero}</span>
        <h3>${ambito.titulo}</h3>
        <p>${ambito.descripcion}</p>
        ${enlace}
      </article>
    `;
  }).join("");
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
        <h1 id="hero-title">Comprender Córdoba a través de sus (geo)datos.</h1>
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
          <a class="primary-link" href="./visor.html">Explorador</a>
          <a class="outline-link" href="./gemelo.html">Gemelo urbano</a>
          <a class="outline-link" href="./cuaderno/">Cuaderno</a>
          <a class="secondary-link" href="#plataforma">Cómo se organiza</a>
        </div>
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
              Qurtuba GeoHub reúne información geoespacial sobre la ciudad de
              Córdoba (España) para facilitar su consulta, comparación y
              reutilización. El proyecto conecta datos abiertos publicados por
              entidades públicas, representación cartográfica, análisis
              territorial y experimentación tecnológica.
            </p>
            <p>
              Un gemelo digital urbano requiere datos de calidad, metadatos de
              procedencia (su origen, fecha y licencia), interoperabilidad (que
              distintos sistemas puedan compartirlos), dimensión temporal y herramientas para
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
            Estos ámbitos organizan la
            plataforma sin exigir que todas las capacidades estén disponibles a
            la vez.
          </p>
        </div>
        <div class="scope-grid">${renderAmbitos()}</div>
      </section>

      <section class="chapter chapter--lab lab" data-chapter="03" id="laboratorio" aria-labelledby="laboratorio-title">
        <header class="chapter-head">
          <p class="eyebrow">Línea transversal · Laboratorio</p>
        </header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="laboratorio-title">IA en Qurtuba</h2>
          <div class="chapter-summary">
            <p class="section-intro">
              La inteligencia artificial forma parte de cómo construimos Qurtuba,
              con dirección y validación humanas, y abre nuevas posibilidades de
              experimentación en el ámbito geoespacial. No hay funcionalidades de
              IA comprometidas ni asistentes conversacionales en producción.
            </p>
            <a class="text-link" href="./como-se-construye.html">Cómo se construye Qurtuba →</a>
          </div>
        </div>
      </section>

      <section class="chapter chapter--paper capabilities" data-chapter="04" id="capacidades" aria-labelledby="capacidades-title">
        <header class="chapter-head">
          <p class="eyebrow">Capacidades actuales</p>
        </header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="capacidades-title">Lo que ya puedes hacer.</h2>
          <p class="section-intro">
            Aquí encuentras las capacidades que ya puedes usar y las
            aplicaciones publicadas.
          </p>
        </div>
        <div class="capability-grid">
          <article class="capability-card">
            ${estadoTarjeta(ESTADO_ELEMENTOS.cuaderno)}
            <h3>Sección editorial</h3>
            <p>
              Publica metodologías, experiencias, decisiones técnicas,
              formación y aplicaciones profesionales de la IA a los SIG. No es
              un blog corporativo ni un registro automático de actividad.
            </p>
            <a class="card-link" href="./cuaderno/">Abrir la sección editorial</a>
          </article>
          <article class="capability-card">
            ${estadoTarjeta(ESTADO_ELEMENTOS.catalogo)}
            <h3>Catálogo de datos</h3>
            <p>
              Listado de datos abiertos de Córdoba con la procedencia y la
              licencia de cada conjunto, que puedes filtrar por temática, abrir
              en el Explorador o descargar en GeoJSON (un formato abierto de datos
              geográficos).
            </p>
            <a class="card-link" href="./catalogo.html">Abrir el catálogo</a>
          </article>
        </div>
        ${renderCapacidadesVisor()}
      </section>

      <section class="chapter chapter--mist notebook" data-chapter="05" id="cuaderno" aria-labelledby="cuaderno-title">
        <header class="chapter-head">
          <p class="eyebrow">Cuaderno</p>
        </header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="cuaderno-title">Memoria de método y aprendizaje.</h2>
          <div class="chapter-summary">
            <p class="section-intro">
              Es la sección editorial de Qurtuba GeoHub. Recoge metodologías,
              experiencias profesionales, decisiones técnicas, formación y
              aplicaciones de la IA a los SIG con contexto y fuentes. Por ahora
              contiene una pieza de demostración.
            </p>
            <a class="primary-link" href="./cuaderno/">Abrir la sección editorial</a>
          </div>
        </div>
      </section>

      <section class="chapter chapter--dark principles" data-chapter="06" id="principios" aria-labelledby="principios-title">
        <header class="chapter-head">
          <p class="eyebrow">Cómo se trabaja</p>
        </header>
        <div class="chapter-grid chapter-grid--principles">
          <div class="chapter-summary">
            <h2 id="principios-title">Apertura, interoperabilidad y trazabilidad.</h2>
            <p class="chapter-deck">
              Cuatro criterios para publicar, documentar y validar la información.
            </p>
          </div>
          <svg class="principles-graphic" viewBox="0 0 360 260" role="img" focusable="false"
            aria-labelledby="principios-grafico-title" aria-describedby="principios-grafico-desc">
            <title id="principios-grafico-title">Criterios en torno al dato</title>
            <desc id="principios-grafico-desc">El dato, en el centro, unido a cuatro criterios: apertura, interoperabilidad, trazabilidad y calidad.</desc>
            <path class="principles-graphic__shape" d="M90 58 150 108M270 58 210 108M90 202 150 152M270 202 210 152"/>
            <circle class="principles-graphic__shape principles-graphic__core" cx="180" cy="130" r="38"/>
            <rect class="principles-graphic__shape" x="2" y="10" width="168" height="48" rx="8"/>
            <rect class="principles-graphic__shape" x="190" y="10" width="168" height="48" rx="8"/>
            <rect class="principles-graphic__shape" x="2" y="202" width="168" height="48" rx="8"/>
            <rect class="principles-graphic__shape" x="190" y="202" width="168" height="48" rx="8"/>
            <text class="principles-graphic__label" x="180" y="136">Dato</text>
            <text class="principles-graphic__label" x="86" y="40">Apertura</text>
            <text class="principles-graphic__label" x="274" y="40">Interoperabilidad</text>
            <text class="principles-graphic__label" x="86" y="232">Trazabilidad</text>
            <text class="principles-graphic__label" x="274" y="232">Calidad</text>
          </svg>
        </div>
      </section>
    </main>
    ${renderSiteFooter("#inicio")}
  `;

  initChapterIndex(root);
}
