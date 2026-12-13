import { renderSiteFooter } from "./footer";
import { renderSiteHeader } from "./site-chrome";
import { REPOSITORIO_URL, VISION_URL } from "./site-links";

export function renderComoSeConstruye(root: HTMLElement): void {
  root.innerHTML = \`
    \${renderSiteHeader({
      homeHref: "./",
      projectHref: "./#proyecto",
      base: "./",
    })}
    <main>
      <section class="chapter chapter--paper build-hero" aria-labelledby="build-title">
        <p class="eyebrow">Método de trabajo</p>
        <h1 id="build-title">Una plataforma geoespacial, construida con IA y criterio humano.</h1>
        <p class="hero-copy">
          Qurtuba GeoHub se desarrolla mediante un proceso de ingeniería de
          software apoyado en agentes de IA. La dirección técnica, las decisiones
          y la responsabilidad sobre el resultado siguen siendo humanas.
        </p>
        <p class="hero-status">
          <span class="status-indicator" aria-hidden="true"></span>
          Método actual de construcción · Supervisión humana · Validación continua
        </p>
      </section>

      <nav class="chapter-index chapter-index--build" aria-label="Apartados de la página">
        <ol>
          <li><a href="#ciclo"><span class="chapter-index__number">01</span>Ciclo</a></li>
          <li><a href="#entorno"><span class="chapter-index__number">02</span>Entorno</a></li>
          <li><a href="#supervision"><span class="chapter-index__number">03</span>Supervisión</a></li>
          <li><a href="#investigacion"><span class="chapter-index__number">04</span>Investigación</a></li>
        </ol>
      </nav>

      <section class="chapter chapter--mist build-cycle" data-chapter="01" id="ciclo" aria-labelledby="cycle-title">
        <header class="chapter-head"><p class="eyebrow">De la necesidad a la mejora</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="cycle-title">Un ciclo de trabajo definido y verificable.</h2>
          <p class="section-intro">Cada cambio parte de una necesidad concreta, se acota antes de programar y termina con evidencias que permiten revisarlo.</p>
        </div>
        <ol class="build-steps">
          <li><span class="build-step-number">01</span><h3>Briefing y análisis</h3><p>Se estudian el problema, el contexto territorial y técnico, las restricciones, los riesgos y las alternativas.</p></li>
          <li><span class="build-step-number">02</span><h3>Descomposición funcional</h3><p>Las necesidades se convierten en Issues acotados, con alcance, dependencias y criterios de aceptación.</p></li>
          <li><span class="build-step-number">03</span><h3>Especificación</h3><p>El enfoque SDD concreta el comportamiento esperado, las exclusiones, las decisiones y cómo se verificará el cambio.</p></li>
          <li><span class="build-step-number">04</span><h3>Autorización humana</h3><p>La persona mantenedora revisa y aprueba el alcance antes de iniciar la implementación. Un Issue abierto no la activa por sí solo.</p></li>
          <li><span class="build-step-number">05</span><h3>Implementación agéntica</h3><p>Los agentes trabajan sobre una rama específica, con el contexto, las instrucciones y las herramientas disponibles para la tarea.</p></li>
          <li><span class="build-step-number">06</span><h3>Validación técnica</h3><p>Se ejecutan pruebas, análisis estático, formato, comprobación de tipos, compilación y CI. Se añaden pruebas funcionales y geoespaciales cuando corresponda.</p></li>
          <li><span class="build-step-number">07</span><h3>Pull Request y revisión</h3><p>Los cambios y sus evidencias se presentan para revisión humana. Los agentes no aprueban ni integran sus propias propuestas.</p></li>
          <li><span class="build-step-number">08</span><h3>Documentación y aprendizaje</h3><p>Se actualizan las especificaciones, las decisiones, el backlog y la documentación necesaria para mantener la trazabilidad.</p></li>
        </ol>
      </section>

      <section class="chapter chapter--paper build-environment" data-chapter="02" id="entorno" aria-labelledby="environment-title">
        <header class="chapter-head"><p class="eyebrow">El entorno de trabajo</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="environment-title">Un contexto compartido, no una instrucción aislada.</h2>
          <p class="section-intro">Los agentes no trabajan únicamente con una petición. Se apoyan en un entorno preparado para conocer el proyecto, respetar sus límites y comprobar los cambios.</p>
        </div>
        <div class="build-environment-grid">
          <article><span class="card-number">01</span><h3>Instrucciones y límites</h3><p>Reglas del repositorio, convenciones, alcance permitido y decisiones que no deben modificarse sin autorización.</p></article>
          <article><span class="card-number">02</span><h3>Contexto y documentación</h3><p>Visión del proyecto, modelo de dominio, especificaciones, ADR y documentación técnica pertinente para cada tarea.</p></article>
          <article><span class="card-number">03</span><h3>Procedimientos y herramientas</h3><p>Skills especializadas, scripts y herramientas de desarrollo seleccionadas según el trabajo que se va a realizar.</p></article>
          <article><span class="card-number">04</span><h3>Controles de calidad</h3><p>Pruebas, hooks y workflows de integración continua que aportan comprobaciones repetibles sobre el código.</p></article>
        </div>
        <p class="build-note">Este conjunto suele denominarse <strong>harness</strong>: el entorno de instrucciones, contexto, herramientas y controles que encuadra el trabajo de los agentes. No depende de un proveedor o modelo concreto.</p>
      </section>

      <section class="chapter chapter--dark build-supervision" data-chapter="03" id="supervision" aria-labelledby="supervision-title">
        <header class="chapter-head"><p class="eyebrow">Responsabilidad y control</p></header>
        <div class="chapter-grid chapter-grid--principles">
          <h2 id="supervision-title">La IA participa. La responsabilidad no se delega.</h2>
          <p class="chapter-deck">La automatización ayuda a ejecutar tareas y repetir controles, pero no sustituye el criterio profesional ni la revisión del producto.</p>
        </div>
        <div class="build-supervision-grid">
          <div><h3>Decisiones humanas</h3><ul><li>Definir prioridades y alcance.</li><li>Aprobar especificaciones e inicio de implementación.</li><li>Valorar los resultados y aceptar los cambios.</li><li>Revisar y decidir la integración de cada Pull Request.</li></ul></div>
          <div><h3>Verificaciones técnicas</h3><ul><li>Lint, formato, tipos, tests y compilación.</li><li>Integración continua sobre cada propuesta.</li><li>Comprobaciones funcionales y de accesibilidad.</li><li>Validación geoespacial de CRS, unidades, geometrías, precisión y resultados cuando proceda.</li></ul></div>
        </div>
        <p class="build-note build-note-dark">Una CI correcta demuestra que han pasado sus controles automatizados; no certifica por sí sola la validez territorial de los datos ni el comportamiento completo de la interfaz.</p>
      </section>

      <section class="chapter chapter--mist build-research" data-chapter="04" id="investigacion" aria-labelledby="research-title">
        <header class="chapter-head"><p class="eyebrow">Otras líneas de IA</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="research-title">Construir Qurtuba e investigar con SIG son líneas distintas.</h2>
          <p class="section-intro">El uso de IA para desarrollar la plataforma no debe confundirse con las experiencias de aplicación profesional ni con posibles funcionalidades futuras para sus visitantes.</p>
        </div>
        <div class="build-research-grid">
          <article><span class="card-number">Línea secundaria</span><h3>IA aplicada a SIG y análisis geográfico</h3><p>Experimentación con datos ráster y vectoriales, automatización de geoprocesos, interpretación territorial y herramientas geoespaciales. Es una línea de aprendizaje y transferencia profesional.</p><a class="text-link" href="./cuaderno/">Consultar el Cuaderno</a></article>
          <article><span class="card-number">Posibilidad exploratoria</span><h3>IA integrada en la plataforma</h3><p>Podrán estudiarse prototipos en el Laboratorio si aparece un caso de uso justificado y se evalúan su utilidad, coste, privacidad y mantenimiento. No es una capacidad comprometida del visor ni se plantea actualmente un asistente conversacional.</p><a class="text-link" href="\${VISION_URL}">Consultar la visión del proyecto</a></article>
        </div>
        <div class="build-references">
          <p>Documentación del método:</p>
          <a class="text-link" href="\${REPOSITORIO_URL}/blob/master/docs/ai-development.md">Desarrollo agéntico e IA en Qurtuba</a>
          <a class="text-link" href="\${REPOSITORIO_URL}/blob/master/docs/development/github-issue-workflow.md">Flujo de trabajo SDD</a>
          <a class="text-link" href="\${REPOSITORIO_URL}/blob/master/AGENTS.md">Instrucciones del repositorio</a>
        </div>
      </section>
    </main>
    \${renderSiteFooter("./")}
  \`;
}
