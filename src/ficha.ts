import {
  LOD1_DATUM_NOTE,
  getCapacidad,
  getCapacidadesDisponibles,
  getHerramientasDeCapacidad,
  getVistasDeCapacidad,
  urlFichaCapacidad,
  urlVisorCapacidad,
  type Capacidad,
} from "./viewer-capabilities";
import { renderSiteFooter } from "./footer";

function renderLista(items: string[], ordered = false): string {
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`;
}

function renderVistasYHerramientas(capacidad: Capacidad): string {
  const vistas = getVistasDeCapacidad(capacidad).map(
    (vista) => `<li>Vista ${vista.toUpperCase()}</li>`,
  );
  const herramientas = getHerramientasDeCapacidad(capacidad)
    .filter((herramienta) => herramienta.tipo === "operacion")
    .map(
      (herramienta) =>
        `<li>${herramienta.nombreAccesible} · ${herramienta.vistas
          .map((vista) => vista.toUpperCase())
          .join(" y ")}</li>`,
    );
  return `
    <section class="sheet-section" aria-labelledby="sheet-vistas-title">
      <h2 id="sheet-vistas-title">Vistas y herramientas</h2>
      <h3>Vistas</h3>
      <ul>${vistas.join("")}</ul>
      <h3>Herramientas</h3>
      <ul>${herramientas.join("")}</ul>
    </section>
  `;
}

function renderFichaEncontrada(capacidad: Capacidad): string {
  const ficha = capacidad.contenidoFicha;
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Capacidad del visor</p>
        <h1 id="sheet-title">${capacidad.nombre}</h1>
        <p class="sheet-task">${capacidad.tarea}</p>
        <p class="sheet-summary">${capacidad.resumen}</p>
        <div class="sheet-actions">
          <a class="primary-link" href="${urlVisorCapacidad(capacidad.id)}">Abrir en el visor</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
        <div class="sheet-grid">
          <section class="sheet-section" aria-labelledby="sheet-que-permite">
            <h2 id="sheet-que-permite">Qué permite</h2>
            <p>${ficha.quePermite}</p>
          </section>
          <section class="sheet-section" aria-labelledby="sheet-como-se-usa">
            <h2 id="sheet-como-se-usa">Cómo se usa</h2>
            ${renderLista(ficha.comoSeUsa, true)}
          </section>
          ${renderVistasYHerramientas(capacidad)}
          <section class="sheet-section" aria-labelledby="sheet-alcance">
            <h2 id="sheet-alcance">Alcance</h2>
            ${renderLista(ficha.alcance)}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-datos">
            <h2 id="sheet-datos">Datos y procedencia</h2>
            ${renderLista(ficha.datos)}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-limitaciones">
            <h2 id="sheet-limitaciones">Limitaciones</h2>
            ${renderLista(ficha.limitaciones)}
          </section>
        </div>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

function renderCapacidadesEnVisor(): string {
  const items = getCapacidadesDisponibles()
    .map(
      (capacidad) =>
        `<li><a href="${urlVisorCapacidad(capacidad.id)}">${capacidad.nombre}</a> · <a href="${urlFichaCapacidad(capacidad.id)}">Ficha de ${capacidad.nombre}</a></li>`,
    )
    .join("");
  return `<ul>${items}</ul>`;
}

function renderFichaGeneralVisor(): string {
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
    <main class="sheet-main">
      <article class="sheet" aria-labelledby="sheet-title">
        <p class="eyebrow">Visor único</p>
        <h1 id="sheet-title">Visor único</h1>
        <p class="sheet-task">
          Explorar Córdoba y activar mediciones, la capa de edificios LOD1 del
          edificios LOD1 (Noroeste, Santa Cruz y Las Quemadas) o las teselas 3D PNOA en un mismo mapa.
        </p>
        <p class="sheet-summary">
          Visor geoespacial estático de Qurtuba GeoHub con MapLibre GL JS y
          deck.gl. Permite navegar en 2D y 3D, buscar direcciones, lugares y
          referencias catastrales, cambiar de mapa base y activar capacidades y
          capas sin recargar la página.
        </p>
        <div class="sheet-actions">
          <a class="primary-link" href="./visor.html">Abrir visor único</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
        <div class="sheet-grid">
          <section class="sheet-section" aria-labelledby="sheet-que-permite">
            <h2 id="sheet-que-permite">Qué permite</h2>
            <p>
              Navegar por el ámbito municipal de Córdoba con ortofotografía PNOA,
              OpenStreetMap o Mapa Base del IGN/CNIG; localizar direcciones,
              lugares y referencias catastrales; medir coordenadas, distancias,
              longitudes y superficies en 2D; consultar coordenadas sobre las
              teselas 3D PNOA; y activar la capa de edificios LOD1 de Noroeste,
              Santa Cruz y Las Quemadas con sus temáticas, ficha del edificio, enlaces al
              Catastro y resumen de la zona visible.
            </p>
          </section>
          <section class="sheet-section" aria-labelledby="sheet-como-se-usa">
            <h2 id="sheet-como-se-usa">Cómo se usa</h2>
            ${renderLista(
              [
                "Abre el visor único y usa el buscador o los controles del mapa para navegar y localizar el territorio.",
                "Cambia entre las vistas 2D y 3D y elige el mapa base en la barra de herramientas.",
                "Abre el menú Mediciones para consultar coordenadas y medir en 2D o para activar la consulta PNOA 3D.",
                "Abre el menú Capas para activar o desactivar las teselas 3D PNOA o la capa de edificios LOD1; son excluyentes y al activar una se desactiva la otra.",
                "Cuando la capa LOD1 está activa aparecen los paneles Edificios y Resumen para consultar atributos, temáticas y estadísticas de la zona visible.",
                "Usa el enlace Ficha de la barra para consultar la ficha general o las fichas de cada capacidad del visor.",
              ],
              true,
            )}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-capacidades-title">
            <h2 id="sheet-capacidades-title">Capacidades del visor</h2>
            ${renderCapacidadesEnVisor()}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-alcance">
            <h2 id="sheet-alcance">Alcance</h2>
            ${renderLista([
              "Ámbito municipal de Córdoba; no se limita la navegación a un barrio o área demostrativa concreta.",
              "La capa LOD1 cubre tres ámbitos: el 05 Distrito NOROESTE (delimitación manual de trabajo, no el límite administrativo oficial), el núcleo secundario de Santa Cruz y el Pol. Ind. Las Quemadas (polígonos DERA).",
              "Las mediciones 2D usan una proyección local ETRS89 / UTM 30N (EPSG:25830) adaptada al entorno urbano de Córdoba.",
              "Las teselas 3D PNOA y la capa LOD1 son excluyentes: no pueden mostrarse a la vez porque usan sistemas de renderizado y formatos que no coinciden visualmente. Las mediciones propias sobre teselas 3D están pendientes de desarrollo.",
            ])}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-datos">
            <h2 id="sheet-datos">Datos y procedencia</h2>
            ${renderLista([
              "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
              "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0, conforme a la política de uso de teselas de OSM.",
              "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
              "Teselas 3D PNOA publicadas por IDEE.",
              "Building de Catastro y BuildingPart enriquecida con alturas y cotas derivadas de MDT02 (IGN/CNIG) para la capa LOD1.",
              "CartoCiudad y Sede Electrónica del Catastro para el buscador y los enlaces catastrales.",
            ])}
          </section>
          <section class="sheet-section" aria-labelledby="sheet-limitaciones">
            <h2 id="sheet-limitaciones">Limitaciones</h2>
            ${renderLista([
              LOD1_DATUM_NOTE,
              "El valor Z devuelto por PNOA 3D se muestra como valor bruto del servicio; no se etiqueta como altitud ni se usa para mediciones verticales.",
              "No se permiten mediciones métricas combinadas entre LOD1 y PNOA 3D.",
              "Las mediciones 2D son planimétricas: no incorporan altura, pendiente ni volumen.",
              "La reutilización de Catastro y MDT02 está aceptada por el mantenedor y su evidencia consta en los manifiestos del LOD1. La capa transforma los datos del Catastro: no sustituye a sus productos ni tiene fehaciencia sobre las circunstancias físicas, jurídicas o económicas de los inmuebles; las cotas derivan del MDT02 (obra derivada, CC-BY 4.0 scne.es). Se ofrece para validación.",
              "Los resultados de medición, la selección del mapa base y el estado de las capas no se guardan al recargar la página.",
            ])}
          </section>
        </div>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

function renderFichaNoEncontrada(): string {
  return `
    <header class="site-header">
      <a class="wordmark" href="./">Qurtuba GeoHub</a>
      <a class="secondary-link" href="./">Volver a la portada</a>
    </header>
    <main class="sheet-main">
      <article class="sheet">
        <p class="eyebrow">Capacidad del visor</p>
        <h1>Capacidad no encontrada</h1>
        <p class="sheet-summary">
          La capacidad solicitada no existe o no está disponible. Puedes volver a la
          portada o abrir el visor único en modo Explorar.
        </p>
        <div class="sheet-actions">
          <a class="primary-link" href="./visor.html">Abrir el visor único</a>
          <a class="secondary-link" href="./">Volver a la portada</a>
        </div>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

export function renderFicha(root: HTMLElement, capacidadId: string | null): void {
  if (!capacidadId) {
    document.title = "Visor único · Qurtuba GeoHub";
    root.innerHTML = renderFichaGeneralVisor();
    return;
  }

  const capacidad = getCapacidad(capacidadId);
  const disponible = capacidad?.estado === "disponible" ? capacidad : undefined;

  if (!disponible) {
    document.title = "Capacidad no encontrada · Qurtuba GeoHub";
    root.innerHTML = renderFichaNoEncontrada();
    return;
  }

  document.title = `${disponible.nombre} · Qurtuba GeoHub`;
  root.innerHTML = renderFichaEncontrada(disponible);
}
