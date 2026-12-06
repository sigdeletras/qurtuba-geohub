export function renderApp(root: HTMLElement): void {
  root.innerHTML = `
    <header class="site-header">
      <a class="wordmark" href="#inicio">Qurtuba Geohub</a>
      <span class="project-status">Proyecto en desarrollo</span>
    </header>
    <main>
      <section class="hero" id="inicio" aria-labelledby="hero-title">
        <p class="eyebrow">Datos abiertos · Córdoba, España</p>
        <h1 id="hero-title">Explora Córdoba a través de sus datos.</h1>
        <p class="hero-copy">
          Un espacio público para reunir información geoespacial, visualizar el
          territorio y compartir experimentos sobre la ciudad.
        </p>
        <a
          class="primary-link"
          href="https://github.com/sigdeletras/qurtuba-geohub"
        >
          Conoce el proyecto en GitHub
        </a>
      </section>

      <section class="status-panel" aria-labelledby="status-title">
        <div class="status-indicator" aria-hidden="true"></div>
        <div>
          <h2 id="status-title">Estamos preparando la plataforma</h2>
          <p>
            Esta portada presenta el proyecto. El catálogo, el visor 3D y las
            funciones de datos IoT todavía no están disponibles.
          </p>
        </div>
      </section>

      <section class="areas" aria-labelledby="areas-title">
        <div class="section-heading">
          <p class="eyebrow">Qué encontrarás aquí</p>
          <h2 id="areas-title">Una ciudad, muchas capas de información.</h2>
        </div>
        <div class="area-grid">
          <article class="area-card">
            <span class="card-number">01</span>
            <h3>Datos abiertos</h3>
            <p>
              Conjuntos de datos públicos con información sobre sus fuentes,
              licencias y procedencia.
            </p>
            <span class="card-status">En preparación</span>
          </article>
          <article class="area-card">
            <span class="card-number">02</span>
            <h3>Gemelo digital</h3>
            <p>
              Una exploración geoespacial de Córdoba que combinará contexto 3D
              y datos del territorio.
            </p>
            <span class="card-status">En preparación</span>
          </article>
          <article class="area-card">
            <span class="card-number">03</span>
            <h3>Laboratorio de ideas</h3>
            <p>
              Experimentos y aprendizajes sobre datos, tecnología y nuevas
              formas de entender la ciudad.
            </p>
            <span class="card-status">En preparación</span>
          </article>
        </div>
      </section>
    </main>
    <footer class="site-footer">
      <span>Qurtuba Geohub</span>
      <span>Un proyecto abierto sobre Córdoba.</span>
    </footer>
  `;
}
