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
        <h1 id="build-title">Cómo se construye Qurtuba GeoHub con ayuda de la IA.</h1>
        <p class="hero-copy">
          Los agentes de IA ayudan a analizar, programar, documentar y probar
          Qurtuba GeoHub. La dirección técnica, las decisiones y la
          responsabilidad sobre el resultado son de una persona.
        </p>
        <p class="hero-status">
          <span class="status-indicator" aria-hidden="true"></span>
          Supervisión humana · Pruebas automáticas en cada cambio
        </p>
      </section>

      <nav class="chapter-index chapter-index--build" aria-label="Apartados de la página">
        <ol>
          <li><a href="#lineas-ia"><span class="chapter-index__number">01</span>Líneas de IA</a></li>
          <li><a href="#ciclo"><span class="chapter-index__number">02</span>Ciclo</a></li>
          <li><a href="#entorno"><span class="chapter-index__number">03</span>Entorno</a></li>
          <li><a href="#supervision"><span class="chapter-index__number">04</span>Supervisión</a></li>
        </ol>
      </nav>

      <section class="chapter chapter--lab lab" data-chapter="01" id="lineas-ia" aria-labelledby="ai-lines-title">
        <header class="chapter-head"><p class="eyebrow">Línea transversal · Laboratorio y Cuaderno</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="ai-lines-title">Tres líneas de trabajo con IA.</h2>
          <p class="section-intro">La inteligencia artificial forma parte de la construcción de Qurtuba y abre nuevas posibilidades de experimentación en el ámbito geoespacial.</p>
        </div>
        <div class="lab-primary">
          <div class="lab-primary__content">
            <p class="eyebrow">Línea principal · Método actual</p>
            <h3>Desarrollo agéntico</h3>
            <p>La programación de Qurtuba GeoHub se apoya en agentes de IA, un enfoque conocido como desarrollo agéntico.</p>
            <p>Los agentes participan en el análisis, la especificación, la planificación, la programación, la documentación y la validación.</p>
            <p>Una persona lleva la dirección técnica, decide y supervisa el proceso. También hace la revisión y la validación final.</p>
          </div>
          <aside class="lab-note" aria-labelledby="lab-note-title">
            <h3 id="lab-note-title">Lo que depende de una persona.</h3>
            <p>El conocimiento geográfico, el criterio técnico y la responsabilidad sobre el resultado.</p>
          </aside>
        </div>
        <div class="lab-secondary-grid">
          <article class="lab-secondary-card">
            <p class="eyebrow">Experimentación y transferencia</p>
            <h3>IA aplicada a SIG y análisis geográfico</h3>
            <p>Pruebas con datos ráster y vectoriales, análisis territorial, automatización de procesos SIG y herramientas geoespaciales. Es una línea de aprendizaje y transferencia profesional que no forma parte de las funciones de Qurtuba.</p>
          </article>
          <article class="lab-secondary-card">
            <p class="eyebrow">Línea exploratoria</p>
            <h3>IA integrada en la plataforma</h3>
            <p>Estudio de posibles usos de la IA para consultar, interpretar y aprovechar información geoespacial. Solo se desarrollarán si hay casos de uso justificados, tras valorar su utilidad, coste, privacidad y mantenimiento. No hay funcionalidades de IA comprometidas ni asistentes conversacionales en producción.</p>
          </article>
          <aside class="lab-note" aria-labelledby="notebook-note-title">
            <h3 id="notebook-note-title">Criterio editorial del Cuaderno.</h3>
            <p>Cada artículo debe contar algo útil para otras personas. No se vuelca actividad de redes sociales ni listas de commits, y antes de reproducir un artículo completo se revisan los derechos y la edición.</p>
            <p>El primer artículo cuenta el origen del proyecto. Después llegarán metodologías, casos y aprendizajes.</p>
          </aside>
        </div>
      </section>

      <section class="chapter chapter--mist build-cycle" data-chapter="02" id="ciclo" aria-labelledby="cycle-title">
        <header class="chapter-head"><p class="eyebrow">De la necesidad a la mejora</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="cycle-title">Los pasos de cada cambio.</h2>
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

      <section class="chapter chapter--paper build-environment" data-chapter="03" id="entorno" aria-labelledby="environment-title">
        <header class="chapter-head"><p class="eyebrow">El entorno de trabajo</p></header>
        <div class="chapter-grid chapter-grid--intro">
          <h2 id="environment-title">Con qué trabajan los agentes.</h2>
          <p class="section-intro">Además de la petición, los agentes disponen de un entorno preparado para conocer el proyecto, respetar sus límites y comprobar los cambios.</p>
        </div>
        <div class="build-environment-grid">
          <article><span class="card-number">01</span><h3>Instrucciones y límites</h3><p>Reglas del repositorio, convenciones, alcance permitido y decisiones que no deben modificarse sin autorización.</p></article>
          <article><span class="card-number">02</span><h3>Contexto y documentación</h3><p>Visión del proyecto, modelo de dominio, especificaciones, ADR y documentación técnica pertinente para cada tarea.</p></article>
          <article><span class="card-number">03</span><h3>Procedimientos y herramientas</h3><p>Skills especializadas, scripts y herramientas de desarrollo seleccionadas según el trabajo que se va a realizar.</p></article>
          <article><span class="card-number">04</span><h3>Controles de calidad</h3><p>Pruebas, hooks y workflows de integración continua que comprueban el código de la misma forma cada vez.</p></article>
        </div>
        <p class="build-note">Este conjunto de instrucciones, contexto, herramientas y controles suele llamarse <strong>harness</strong>. No depende de un proveedor o modelo concreto.</p>
      </section>

      <section class="chapter chapter--dark build-supervision" data-chapter="04" id="supervision" aria-labelledby="supervision-title">
        <header class="chapter-head"><p class="eyebrow">Responsabilidad y control</p></header>
        <div class="chapter-grid chapter-grid--principles">
          <h2 id="supervision-title">Las decisiones las toma una persona.</h2>
          <p class="chapter-deck">La automatización sirve para ejecutar tareas y repetir controles. El criterio profesional y la revisión del producto siguen siendo necesarios.</p>
        </div>
        <div class="build-supervision-grid">
          <div><h3>Decisiones humanas</h3><ul><li>Definir prioridades y alcance.</li><li>Aprobar especificaciones e inicio de implementación.</li><li>Valorar los resultados y aceptar los cambios.</li><li>Revisar y decidir la integración de cada Pull Request.</li></ul></div>
          <div><h3>Verificaciones técnicas</h3><ul><li>Lint, formato, tipos, tests y compilación.</li><li>Integración continua sobre cada propuesta.</li><li>Comprobaciones funcionales y de accesibilidad.</li><li>Validación geoespacial de CRS, unidades, geometrías, precisión y resultados cuando proceda.</li></ul></div>
        </div>
        <p class="build-note build-note-dark">Si la integración continua termina bien, se han superado los controles automáticos. La validez territorial de los datos y el comportamiento completo de la interfaz se comprueban aparte.</p>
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
