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
  cuaderno: "Disponible",
  catalogo: "Disponible",
  datos: "En desarrollo",
  laboratorio: "En desarrollo",
  buscador: "En desarrollo",
  analizar: "Planificado",
  observatorio: "Planificado",
  iot: "Planificado",
} as const satisfies Record<string, Estado>;

export const GLOSARIO = {
  "gemelo-digital": {
    termino: "Gemelo digital urbano",
    definicion:
      "Representación digital de una ciudad que reúne su forma, sus datos y sus cambios en el tiempo para poder consultarla y analizarla. En Qurtuba es un objetivo a largo plazo, no algo terminado.",
  },
  iot: {
    termino: "IoT",
    definicion:
      "Internet de las cosas: sensores y otros aparatos conectados que envían sus mediciones por internet. En Qurtuba está previsto, todavía no disponible.",
  },
  lod1: {
    termino: "LOD1",
    definicion:
      "Nivel de detalle 1. Cada edificio se dibuja como un volumen simple, con la forma de su planta y una sola altura, sin tejados ni detalles de fachada.",
  },
  malla: {
    termino: "Malla",
    definicion:
      "Superficie en 3D formada por muchos triángulos unidos, con fotografías aéreas encima. La que usa la Vista aérea 3D solo abarca una parte de Córdoba.",
  },
  pnoa: {
    termino: "PNOA",
    definicion:
      "Plan Nacional de Ortofotografía Aérea, coordinado por el Instituto Geográfico Nacional (IGN). De él proceden la fotografía aérea que sirve de mapa de fondo en el Explorador y el modelo de la Vista aérea 3D.",
  },
  sig: {
    termino: "SIG",
    definicion:
      "Sistemas de información geográfica: programas para guardar, consultar, analizar y mostrar en un mapa datos que tienen una ubicación.",
  },
} as const;

type ClaveGlosario = keyof typeof GLOSARIO;

function enlaceTermino(
  clave: ClaveGlosario,
  texto: string = GLOSARIO[clave].termino,
): string {
  return `<a class="text-link term-link" href="#glosario-${clave}" aria-label="${texto}: definición en el glosario">${texto}</a>`;
}

function enlazarPrimera(texto: string, forma: string, clave: ClaveGlosario): string {
  return texto.replace(forma, enlaceTermino(clave, forma));
}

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
      "Tres aplicaciones para explorar Córdoba: el Explorador, para consultar datos abiertos y medir en planta (distancias y superficies sobre el mapa); el Gemelo urbano, para analizar sus edificios en 2D y 3D; y la Vista aérea 3D, para mirar la ciudad tal como se ve desde el aire.",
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
    enlaceTexto: "Abrir la sección editorial",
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
      "Conservar origen, fecha, licencia, atribución, cobertura, sistema de coordenadas y transformaciones de la información publicada.",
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

function renderGlosario(): string {
  const entradas = (Object.keys(GLOSARIO) as ClaveGlosario[])
    .map(
      (clave) => `
        <div>
          <dt id="glosario-${clave}">${GLOSARIO[clave].termino}</dt>
          <dd>${GLOSARIO[clave].definicion}</dd>
        </div>
      `,
    )
    .join("");
  return `
    <section class="subchapter glossary" id="glosario" aria-labelledby="glosario-title">
      <div class="subchapter-head">
        <p class="eyebrow">Términos técnicos</p>
        <h3 id="glosario-title">Glosario breve.</h3>
      </div>
      <dl class="glossary-list">${entradas}</dl>
    </section>
  `;
}

function textoAplicacion(texto: string): string {
  return enlazarPrimera(enlazarPrimera(texto, "LOD1", "lod1"), "PNOA", "pnoa");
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
          <p>${textoAplicacion(`${aplicacion.lema} ${aplicacion.subtitulo}.`)}</p>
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
    const descripcion =
      ambito.id === "laboratorio"
        ? enlazarPrimera(ambito.descripcion, "IoT", "iot")
        : ambito.descripcion;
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
        <p>${descripcion}</p>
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
              Un ${enlaceTermino("gemelo-digital", "gemelo digital urbano")} requiere datos de calidad, metadatos de
              procedencia (su origen, fecha y licencia), interoperabilidad (que
              distintos sistemas puedan compartirlos), dimensión temporal y herramientas para
              consultar y analizar la ciudad. La plataforma aporta valor antes
              de alcanzar ese horizonte y declara con claridad qué capacidades
              existen en cada momento.
            </p>
            <p>
              Algunos términos técnicos de esta página enlazan a un
              <a class="text-link" href="#glosario">glosario breve</a>.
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
            la vez. Los estados indican la situación real de cada ámbito.
          </p>
        </div>
        ${renderLeyenda()}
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
              catastrales mediante CartoCiudad (el servicio público estatal de direcciones), con resultados representados
              en el mapa y acceso a la ficha del Catastro cuando procede.
            </p>
            <a class="card-link" href="./visor.html">Probar en el Explorador</a>
          </article>
          <article class="capability-card">
            ${estadoTarjeta(ESTADO_ELEMENTOS.cuaderno)}
            <h3>Sección editorial</h3>
            <p>
              Publica metodologías, experiencias, decisiones técnicas,
              formación y aplicaciones profesionales de la IA a los ${enlaceTermino("sig")}. No es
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
              en el Explorador o descargar en GeoJSON (un formato abierto de datos geográficos).
            </p>
            <a class="card-link" href="./catalogo.html">Abrir el catálogo</a>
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
                zona cubierta por la ${enlaceTermino("malla", "malla")} PNOA del IGN. La delimitación de las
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
        ${renderGlosario()}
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
