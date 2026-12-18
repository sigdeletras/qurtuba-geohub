import {
  FILTROS_VACIOS,
  buscarRecurso,
  escaparHtml as escapar,
  filtrarDatasets,
  formatearBytes,
  formatearFecha,
  urlCatalogo,
  valoresUnicos,
  type Catalogo,
  type Dataset,
  type Filtros,
} from "./catalogo-data";
import {
  leyendaRecurso,
  type CapaCatalogo,
  type GestorCapasCatalogo,
} from "./viewer-catalog-layers";

const ICONO_CATALOGO =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5c0-1 3.6-2 8-2s8 1 8 2-3.600 2-8 2-8-1-8-2Z"/><path d="M4 5v7c0 1 3.600 2 8 2s8-1 8-2V5M4 12v7c0 1 3.600 2 8 2s8-1 8-2v-7"/></svg>';
const ICONO_CAPAS =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>';

export function renderCatalogoToggles(): string {
  return `
    <button type="button" class="tool-button" id="catalog-toggle" aria-expanded="false" aria-controls="catalog-panel" aria-label="Abrir catálogo de datos" title="Catálogo">${ICONO_CATALOGO}<span class="tool-label">Catálogo</span></button>
    <button type="button" class="tool-button" id="catalog-layers-toggle" aria-expanded="false" aria-controls="catalog-layers-panel" aria-label="Capas cargadas del catálogo" title="Capas cargadas">${ICONO_CAPAS}<span class="tool-label">Cargadas</span><span class="catalog-count" id="catalog-layers-count" hidden></span></button>
  `;
}

export function renderCatalogoPaneles(): string {
  return `
    <section class="catalog-panel" id="catalog-panel" role="group" aria-label="Catálogo de datos" hidden>
      <form class="catalog-form" id="catalog-form" role="search">
        <label class="visually-hidden" for="catalog-q">Buscar datasets</label>
        <input id="catalog-q" name="q" type="search" placeholder="Buscar datasets" autocomplete="off" />
        <details class="catalog-filters">
          <summary>Filtros</summary>
          <div class="catalog-filters-grid" id="catalog-filters-grid"></div>
          <button type="button" class="catalog-clear" id="catalog-clear">Limpiar filtros</button>
        </details>
      </form>
      <p class="catalog-count-text" id="catalog-results-count" role="status" aria-live="polite"></p>
      <div class="catalog-results" id="catalog-results"></div>
    </section>
    <section class="catalog-panel" id="catalog-layers-panel" role="group" aria-label="Capas cargadas del catálogo" hidden>
      <p class="basemap-panel-title">Capas cargadas</p>
      <div id="catalog-layers-list"></div>
    </section>
  `;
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

export function renderFiltros(catalogo: Catalogo, filtros: Filtros): string {
  const temas = [
    '<option value="">Todas</option>',
    ...catalogo.temas.map(
      (tema) =>
        `<option value="${escapar(tema.id)}"${tema.id === filtros.tema ? " selected" : ""}>${escapar(tema.nombre)}</option>`,
    ),
  ].join("");
  return `
    <label>Temática<select name="tema">${temas}</select></label>
    <label>Ubicación<select name="ambito">${opciones(valoresUnicos(catalogo, "ambito"), filtros.ambito, "Cualquiera")}</select></label>
    <label>Productor<select name="productor">${opciones(valoresUnicos(catalogo, "productor"), filtros.productor, "Cualquiera")}</select></label>
    <label>Licencia<select name="licencia">${opciones(valoresUnicos(catalogo, "licencia"), filtros.licencia, "Cualquiera")}</select></label>
    <label>Actualizado desde<input name="desde" type="date" value="${escapar(filtros.desde)}" /></label>
    <label>Actualizado hasta<input name="hasta" type="date" value="${escapar(filtros.hasta)}" /></label>
  `;
}

export function renderResultados(
  datasets: Dataset[],
  cargadas: Set<string>,
  cargando: Set<string>,
): string {
  if (datasets.length === 0) {
    return `<p class="catalog-empty">Ningún dataset coincide con la búsqueda.</p>`;
  }
  return datasets
    .map(
      (dataset) => `
      <article class="catalog-dataset" aria-label="${escapar(dataset.titulo)}">
        <h3>${escapar(dataset.titulo)}</h3>
        <ul class="catalog-resources">
          ${dataset.recursos
            .map((recurso) => {
              const ref = `${dataset.id}/${recurso.id}`;
              const estaCargada = cargadas.has(ref);
              const estaCargando = cargando.has(ref);
              const etiqueta = estaCargada
                ? "Cargada"
                : estaCargando
                  ? "Cargando…"
                  : "Cargar capa";
              return `
              <li>
                <span class="catalog-swatch" style="background:${escapar(dataset.color)}" aria-hidden="true"></span>
                <span class="catalog-resource-name">${escapar(recurso.nombre)}</span>
                <button type="button" class="catalog-load" data-catalog-load="${escapar(ref)}"
                  aria-label="${etiqueta} · ${escapar(recurso.nombre)}"${estaCargada || estaCargando ? " disabled" : ""}>${etiqueta}</button>
              </li>`;
            })
            .join("")}
        </ul>
        <a class="catalog-link" href="${urlCatalogo({}, dataset.id)}">Ver ficha</a>
      </article>`,
    )
    .join("");
}

export function renderCapas(catalogo: Catalogo, capas: CapaCatalogo[]): string {
  if (capas.length === 0) {
    return `<p class="catalog-empty">Aún no hay capas cargadas. Ábrelas desde «Catálogo».</p>`;
  }
  return `<ol class="catalog-layer-list">${capas
    .map((capa, indice) => {
      const encontrado = buscarRecurso(catalogo, capa.ref);
      if (!encontrado) return "";
      const { dataset, recurso } = encontrado;
      const nombre = escapar(recurso.nombre);
      const ref = escapar(capa.ref);
      const leyenda = leyendaRecurso(dataset, recurso)
        .map(
          (entrada) =>
            `<li><span class="catalog-swatch catalog-swatch--${entrada.tipo}" style="--swatch:${escapar(entrada.color)}" aria-hidden="true"></span>${escapar(entrada.etiqueta)}</li>`,
        )
        .join("");
      return `
      <li class="catalog-layer" data-layer-ref="${ref}">
        <div class="catalog-layer-row">
          <span class="catalog-swatch" style="background:${escapar(dataset.color)}" aria-hidden="true"></span>
          <span class="catalog-layer-name">${nombre}</span>
          <div class="catalog-layer-actions" role="group" aria-label="Acciones de ${nombre}">
            <button type="button" data-catalog-action="visibilidad" data-ref="${ref}" aria-pressed="${capa.visible}" aria-label="${capa.visible ? "Ocultar" : "Mostrar"} ${nombre}" title="${capa.visible ? "Ocultar" : "Mostrar"}">${capa.visible ? "Ocultar" : "Mostrar"}</button>
            <button type="button" data-catalog-action="arriba" data-ref="${ref}" aria-label="Subir ${nombre}" title="Subir"${indice === 0 ? " disabled" : ""}>↑</button>
            <button type="button" data-catalog-action="abajo" data-ref="${ref}" aria-label="Bajar ${nombre}" title="Bajar"${indice === capas.length - 1 ? " disabled" : ""}>↓</button>
            <button type="button" data-catalog-action="info" data-ref="${ref}" aria-expanded="false" aria-controls="catalog-info-${indice}" aria-label="Información de ${nombre}">Info</button>
            <button type="button" data-catalog-action="quitar" data-ref="${ref}" aria-label="Quitar ${nombre}" title="Quitar">Quitar</button>
          </div>
        </div>
        <div class="catalog-layer-info" id="catalog-info-${indice}" hidden>
          <dl>
            <div><dt>Dataset</dt><dd>${escapar(dataset.titulo)}</dd></div>
            <div><dt>Productor</dt><dd>${escapar(dataset.productor)}</dd></div>
            <div><dt>Licencia</dt><dd>${escapar(dataset.licencia.id)}</dd></div>
            <div><dt>Atribución</dt><dd>${escapar(dataset.atribucion)}</dd></div>
            <div><dt>Actualizado</dt><dd>${formatearFecha(dataset.actualizado)}</dd></div>
            <div><dt>Contenido</dt><dd>${recurso.entidades.toLocaleString("es-ES")} entidades · ${formatearBytes(recurso.bytes)}</dd></div>
          </dl>
          <p class="catalog-legend-title">Simbología</p>
          <ul class="catalog-legend">${leyenda}</ul>
          <div class="catalog-layer-links">
            <button type="button" data-catalog-action="centrar" data-ref="${ref}">Centrar</button>
            <a href="${urlCatalogo({}, dataset.id)}" target="_blank" rel="noopener">Ficha completa</a>
            <a href="./${escapar(recurso.archivo)}" download>Descargar GeoJSON</a>
          </div>
        </div>
      </li>`;
    })
    .join("")}</ol>`;
}

export type PanelesCatalogo = {
  close: (returnFocus?: boolean) => void;
  abrirCapas: () => void;
  refrescar: () => void;
};

type OpcionesPaneles = {
  onOpen?: () => void;
  onMensaje?: (mensaje: string) => void;
};

function leerFiltros(form: HTMLFormElement): Filtros {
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
}

export function setupPanelesCatalogo(
  root: HTMLElement,
  catalogo: Catalogo,
  gestor: GestorCapasCatalogo,
  opciones: OpcionesPaneles = {},
): PanelesCatalogo {
  const q = <T extends HTMLElement>(selector: string): T | null =>
    root.querySelector<T>(selector);
  const toggleCatalogo = q<HTMLButtonElement>("#catalog-toggle");
  const toggleCapas = q<HTMLButtonElement>("#catalog-layers-toggle");
  const panelCatalogo = q<HTMLElement>("#catalog-panel");
  const panelCapas = q<HTMLElement>("#catalog-layers-panel");
  const form = q<HTMLFormElement>("#catalog-form");
  const filtrosGrid = q<HTMLElement>("#catalog-filters-grid");
  const resultados = q<HTMLElement>("#catalog-results");
  const recuento = q<HTMLElement>("#catalog-results-count");
  const listaCapas = q<HTMLElement>("#catalog-layers-list");
  const contador = q<HTMLElement>("#catalog-layers-count");
  if (
    !toggleCatalogo ||
    !toggleCapas ||
    !panelCatalogo ||
    !panelCapas ||
    !form ||
    !filtrosGrid ||
    !resultados ||
    !recuento ||
    !listaCapas
  ) {
    return {
      close: () => undefined,
      abrirCapas: () => undefined,
      refrescar: () => undefined,
    };
  }

  const paneles = [
    { toggle: toggleCatalogo, panel: panelCatalogo },
    { toggle: toggleCapas, panel: panelCapas },
  ];

  const abiertos = new Set<string>();

  const fijar = (
    toggle: HTMLButtonElement,
    panel: HTMLElement,
    abrir: boolean,
  ): void => {
    panel.hidden = !abrir;
    toggle.setAttribute("aria-expanded", String(abrir));
  };

  const close = (returnFocus = false): void => {
    for (const { toggle, panel } of paneles) {
      if (!panel.hidden) {
        fijar(toggle, panel, false);
        if (returnFocus) toggle.focus();
      }
    }
  };

  const abrir = (indice: 0 | 1): void => {
    opciones.onOpen?.();
    close();
    const { toggle, panel } = paneles[indice] as (typeof paneles)[number];
    fijar(toggle, panel, true);
  };

  const pintarResultados = (): void => {
    const filtros = leerFiltros(form);
    const datasets = filtrarDatasets(catalogo, filtros);
    const cargadas = new Set(gestor.capas().map((capa) => capa.ref));
    const cargando = new Set(
      catalogo.datasets.flatMap((dataset) =>
        dataset.recursos
          .map((recurso) => `${dataset.id}/${recurso.id}`)
          .filter((ref) => gestor.estaCargando(ref)),
      ),
    );
    resultados.innerHTML = renderResultados(datasets, cargadas, cargando);
    recuento.textContent = `${datasets.length} ${datasets.length === 1 ? "dataset" : "datasets"}`;
  };

  const pintarCapas = (): void => {
    const capas = gestor.capas();
    const abiertasInfo = new Set(abiertos);
    listaCapas.innerHTML = renderCapas(catalogo, capas);
    for (const ref of abiertasInfo) {
      const boton = listaCapas.querySelector<HTMLButtonElement>(
        `[data-catalog-action="info"][data-ref="${CSS.escape(ref)}"]`,
      );
      if (boton) conmutarInfo(boton, true);
    }
    if (contador) {
      contador.textContent = String(capas.length);
      contador.hidden = capas.length === 0;
    }
    toggleCapas.setAttribute(
      "aria-label",
      `Capas cargadas del catálogo (${capas.length})`,
    );
  };

  const conmutarInfo = (boton: HTMLButtonElement, forzar?: boolean): void => {
    const ref = boton.dataset.ref ?? "";
    const region = boton.getAttribute("aria-controls");
    const info = region ? root.querySelector<HTMLElement>(`#${region}`) : null;
    const abrirInfo = forzar ?? boton.getAttribute("aria-expanded") !== "true";
    boton.setAttribute("aria-expanded", String(abrirInfo));
    if (info) info.hidden = !abrirInfo;
    if (abrirInfo) abiertos.add(ref);
    else abiertos.delete(ref);
  };

  const refrescar = (): void => {
    pintarResultados();
    pintarCapas();
  };

  filtrosGrid.innerHTML = renderFiltros(catalogo, FILTROS_VACIOS);
  refrescar();

  toggleCatalogo.addEventListener("click", () => {
    if (!panelCatalogo.hidden) {
      close(true);
      return;
    }
    abrir(0);
  });
  toggleCapas.addEventListener("click", () => {
    if (!panelCapas.hidden) {
      close(true);
      return;
    }
    abrir(1);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    pintarResultados();
  });
  // `change` se dispara al perder el foco el campo; repintar entonces sustituiría
  // el botón pulsado entre mousedown y mouseup y se perdería el clic.
  let ultimosFiltros = JSON.stringify(leerFiltros(form));
  const alCambiarFiltros = (): void => {
    const actuales = JSON.stringify(leerFiltros(form));
    if (actuales === ultimosFiltros) return;
    ultimosFiltros = actuales;
    pintarResultados();
  };
  form.addEventListener("input", alCambiarFiltros);
  form.addEventListener("change", alCambiarFiltros);
  root.querySelector("#catalog-clear")?.addEventListener("click", () => {
    form.reset();
    filtrosGrid.innerHTML = renderFiltros(catalogo, FILTROS_VACIOS);
    ultimosFiltros = JSON.stringify(leerFiltros(form));
    pintarResultados();
  });

  resultados.addEventListener("click", (event) => {
    const boton = (event.target as Element).closest<HTMLButtonElement>(
      "[data-catalog-load]",
    );
    const ref = boton?.dataset.catalogLoad;
    if (!boton || !ref) return;
    const eraVacia = gestor.capas().length === 0;
    void gestor.cargar(ref).then((cargada) => {
      if (cargada && eraVacia) abrir(1);
    });
    pintarResultados();
  });

  listaCapas.addEventListener("click", (event) => {
    const boton = (event.target as Element).closest<HTMLButtonElement>(
      "[data-catalog-action]",
    );
    if (!boton) return;
    const ref = boton.dataset.ref ?? "";
    switch (boton.dataset.catalogAction) {
      case "visibilidad":
        gestor.alternar(ref);
        break;
      case "arriba":
      case "abajo":
        gestor.mover(ref, boton.dataset.catalogAction);
        break;
      case "info":
        conmutarInfo(boton);
        break;
      case "centrar":
        gestor.encuadrar(ref);
        break;
      case "quitar":
        abiertos.delete(ref);
        gestor.quitar(ref);
        break;
      default:
    }
    // Conserva el foco en la misma acción tras repintar la lista.
    const accion = boton.dataset.catalogAction;
    if (accion && accion !== "quitar" && accion !== "info" && accion !== "centrar") {
      listaCapas
        .querySelector<HTMLButtonElement>(
          `[data-catalog-action="${accion}"][data-ref="${CSS.escape(ref)}"]:not([disabled])`,
        )
        ?.focus();
    }
  });

  root.addEventListener("click", (event) => {
    if (paneles.every(({ panel }) => panel.hidden)) return;
    // composedPath incluye el botón aunque la lista se haya repintado al pulsarlo.
    const ruta = event.composedPath();
    if (
      paneles.some(({ toggle, panel }) => ruta.includes(toggle) || ruta.includes(panel))
    ) {
      return;
    }
    close();
  });

  document.addEventListener("keydown", (event) => {
    if (!root.isConnected || event.key !== "Escape") return;
    if (paneles.every(({ panel }) => panel.hidden)) return;
    event.stopImmediatePropagation();
    close(true);
  });

  return { close, abrirCapas: () => abrir(1), refrescar };
}
