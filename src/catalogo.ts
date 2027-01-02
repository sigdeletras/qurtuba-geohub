import {
  FILTROS_VACIOS,
  cargarCatalogo,
  contarCatalogo,
  contarPorTema,
  contarRecursos,
  contarRecursosPorTema,
  etiquetaConjuntos,
  etiquetaRecursos,
  renderCifrasCatalogo,
  resumirTexto,
  escaparHtml as escapar,
  filtrarDatasets,
  filtrosDesdeUrl,
  formatearBytes,
  recursosCoincidentes,
  urlCatalogo,
  urlVisorRecurso,
  urlVisorTema,
  valoresUnicos,
  type Catalogo,
  type Dataset,
  type Filtros,
  type Recurso,
  type Tema,
} from "./catalogo-data";
import { significadoFecha, textoFecha } from "./catalogo-fechas";
import {
  avisoAmbito,
  conservaDescripcion,
  textoConjunto,
  textoRecurso,
} from "./catalogo-textos";
import { renderSiteFooter } from "./footer";
import { renderSiteHeader } from "./site-chrome";

const ICONOS: Record<string, string> = {
  movilidad:
    '<path d="M5 16V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8M3 16h18v2H3zM7 12h10M7.5 19v1.5M16.5 19v1.5"/>',
  "zonas-verdes":
    '<path d="M12 21v-7M12 14c-4 0-7-3-7-8 5 0 7 3 7 8zM12 14c4 0 7-3 7-8-5 0-7 3-7 8z"/>',
  agua: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>',
  residuos: '<path d="M4 8h16l-1.500 12h-13zM9 8V5h6v3M10 12v5M14 12v5"/>',
  relieve: '<path d="M3 19l6-11 4 7 2.500-4L21 19z"/>',
  ciudad:
    '<path d="M4 20V9l5-3v14M9 20V4l7 3v13M16 20v-9l4 2v7M3 20h18M12 9h1M12 13h1"/>',
  patrimonio: '<path d="M3 9l9-5 9 5zM5 9v9M9.500 9v9M14.500 9v9M19 9v9M3 20h18"/>',
  cartografia:
    '<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  callejero: '<path d="M5 21l3-18M19 21L16 3M12 5v3M12 11v3M12 17v3"/>',
  "medio-fisico": '<path d="M12 4l9 5-9 5-9-5zM3 14l9 5 9-5"/>',
  economia: '<path d="M4 20h16M7 20v-7M12 20V6M17 20v-10"/>',
  energia: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  turismo: '<path d="M4 8h16v11H4zM9 8V5h6v3M8 8v11M16 8v11"/>',
  servicios:
    '<path d="M12 21s-6-5.500-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11zM12 7.500v5M9.500 10h5"/>',
};

function icono(nombre: string): string {
  return `<svg class="cat-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONOS[nombre] ?? ""}</svg>`;
}

function nombresTemas(catalogo: Catalogo, dataset: Dataset): Tema[] {
  return dataset.temas
    .map((id) => catalogo.temas.find((tema) => tema.id === id))
    .filter((tema): tema is Tema => Boolean(tema));
}

function opciones(valores: string[], actual: string, vacio: string): string {
  return [
    `<option value="">${vacio}</option>`,
    ...valores.map(
      (valor) =>
        `<option value="${escapar(valor)}"${valor === actual ? " selected" : ""}>${escapar(valor)}</option>`,
    ),
  ].join("");
}

function opcionesTemas(catalogo: Catalogo, actual: string): string {
  return [
    '<option value="">Todas</option>',
    ...catalogo.temas.map(
      (tema) =>
        `<option value="${escapar(tema.id)}"${tema.id === actual ? " selected" : ""}>${escapar(tema.nombre)}</option>`,
    ),
  ].join("");
}

function renderCabecera(): string {
  return renderSiteHeader({
    homeHref: "./",
    projectHref: "./#proyecto",
    base: "./",
    current: "catalogo",
  });
}

function renderTemas(catalogo: Catalogo, filtros: Filtros): string {
  const cuentas = contarPorTema(catalogo);
  const recursosPorTema = contarRecursosPorTema(catalogo);
  return catalogo.temas
    .map((tema) => {
      const total = cuentas.get(tema.id) ?? 0;
      const recursos = recursosPorTema.get(tema.id) ?? 0;
      const activo = filtros.tema === tema.id;
      const destino = urlCatalogo({ ...filtros, tema: activo ? "" : tema.id });
      // Hermano del filtro, no anidado: dos acciones con su propio nombre.
      const mapa = recursos
        ? `
          <a class="cat-theme__map" href="${urlVisorTema(tema.id)}" aria-label="Ver en el mapa: ${escapar(tema.nombre)}">Ver en el mapa</a>`
        : "";
      return `
        <li class="cat-theme-card">
          <a class="cat-theme" href="${destino}" data-nav${activo ? ' aria-current="true"' : ""}>
            ${icono(tema.icono)}
            <span class="cat-theme__name">${escapar(tema.nombre)}</span>
            <span class="cat-theme__desc">${escapar(tema.descripcion)}</span>
            <span class="cat-theme__count">${etiquetaConjuntos(total)} · ${etiquetaRecursos(recursos)}</span>
          </a>${mapa}
        </li>`;
    })
    .join("");
}

const COINCIDENCIAS_VISIBLES = 3;

function renderCoincidencias(dataset: Dataset, filtros: Filtros): string {
  const coincidencias = recursosCoincidentes(dataset, filtros.texto);
  if (!coincidencias) return "";
  const enlaces = coincidencias.recursos.map(
    (recurso) =>
      `<li><a href="${urlCatalogo(filtros, dataset.id, recurso.id)}" data-nav>${escapar(recurso.nombre)}</a></li>`,
  );
  const resto = enlaces.slice(COINCIDENCIAS_VISIBLES);
  const titulo =
    coincidencias.por === "nombre"
      ? "Recursos que coinciden:"
      : "Mencionado en la descripción de:";
  return `
      <div class="cat-matches">
        <p class="cat-matches__title">${titulo}</p>
        <ul>${enlaces.slice(0, COINCIDENCIAS_VISIBLES).join("")}</ul>${
          resto.length > 0
            ? `
        <details>
          <summary>${resto.length === 1 ? "Ver otro" : `Ver otros ${resto.length}`}</summary>
          <ul>${resto.join("")}</ul>
        </details>`
            : ""
        }
      </div>`;
}

function renderTarjetaDataset(
  catalogo: Catalogo,
  dataset: Dataset,
  filtros: Filtros,
): string {
  const temas = nombresTemas(catalogo, dataset)
    .map((tema) => `<li class="cat-chip">${escapar(tema.nombre)}</li>`)
    .join("");
  const n = dataset.recursos.length;
  return `
    <li class="cat-card">
      <h3><a href="${urlCatalogo(filtros, dataset.id)}" data-nav>${escapar(dataset.titulo)}</a></h3>
      <p>${escapar(textoConjunto(dataset.id)?.texto ?? dataset.descripcion)}</p>${renderCoincidencias(dataset, filtros)}
      <ul class="cat-chips" aria-label="Temáticas">${temas}</ul>
      <p class="cat-card__meta">
        ${escapar(dataset.productor)} · ${n} ${n === 1 ? "recurso" : "recursos"} ·
        ${textoFecha(dataset)}
      </p>
    </li>`;
}

function renderResultados(catalogo: Catalogo, filtros: Filtros): string {
  const datasets = filtrarDatasets(catalogo, filtros);
  if (datasets.length === 0) {
    return `<p class="cat-empty">Ningún conjunto de datos coincide con la búsqueda. Prueba a quitar algún filtro.</p>`;
  }
  return `<ul class="cat-list">${datasets
    .map((dataset) => renderTarjetaDataset(catalogo, dataset, filtros))
    .join("")}</ul>`;
}

function textoRecuento(catalogo: Catalogo, filtros: Filtros): string {
  const filtrados = filtrarDatasets(catalogo, filtros);
  const tema = catalogo.temas.find((item) => item.id === filtros.tema);
  const base = `${etiquetaConjuntos(filtrados.length)} · ${etiquetaRecursos(contarRecursos(filtrados))} en total`;
  return tema ? `${base} en «${tema.nombre}»` : base;
}

export function renderListado(
  root: HTMLElement,
  catalogo: Catalogo,
  filtros: Filtros,
): void {
  const hayAvanzados = Boolean(
    filtros.ambito ||
    filtros.productor ||
    filtros.licencia ||
    filtros.desde ||
    filtros.hasta,
  );
  root.innerHTML = `
    ${renderCabecera()}
    <main class="cat-main">
      <section class="cat-hero" aria-labelledby="cat-title">
        <p class="eyebrow">Catálogo de datos</p>
        <h1 id="cat-title">Datos abiertos de Córdoba</h1>
        <p class="hero-copy">
          Conjuntos de datos abiertos de Córdoba con su procedencia, licencia y
          atribución. Explóralos por temática, consulta su ficha, visualízalos
          en el visor o descarga el GeoJSON.
        </p>
        ${renderCifrasCatalogo(contarCatalogo(catalogo))}
        <form class="cat-search" role="search" id="cat-form">
          <div class="cat-search__row">
            <label class="visually-hidden" for="cat-q">Buscar conjuntos de datos</label>
            <input id="cat-q" name="q" type="search" value="${escapar(filtros.texto)}"
              placeholder="Buscar por nombre, descripción o temática" autocomplete="off" />
            <button class="primary-link" type="submit">Buscar</button>
          </div>
          <details class="cat-advanced"${hayAvanzados ? " open" : ""}>
            <summary>Búsqueda avanzada</summary>
            <div class="cat-advanced__grid">
              <label>Ubicación
                <select name="ambito">${opciones(valoresUnicos(catalogo, "ambito"), filtros.ambito, "Cualquiera")}</select>
              </label>
              <label>Temática
                <select name="tema">${opcionesTemas(catalogo, filtros.tema)}</select>
              </label>
              <label>Productor
                <select name="productor">${opciones(valoresUnicos(catalogo, "productor"), filtros.productor, "Cualquiera")}</select>
              </label>
              <label>Licencia
                <select name="licencia">${opciones(valoresUnicos(catalogo, "licencia"), filtros.licencia, "Cualquiera")}</select>
              </label>
              <label>Actualizado desde
                <input name="desde" type="date" value="${escapar(filtros.desde)}" />
              </label>
              <label>Actualizado hasta
                <input name="hasta" type="date" value="${escapar(filtros.hasta)}" />
              </label>
            </div>
            <a class="secondary-link" href="${urlCatalogo()}" data-nav>Limpiar filtros</a>
          </details>
        </form>
      </section>

      <section class="cat-section" aria-labelledby="cat-temas-title">
        <h2 id="cat-temas-title">Temáticas</h2>
        <ul class="cat-themes" id="cat-temas">${renderTemas(catalogo, filtros)}</ul>
      </section>

      <section class="cat-section" aria-labelledby="cat-res-title">
        <h2 id="cat-res-title">Conjuntos de datos</h2>
        <p class="cat-count" id="cat-count" role="status" aria-live="polite">${textoRecuento(catalogo, filtros)}</p>
        <div id="cat-resultados">${renderResultados(catalogo, filtros)}</div>
      </section>
    </main>
    ${renderSiteFooter("./")}
  `;
}

export function actualizarListado(
  root: HTMLElement,
  catalogo: Catalogo,
  filtros: Filtros,
): void {
  const temas = root.querySelector("#cat-temas");
  const recuento = root.querySelector("#cat-count");
  const resultados = root.querySelector("#cat-resultados");
  if (temas) temas.innerHTML = renderTemas(catalogo, filtros);
  if (recuento) recuento.textContent = textoRecuento(catalogo, filtros);
  if (resultados) resultados.innerHTML = renderResultados(catalogo, filtros);
}

function renderTransformaciones(recurso: Recurso): string {
  if (!recurso.transformaciones || recurso.transformaciones.length === 0) return "";
  return `
        <details class="cat-transform">
          <summary>Transformaciones aplicadas</summary>
          <ul>${recurso.transformaciones
            .map((texto) => `<li>${escapar(texto)}</li>`)
            .join("")}</ul>
        </details>`;
}

function renderNotaOrigen(recurso: Recurso): string {
  if (!recurso.nota_origen) return "";
  return `
        <p class="cat-note cat-origin"><strong>Origen de los datos (según el productor):</strong> ${escapar(recurso.nota_origen)}</p>`;
}

function renderDescripcion(texto: string): string {
  const corto = resumirTexto(texto);
  if (corto === texto.trim()) return `<p>${escapar(texto)}</p>`;
  return `
        <details class="cat-desc">
          <summary>
            <span class="cat-desc__short">${escapar(corto)}</span>
            <span class="cat-desc__more">Leer descripción completa</span>
            <span class="cat-desc__less">Ocultar descripción completa</span>
          </summary>
          <p class="cat-desc__full">${escapar(texto)}</p>
        </details>`;
}

/** Texto llano y, si la del índice avisa de algo, esta completa debajo. */
function renderDescripcionRecurso(dataset: Dataset, recurso: Recurso): string {
  const llano = textoRecurso(dataset.id, recurso.id);
  if (!llano) return renderDescripcion(recurso.descripcion);
  const conservada = conservaDescripcion(dataset.id, recurso.id)
    ? `
        <p class="cat-note">${escapar(recurso.descripcion)}</p>`
    : "";
  return `<p>${escapar(llano)}</p>${conservada}`;
}

function renderCabeceraConjunto(dataset: Dataset): string {
  const llano = textoConjunto(dataset.id);
  if (!llano) return `<p class="hero-copy">${escapar(dataset.descripcion)}</p>`;
  const conservada = conservaDescripcion(dataset.id)
    ? `
        <p class="cat-note">${escapar(dataset.descripcion)}</p>`
    : "";
  return `<p class="hero-copy">${escapar(llano.texto)} Puede servir para ${escapar(llano.uso)}.</p>${conservada}`;
}

function renderRecurso(dataset: Dataset, recurso: Recurso, buscado: boolean): string {
  const geometria = recurso.geometria.join(", ");
  return `
    <li class="cat-resource${buscado ? " cat-resource--buscado" : ""}">
      <div>${
        buscado
          ? `
        <p class="cat-resource__mark" id="cat-recurso-buscado">Recurso buscado</p>`
          : ""
      }
        <h3 tabindex="-1"${buscado ? ' aria-describedby="cat-recurso-buscado"' : ""}>${escapar(recurso.nombre)}</h3>
        ${renderDescripcionRecurso(dataset, recurso)}
        <p class="cat-card__meta">
          ${escapar(recurso.formato)} · ${escapar(geometria)} ·
          ${recurso.entidades.toLocaleString("es-ES")} entidades · ${formatearBytes(recurso.bytes)}
        </p>${renderNotaOrigen(recurso)}${renderTransformaciones(recurso)}
      </div>
      <div class="cat-resource__actions">
        <a class="primary-link" href="${urlVisorRecurso(dataset.id, recurso.id)}">Visualizar en el visor</a>
        <a class="secondary-link" href="./${escapar(recurso.archivo)}" download>Descargar GeoJSON</a>
        <a class="secondary-link cat-source" href="${escapar(recurso.url_origen)}" rel="noopener">Origen de ${escapar(recurso.nombre)}</a>
      </div>
    </li>`;
}

function renderTablaRecursos(dataset: Dataset): string {
  const filas = dataset.recursos
    .map(
      (recurso) => `
        <tr>
          <th scope="row">${escapar(recurso.nombre)}</th>
          <td>${escapar(recurso.geometria.join(", "))}</td>
          <td>${recurso.entidades.toLocaleString("es-ES")}</td>
          <td>${formatearBytes(recurso.bytes)}</td>
          <td><a href="${escapar(recurso.url_origen)}" rel="noopener" aria-label="Origen de ${escapar(recurso.nombre)}">Origen</a></td>
          <td><code class="cat-hash" title="SHA-256">${escapar(recurso.sha256.slice(0, 12))}…</code></td>
        </tr>`,
    )
    .join("");
  return `
    <details class="cat-compare">
      <summary>Comparar los recursos en una tabla</summary>
      <div class="cat-table-scroll" role="region" aria-label="Tabla de recursos" tabindex="0">
    <table class="cat-table">
      <caption class="visually-hidden">Recursos del conjunto de datos ${escapar(dataset.titulo)}</caption>
      <thead>
        <tr><th scope="col">Recurso</th><th scope="col">Geometría</th><th scope="col">Entidades</th><th scope="col">Tamaño</th><th scope="col">Fuente original</th><th scope="col">SHA-256</th></tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
      </div>
    </details>`;
}

export function renderFichaDataset(
  root: HTMLElement,
  catalogo: Catalogo,
  dataset: Dataset,
  volver: string,
  recursoBuscado: string | null = null,
): void {
  const temas = nombresTemas(catalogo, dataset);
  const inspire = [...new Set(temas.map((tema) => tema.inspire))].join("; ");
  const derivado = dataset.recursos.some(
    (recurso) => (recurso.transformaciones?.length ?? 0) > 0,
  );
  const fecha = dataset.actualizado ? significadoFecha(dataset.id) : null;
  const aviso = avisoAmbito(dataset.id);
  root.innerHTML = `
    ${renderCabecera()}
    <main class="cat-main">
      <article class="cat-sheet" aria-labelledby="cat-sheet-title">
        <a class="secondary-link cat-back" href="${volver}" data-nav>← Volver al catálogo</a>
        <p class="eyebrow">Ficha de conjunto de datos</p>
        <h1 id="cat-sheet-title">${escapar(dataset.titulo)}</h1>
        ${renderCabeceraConjunto(dataset)}
        <ul class="cat-chips" aria-label="Temáticas">${temas
          .map((tema) => `<li class="cat-chip">${escapar(tema.nombre)}</li>`)
          .join("")}</ul>

        <section class="cat-section" aria-labelledby="cat-datos-title">
          <h2 id="cat-datos-title">Datos esenciales</h2>
          <dl class="cat-meta">
            <div><dt>Productor</dt><dd>${escapar(dataset.productor)}</dd></div>
            <div><dt>Fecha</dt><dd>${textoFecha(dataset)}${
              fecha ? `<p class="cat-note">${escapar(fecha.explicacion)}</p>` : ""
            }</dd></div>
            <div><dt>Licencia</dt><dd><a href="${escapar(dataset.licencia.url)}" rel="noopener">${escapar(dataset.licencia.nombre)} (${escapar(dataset.licencia.id)})</a></dd></div>
            <div><dt>Ámbito territorial</dt><dd>${escapar(dataset.ambito.join(" · "))}</dd></div>
          </dl>
        </section>

        <section class="cat-section" aria-labelledby="cat-recursos-title">
          <h2 id="cat-recursos-title">Recursos disponibles</h2>${
            aviso
              ? `
          <p class="cat-note">${escapar(aviso)}</p>`
              : ""
          }
          <ul class="cat-resources">${dataset.recursos
            .map((recurso) =>
              renderRecurso(dataset, recurso, recurso.id === recursoBuscado),
            )
            .join("")}</ul>
          ${renderTablaRecursos(dataset)}
        </section>

        <section class="cat-section" aria-labelledby="cat-meta-title">
          <h2 id="cat-meta-title">Más información</h2>
          <dl class="cat-meta">
            <div><dt>Atribución</dt><dd>${escapar(dataset.atribucion)}</dd></div>
            <div><dt>Fuente original</dt><dd><a href="${escapar(dataset.fuente_url)}" rel="noopener">${escapar(dataset.fuente_url)}</a></dd></div>
            <div><dt>Formato</dt><dd>${escapar(dataset.formato)}</dd></div>
            <div><dt>Referencia INSPIRE</dt><dd>${escapar(inspire)} <span class="cat-note">(orientativa; no implica conformidad)</span></dd></div>
          </dl>
          <p class="cat-note">
            ${
              derivado
                ? "Los ficheros son derivados de los datos del productor; las transformaciones aplicadas figuran en cada recurso."
                : "Los ficheros se publican sin modificar, tal como los ofrece el productor."
            }
            Consulta las condiciones de uso en la licencia.
          </p>
        </section>
      </article>
    </main>
    ${renderSiteFooter("./")}
  `;
}

function renderMensaje(root: HTMLElement, titulo: string, texto: string): void {
  root.innerHTML = `
    ${renderCabecera()}
    <main class="cat-main">
      <section class="cat-hero">
        <h1>${escapar(titulo)}</h1>
        <p class="hero-copy">${escapar(texto)}</p>
        <a class="primary-link" href="./catalogo.html">Ir al catálogo</a>
      </section>
    </main>
    ${renderSiteFooter("./")}
  `;
}

export async function iniciarCatalogo(root: HTMLElement): Promise<void> {
  let catalogo: Catalogo;
  try {
    catalogo = await cargarCatalogo();
  } catch (error) {
    console.warn(error);
    renderMensaje(
      root,
      "No se pudo cargar el catálogo",
      "Inténtalo de nuevo más tarde.",
    );
    return;
  }

  let vistaListado = false;

  const pintar = (): void => {
    const search = window.location.search;
    const filtros = filtrosDesdeUrl(search);
    const datasetId = new URLSearchParams(search).get("dataset");
    if (datasetId) {
      const dataset = catalogo.datasets.find((item) => item.id === datasetId);
      if (!dataset) {
        vistaListado = false;
        renderMensaje(
          root,
          "Conjunto de datos no encontrado",
          "El conjunto de datos solicitado no existe.",
        );
        return;
      }
      vistaListado = false;
      // El valor de la URL solo se compara con los id del conjunto.
      const recursoId = new URLSearchParams(search).get("recurso");
      renderFichaDataset(root, catalogo, dataset, urlCatalogo(filtros), recursoId);
      const tarjeta = root.querySelector<HTMLElement>(".cat-resource--buscado");
      if (tarjeta) {
        tarjeta.querySelector("h3")?.focus({ preventScroll: true });
        tarjeta.scrollIntoView({ block: "start", behavior: "instant" });
      } else {
        window.scrollTo(0, 0);
      }
      return;
    }
    if (vistaListado) {
      actualizarListado(root, catalogo, filtros);
    } else {
      renderListado(root, catalogo, filtros);
      vistaListado = true;
    }
  };

  const navegar = (url: string): void => {
    window.history.pushState(null, "", url);
    pintar();
  };

  root.addEventListener("click", (event) => {
    const enlace = (event.target as Element).closest<HTMLAnchorElement>("a[data-nav]");
    if (!enlace || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navegar(enlace.getAttribute("href") ?? urlCatalogo());
  });

  const leerFormulario = (form: HTMLFormElement): Filtros => {
    const datos = new FormData(form);
    const campo = (nombre: string): string => String(datos.get(nombre) ?? "");
    return {
      ...FILTROS_VACIOS,
      texto: campo("q"),
      tema: campo("tema"),
      ambito: campo("ambito"),
      productor: campo("productor"),
      licencia: campo("licencia"),
      desde: campo("desde"),
      hasta: campo("hasta"),
    };
  };

  const aplicarFormulario = (form: HTMLFormElement): void => {
    window.history.replaceState(null, "", urlCatalogo(leerFormulario(form)));
    actualizarListado(root, catalogo, filtrosDesdeUrl(window.location.search));
  };

  root.addEventListener("submit", (event) => {
    if (!(event.target instanceof HTMLFormElement)) return;
    event.preventDefault();
    aplicarFormulario(event.target);
  });
  root.addEventListener("change", (event) => {
    const form = (event.target as Element).closest<HTMLFormElement>("#cat-form");
    if (form) aplicarFormulario(form);
  });

  window.addEventListener("popstate", () => {
    vistaListado = false;
    pintar();
  });

  pintar();
}
