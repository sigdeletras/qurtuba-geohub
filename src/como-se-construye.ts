import { renderSiteFooter } from "./footer";
import { renderSiteHeader } from "./site-chrome";
import { REPOSITORIO_URL } from "./site-links";

export function renderComoSeConstruye(root: HTMLElement): void {
  root.innerHTML = `
    ${renderSiteHeader({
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
        </ol>
      </nav>

      <section class="chapter chapter--mist build-cycle" data-chapter="01" id="ciclo" aria-labelledby="cycle-title">
        <header class="chapter-head"><p class="eyebrow">De la necesidad a la mejora</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="cycle-title">Un ciclo de trabajo definido y verificable.</h2>
          <p class="section-intro">Cada cambio parte de una necesidad concreta, se acota antes de programar y termina con evidencias que permiten revisarlo.</p>
        </div>
        <div class="build-flow" role="group" aria-label="Flujo de desarrollo en seis etapas">
          <svg class="build-flow__connections" viewBox="0 0 1200 240" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <marker id="build-flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
              </marker>
            </defs>
            <path class="build-flow__track" d="M100 58 H1100" />
            <path class="build-flow__track build-flow__track--return" d="M1100 58 V210 H100 V58" marker-end="url(#build-flow-arrow)" />
            <path class="build-flow__signal" d="M100 58 H1100" />
            <circle class="build-flow__particle" r="4">
              <animateMotion dur="10s" repeatCount="indefinite" path="M100 58 H1100" />
            </circle>
            <circle class="build-flow__particle build-flow__particle--delayed" r="3">
              <animateMotion dur="10s" begin="-5s" repeatCount="indefinite" path="M100 58 H1100" />
            </circle>
            <circle class="build-flow__particle build-flow__particle--return" r="3.5">
              <animateMotion dur="18s" repeatCount="indefinite" path="M1100 58 V210 H100 V58" />
            </circle>
          </svg>
          <ol class="build-flow__steps">
            <li class="build-flow__step">
              <span class="build-flow__number">01</span>
              <h3>Descubrir</h3>
              <p>Necesidad, briefing y registro de un GitHub Issue.</p>
            </li>
            <li class="build-flow__step">
              <span class="build-flow__number">02</span>
              <h3>Definir</h3>
              <p>SDD, alcance, criterios de aceptación y pruebas.</p>
            </li>
            <li class="build-flow__step build-flow__step--human">
              <span class="build-flow__number">03</span>
              <span class="build-flow__kind">Control humano</span>
              <h3>Autorizar</h3>
              <p>Revisión y aprobación humana antes de implementar.</p>
            </li>
            <li class="build-flow__step">
              <span class="build-flow__number">04</span>
              <h3>Construir</h3>
              <p>Agentes IA, código y documentación en una rama de trabajo.</p>
            </li>
            <li class="build-flow__step">
              <span class="build-flow__number">05</span>
              <h3>Verificar</h3>
              <p>Tests, calidad, integración continua y build.</p>
            </li>
            <li class="build-flow__step build-flow__step--human">
              <span class="build-flow__number">06</span>
              <span class="build-flow__kind">Control humano</span>
              <h3>Revisar</h3>
              <p>Pull Request, aprobación e integración.</p>
            </li>
          </ol>
          <div class="build-flow__return">
            <svg class="build-flow__return-graphic" viewBox="0 0 360 28" aria-hidden="true" focusable="false">
              <defs>
                <marker id="build-flow-return-arrow" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 10 0 L 0 5 L 10 10 z" fill="currentColor" />
                </marker>
              </defs>
              <path class="build-flow__return-track" d="M350 14 H10" marker-end="url(#build-flow-return-arrow)" />
              <circle class="build-flow__return-particle" r="3">
                <animateMotion dur="8s" repeatCount="indefinite" path="M350 14 H10" />
              </circle>
            </svg>
            <p><strong>Mejora continua</strong><span>Documentación actualizada · Trazabilidad · Evidencias · Aprendizajes · Nuevas necesidades</span></p>
          </div>
        </div>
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
        <div class="build-references">
          <p>Documentación del método:</p>
          <a class="text-link" href="${REPOSITORIO_URL}/blob/master/docs/ai-development.md">Desarrollo agéntico e IA en Qurtuba</a>
          <a class="text-link" href="${REPOSITORIO_URL}/blob/master/docs/development/github-issue-workflow.md">Flujo de trabajo SDD</a>
          <a class="text-link" href="${REPOSITORIO_URL}/blob/master/AGENTS.md">Instrucciones del repositorio</a>
        </div>

      </section>

    </main>
    ${renderSiteFooter("./")}
  `;
}
