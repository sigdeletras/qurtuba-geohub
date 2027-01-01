import {
  FILTROS_VACIOS,
  buscarRecurso,
  contarRecursos,
  escaparHtml as escapar,
  etiquetaConjuntos,
  etiquetaRecursos,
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
  controlesEstilo,
  colorConOpacidad,
  estiloPorDefecto,
  leyendaRecurso,
  opacidadesEstilo,
  type CampoColor,
  type CapaCatalogo,
  type EstadoDescarga,
  type EstiloCapa,
  type GestorCapasCatalogo,
  esCapaPuntosMasiva,
  tieneGeometria,
} from "./viewer-catalog-layers";
import {
  FORMAS_PUNTO,
  TAMANO_ETIQUETA,
  TAMANO_PUNTO,
  TRAMAS,
  ZOOM_MINIMO_ETIQUETA,
  ZOOM_MINIMO_FORMA,
  type FormaPunto,
  type Trama,
} from "./viewer-catalog-symbols";
import type { Recurso } from "./catalogo-data";
import { renderPanelHead } from "./panel-close";
import type { ControladorTabla } from "./viewer-catalog-table";

const ICONO_CATALOGO =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5c0-1 3.6-2 8-2s8 1 8 2-3.600 2-8 2-8-1-8-2Z"/><path d="M4 5v7c0 1 3.600 2 8 2s8-1 8-2V5M4 12v7c0 1 3.600 2 8 2s8-1 8-2v-7"/></svg>';
const ICONO_CAPAS =
  '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>';

export function renderCatalogoToggles(): string {
  return `
    <button type="button" class="tool-button" id="catalog-toggle" aria-expanded="false" aria-controls="catalog-panel" aria-label="Abrir catálogo de datos" title="Catálogo">${ICONO_CATALOGO}<span class="tool-label">Catálogo</span></button>
    <button type="button" class="tool-button" id="catalog-layers-toggle" aria-expanded="false" aria-controls="catalog-layers-panel" aria-label="Recursos cargados del catálogo" title="Recursos cargados">${ICONO_CAPAS}<span class="tool-label">Cargados</span><span class="catalog-count" id="catalog-layers-count" hidden></span></button>
  `;
}

export function renderCatalogoPaneles(): string {
  return `
    <section class="catalog-panel" id="catalog-panel" role="group" aria-label="Catálogo de datos" hidden>
      ${renderPanelHead("Catálogo de datos", "catalog-panel", "el catálogo de datos")}
      <form class="catalog-form" id="catalog-form" role="search">
        <label class="visually-hidden" for="catalog-q">Buscar conjuntos de datos</label>
        <input id="catalog-q" name="q" type="search" placeholder="Buscar conjuntos de datos" autocomplete="off" />
        <details class="catalog-filters">
          <summary>Filtros</summary>
          <div class="catalog-filters-grid" id="catalog-filters-grid"></div>
          <button type="button" class="catalog-clear" id="catalog-clear">Limpiar filtros</button>
        </details>
      </form>
      <p class="catalog-count-text" id="catalog-results-count" role="status" aria-live="polite"></p>
      <div class="catalog-results" id="catalog-results"></div>
    </section>
    <section class="catalog-panel" id="catalog-layers-panel" role="group" aria-label="Recursos cargados del catálogo" hidden>
      ${renderPanelHead("Recursos cargados", "catalog-layers-panel", "el panel de recursos cargados")}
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
  /** Estilo actual de las capas de la lista; las demás muestran el predeterminado. */
  estilos: ReadonlyMap<string, EstiloCapa> = new Map(),
): string {
  if (datasets.length === 0) {
    return `<p class="catalog-empty">Ningún conjunto de datos coincide con la búsqueda.</p>`;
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
                ? "Cargado"
                : estaCargando
                  ? "Cargando…"
                  : "Cargar recurso";
              return `
              <li>
                <span class="catalog-resource-symbols" aria-hidden="true">${renderSimbolos(dataset, recurso, estilos.get(ref) ?? estiloPorDefecto(dataset, recurso))}</span>
                <span class="catalog-resource-name">${escapar(recurso.nombre)}</span>
                <button type="button" class="catalog-load" data-catalog-load="${escapar(ref)}"
                  aria-label="${etiqueta} · ${escapar(recurso.nombre)}"${estaCargada || estaCargando ? ' aria-disabled="true"' : ""}>${etiqueta === "Cargar recurso" ? "Cargar" : etiqueta}</button>
              </li>`;
            })
            .join("")}
        </ul>
        <a class="catalog-link" href="${urlCatalogo({}, dataset.id)}">Ver ficha</a>
      </article>`,
    )
    .join("");
}

const svgIcono = (trazos: string): string =>
  `<svg class="catalog-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${trazos}</svg>`;
const ICONO_ASA = svgIcono(
  '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
);
const ICONO_INFO = svgIcono(
  '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
);
const ICONO_TABLA = svgIcono(
  '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
);
const ICONO_QUITAR = svgIcono(
  '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
);

/**
 * Posición final de la capa arrastrada: nº de filas restantes cuyo centro
 * queda por encima del puntero.
 */
export function indiceDestinoArrastre(centros: number[], y: number): number {
  return centros.filter((centro) => centro < y).length;
}

/**
 * Símbolos de la capa según su geometría: círculo para puntos, línea para líneas y
 * cuadrado con relleno y contorno para polígonos, con los colores y transparencias actuales.
 */
function renderSimbolos(
  dataset: Dataset,
  recurso: Recurso,
  estilo: EstiloCapa,
): string {
  const opacidad = opacidadesEstilo(recurso, estilo);
  const relleno = colorConOpacidad(estilo.relleno, opacidad.relleno);
  const contorno = colorConOpacidad(estilo.contorno, opacidad.contorno);
  return leyendaRecurso(dataset, recurso, estilo)
    .map((entrada) => {
      const variante = entrada.forma
        ? ` catalog-swatch--forma-${entrada.forma}`
        : entrada.trama
          ? ` catalog-swatch--trama catalog-swatch--trama-${entrada.trama}`
          : "";
      const dibujo = entrada.forma ? dibujoForma(entrada.forma) : "";
      return `<span class="catalog-swatch catalog-swatch--${entrada.tipo}${variante}" style="--swatch-fill:${escapar(relleno)};--swatch-line:${escapar(contorno)}" aria-hidden="true">${dibujo}</span>`;
    })
    .join("");
}

const TRAZOS_FORMA: Record<FormaPunto, string> = {
  circulo: '<circle cx="8" cy="8" r="6"/>',
  cuadrado: '<rect x="2.5" y="2.5" width="11" height="11"/>',
  triangulo: '<path d="M8 1.5 15 13.5H1Z"/>',
  rombo: '<path d="M8 1 15 8 8 15 1 8Z"/>',
};
const dibujoForma = (forma: FormaPunto): string =>
  `<svg viewBox="0 0 16 16" focusable="false">${TRAZOS_FORMA[forma]}</svg>`;

/** Leyenda de la capa: sus símbolos seguidos del nombre de la capa. */
function renderLeyenda(dataset: Dataset, recurso: Recurso, estilo: EstiloCapa): string {
  const simbolos = renderSimbolos(dataset, recurso, estilo);
  if (!simbolos) return "";
  return `<li>${simbolos}<span>${escapar(recurso.nombre)}</span></li>`;
}

const porcentajeTransparencia = (opacidad: number): number =>
  Math.round((1 - opacidad) * 100);

function renderControlesColor(
  recurso: Recurso,
  estilo: EstiloCapa,
  ref: string,
  nombre: string,
  campos: string[],
  conDatos: boolean,
): string {
  const opacidad = opacidadesEstilo(recurso, estilo);
  const controles = controlesEstilo(recurso)
    .map(({ campo, etiqueta }) => {
      const transparencia = porcentajeTransparencia(
        campo === "relleno" ? opacidad.relleno : opacidad.contorno,
      );
      return `<div class="catalog-color-block">
            <label class="catalog-color"><span>${etiqueta}</span><input type="color" data-catalog-color="${campo}" data-ref="${ref}" value="${escapar(estilo[campo])}" /><code class="catalog-color-hex" data-color-hex="${campo}">${escapar(estilo[campo])}</code></label>
            <label class="catalog-color catalog-transparency"><span>Transparencia</span><input type="range" min="0" max="100" step="5" data-catalog-transparencia="${campo}" data-ref="${ref}" value="${transparencia}" aria-label="Transparencia de ${escapar(etiqueta.toLowerCase())} de ${nombre}" /><output data-transparencia-valor="${campo}">${transparencia} %</output></label>
          </div>`;
    })
    .join("");
  return `<div class="catalog-style" role="group" aria-label="Simbología de ${nombre}">
            <p class="catalog-legend-title">Color</p>
            ${controles}
            ${renderControlesSimbolo(recurso, estilo, ref, nombre, campos, conDatos)}
            <button type="button" data-catalog-action="restablecer" data-ref="${ref}">Restablecer simbología</button>
          </div>`;
}

type CampoSimbolo =
  "forma" | "puntoTamano" | "trama" | "etiquetaCampo" | "etiquetaTamano";

function renderControlesSimbolo(
  recurso: Recurso,
  estilo: EstiloCapa,
  ref: string,
  nombre: string,
  campos: string[],
  conDatos: boolean,
): string {
  const atributos = (campo: CampoSimbolo, etiqueta: string): string =>
    `data-catalog-simbolo="${campo}" data-ref="${ref}" aria-label="${etiqueta} de ${nombre}"`;
  const lista = (
    campo: CampoSimbolo,
    etiqueta: string,
    opciones: readonly { id: string; nombre: string }[],
    actual: string,
  ): string =>
    `<label class="catalog-color catalog-symbol"><span>${etiqueta}</span><select ${atributos(campo, etiqueta)}>${opciones
      .map(
        (opcion) =>
          `<option value="${escapar(opcion.id)}"${opcion.id === actual ? " selected" : ""}>${escapar(opcion.nombre)}</option>`,
      )
      .join("")}</select></label>`;
  const barra = (
    campo: CampoSimbolo,
    etiqueta: string,
    rango: { min: number; max: number },
    valor: number,
    deshabilitado = false,
  ): string =>
    `<label class="catalog-color catalog-transparency"><span>${etiqueta}</span><input type="range" min="${rango.min}" max="${rango.max}" step="1" value="${valor}" ${atributos(campo, etiqueta)}${deshabilitado ? " disabled" : ""} /><output data-simbolo-valor="${campo}">${valor} px</output></label>`;
  const bloques: string[] = [];
  if (tieneGeometria(recurso, "punto")) {
    bloques.push(
      lista("forma", "Forma del punto", FORMAS_PUNTO, estilo.forma ?? "circulo") +
        barra(
          "puntoTamano",
          "Tamaño del punto",
          TAMANO_PUNTO,
          estilo.puntoTamano ?? TAMANO_PUNTO.defecto,
        ),
    );
  }
  if (tieneGeometria(recurso, "poligono")) {
    bloques.push(lista("trama", "Trama", TRAMAS, estilo.trama ?? "solido"));
  }
  if (!conDatos) {
    bloques.push(
      `<p class="catalog-symbol-note">Las etiquetas estarán disponibles cuando se descarguen los datos del recurso.</p>`,
    );
  } else if (campos.length > 0) {
    bloques.push(
      lista(
        "etiquetaCampo",
        "Etiqueta",
        [
          { id: "", nombre: "Sin etiqueta" },
          ...campos.map((campo) => ({ id: campo, nombre: campo })),
        ],
        estilo.etiquetaCampo ?? "",
      ) +
        barra(
          "etiquetaTamano",
          "Tamaño de etiqueta",
          TAMANO_ETIQUETA,
          estilo.etiquetaTamano ?? TAMANO_ETIQUETA.defecto,
          !estilo.etiquetaCampo,
        ),
    );
  }
  if (esCapaPuntosMasiva(recurso)) {
    bloques.push(
      `<p class="catalog-symbol-note">Recurso muy grande: las formas se ven desde el zoom ${ZOOM_MINIMO_FORMA} y las etiquetas desde el ${ZOOM_MINIMO_ETIQUETA}.</p>`,
    );
  }
  return bloques
    .map((bloque) => `<div class="catalog-color-block">${bloque}</div>`)
    .join("");
}

export function renderCapas(
  catalogo: Catalogo,
  capas: CapaCatalogo[],
  camposDe: (ref: string) => string[] = () => [],
  estadoDe: (ref: string) => EstadoDescarga = () => "lista",
): string {
  if (capas.length === 0) {
    return `<p class="catalog-empty">Aún no hay recursos cargados. Ábrelos desde «Catálogo».</p>`;
  }
  return `<ol class="catalog-layer-list">${capas
    .map((capa, indice) => {
      const encontrado = buscarRecurso(catalogo, capa.ref);
      if (!encontrado) return "";
      const { dataset, recurso } = encontrado;
      const nombre = escapar(recurso.nombre);
      const ref = escapar(capa.ref);
      const entidades = recurso.entidades.toLocaleString("es-ES");
      const estado = estadoDe(capa.ref);
      const aviso =
        estado === "cargando"
          ? "Cargando…"
          : estado === "fallida"
            ? "No se pudo cargar. Actívalo para reintentar."
            : "";
      return `
      <li class="catalog-layer${capa.visible ? "" : " is-hidden"}" data-layer-ref="${ref}">
        <div class="catalog-layer-row">
          <button type="button" class="catalog-icon-button catalog-handle" data-catalog-handle data-ref="${ref}" title="Arrastrar para reordenar" aria-label="Reordenar ${nombre}, posición ${indice + 1} de ${capas.length}. Usa las flechas arriba y abajo.">${ICONO_ASA}</button>
          <label class="catalog-layer-target"><input type="checkbox" class="catalog-layer-check" data-catalog-action="visibilidad" data-ref="${ref}" aria-label="Mostrar ${nombre}"${aviso ? ` aria-describedby="catalog-estado-${indice}"` : ""}${capa.visible ? " checked" : ""} /></label>
          <span class="catalog-layer-symbols" data-layer-symbols aria-hidden="true">${renderSimbolos(dataset, recurso, capa.estilo)}</span>
          <span class="catalog-layer-name" title="${nombre}">${nombre}</span>
          <span class="catalog-layer-count" title="${entidades} elementos">${entidades}<span class="visually-hidden"> elementos</span></span>
          <span class="catalog-layer-buttons">
            <button type="button" class="catalog-icon-button" data-catalog-action="info" data-ref="${ref}" aria-expanded="false" aria-controls="catalog-info-${indice}" aria-label="Información de ${nombre}" title="Información">${ICONO_INFO}</button>
            <button type="button" class="catalog-icon-button" data-catalog-action="tabla" data-ref="${ref}" aria-expanded="false" aria-controls="catalog-table-panel" aria-label="Tabla de atributos de ${nombre}" title="Tabla de atributos">${ICONO_TABLA}</button>
            <button type="button" class="catalog-icon-button" data-catalog-action="quitar" data-ref="${ref}" aria-label="Quitar ${nombre}" title="Quitar">${ICONO_QUITAR}</button>
          </span>
        </div>${aviso ? `\n        <p class="catalog-layer-state" id="catalog-estado-${indice}">${aviso}</p>` : ""}
        <div class="catalog-layer-info" id="catalog-info-${indice}" hidden>
          <dl>
            <div><dt>Conjunto de datos</dt><dd>${escapar(dataset.titulo)}</dd></div>
            <div><dt>Productor</dt><dd>${escapar(dataset.productor)}</dd></div>
            <div><dt>Licencia</dt><dd>${escapar(dataset.licencia.id)}</dd></div>
            <div><dt>Atribución</dt><dd>${escapar(dataset.atribucion)}</dd></div>
            <div><dt>Actualizado</dt><dd>${formatearFecha(dataset.actualizado)}</dd></div>
            <div><dt>Contenido</dt><dd>${entidades} entidades · ${formatearBytes(recurso.bytes)}</dd></div>
          </dl>
          ${renderControlesColor(recurso, capa.estilo, ref, nombre, camposDe(capa.ref), estado === "lista")}
          <p class="catalog-legend-title">Leyenda</p>
          <ul class="catalog-legend">${renderLeyenda(dataset, recurso, capa.estilo)}</ul>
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
  /** Lleva el foco al icono de tabla de la capa (abre el panel de capas si hace falta). */
  enfocarTabla: (ref: string) => void;
};

type OpcionesPaneles = {
  /** Tabla de atributos: el panel solo la conmuta y refleja su estado en el icono. */
  tabla?: Pick<ControladorTabla, "alternar" | "abiertaRef">;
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
      enfocarTabla: () => undefined,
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
    const enfocado = resultados.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)
      : null;
    const ref = enfocado?.dataset.catalogLoad;
    const enlace = enfocado?.getAttribute("href");
    const estilos = new Map(gestor.capas().map((capa) => [capa.ref, capa.estilo]));
    resultados.innerHTML = renderResultados(datasets, cargadas, cargando, estilos);
    // El repintado sustituye el control enfocado: el foco pasa a su equivalente.
    if (ref) {
      resultados
        .querySelector<HTMLElement>(`[data-catalog-load="${CSS.escape(ref)}"]`)
        ?.focus({ preventScroll: true });
    } else if (enlace) {
      resultados
        .querySelector<HTMLElement>(`a[href="${CSS.escape(enlace)}"]`)
        ?.focus({ preventScroll: true });
    }
    recuento.textContent = `${etiquetaConjuntos(datasets.length)} · ${etiquetaRecursos(contarRecursos(datasets))}`;
  };

  /** Atributos que identifican un control de una fila para devolverle el foco. */
  const ATRIBUTOS_CONTROL = [
    "data-catalog-action",
    "data-catalog-color",
    "data-catalog-transparencia",
    "data-catalog-simbolo",
  ];

  /** Última tabla pedida mientras se descargan sus datos. */
  let tablaPedida: string | null = null;

  const alternarTabla = (ref: string): void => {
    const tabla = opciones.tabla;
    if (!tabla) return;
    tablaPedida = null;
    if (tabla.abiertaRef() === ref || gestor.datos(ref)) {
      tabla.alternar(ref);
      return;
    }
    tablaPedida = ref;
    void gestor.obtenerDatos(ref).then((datos) => {
      if (tablaPedida !== ref) return;
      tablaPedida = null;
      if (datos && tabla.abiertaRef() !== ref) tabla.alternar(ref);
    });
  };

  // Mientras se edita un color no se repinta la lista (se perdería el selector).
  let editandoColor = false;

  const pintarCapas = (): void => {
    cancelarArrastre();
    const capas = gestor.capas();
    const abiertasInfo = new Set(abiertos);
    const enfocado = listaCapas.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)
      : null;
    const refEnfocada = enfocado?.dataset.ref;
    const accionEnfocada = enfocado?.hasAttribute("data-catalog-handle")
      ? "[data-catalog-handle]"
      : (ATRIBUTOS_CONTROL.flatMap((atributo) => {
          const valor = enfocado?.getAttribute(atributo);
          return valor ? [`[${atributo}="${valor}"]`] : [];
        })[0] ?? null);
    listaCapas.innerHTML = renderCapas(
      catalogo,
      capas,
      gestor.campos,
      gestor.estadoDescarga,
    );
    for (const ref of abiertasInfo) {
      const boton = listaCapas.querySelector<HTMLButtonElement>(
        `[data-catalog-action="info"][data-ref="${CSS.escape(ref)}"]`,
      );
      if (boton) conmutarInfo(boton, true);
    }
    if (refEnfocada && accionEnfocada) {
      listaCapas
        .querySelector<HTMLElement>(
          `${accionEnfocada}[data-ref="${CSS.escape(refEnfocada)}"]`,
        )
        ?.focus({ preventScroll: true });
    }
    const conTabla = opciones.tabla?.abiertaRef();
    if (conTabla) {
      listaCapas
        .querySelector(
          `[data-catalog-action="tabla"][data-ref="${CSS.escape(conTabla)}"]`,
        )
        ?.setAttribute("aria-expanded", "true");
    }
    if (contador) {
      contador.textContent = String(capas.length);
      contador.hidden = capas.length === 0;
    }
    toggleCapas.setAttribute(
      "aria-label",
      `Recursos cargados del catálogo (${capas.length})`,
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

  const actualizarMuestras = (): void => {
    for (const capa of gestor.capas()) {
      const encontrado = buscarRecurso(catalogo, capa.ref);
      const fila = listaCapas.querySelector<HTMLElement>(
        `[data-layer-ref="${CSS.escape(capa.ref)}"]`,
      );
      if (!encontrado || !fila) continue;
      const simbolos = fila.querySelector<HTMLElement>("[data-layer-symbols]");
      if (simbolos) {
        simbolos.innerHTML = renderSimbolos(
          encontrado.dataset,
          encontrado.recurso,
          capa.estilo,
        );
      }
      const leyenda = fila.querySelector<HTMLElement>(".catalog-legend");
      if (leyenda) {
        leyenda.innerHTML = renderLeyenda(
          encontrado.dataset,
          encontrado.recurso,
          capa.estilo,
        );
      }
      for (const campo of ["relleno", "contorno"] as const) {
        const hex = fila.querySelector<HTMLElement>(`[data-color-hex="${campo}"]`);
        if (hex) hex.textContent = capa.estilo[campo];
      }
      const opacidad = opacidadesEstilo(encontrado.recurso, capa.estilo);
      for (const campo of ["puntoTamano", "etiquetaTamano"] as const) {
        const rango = campo === "puntoTamano" ? TAMANO_PUNTO : TAMANO_ETIQUETA;
        const salida = fila.querySelector<HTMLElement>(
          `[data-simbolo-valor="${campo}"]`,
        );
        if (salida) {
          salida.textContent = `${capa.estilo[campo] ?? rango.defecto} px`;
        }
      }
      const barraEtiqueta = fila.querySelector<HTMLInputElement>(
        '[data-catalog-simbolo="etiquetaTamano"]',
      );
      if (barraEtiqueta) barraEtiqueta.disabled = !capa.estilo.etiquetaCampo;
      for (const campo of ["relleno", "contorno"] as const) {
        const barra = fila.querySelector<HTMLInputElement>(
          `[data-catalog-transparencia="${campo}"]`,
        );
        if (barra) barra.value = String(porcentajeTransparencia(opacidad[campo]));
        const salida = fila.querySelector<HTMLElement>(
          `[data-transparencia-valor="${campo}"]`,
        );
        if (salida) {
          salida.textContent = `${porcentajeTransparencia(opacidad[campo])} %`;
        }
      }
    }
  };

  const refrescar = (): void => {
    pintarResultados();
    if (editandoColor) actualizarMuestras();
    else pintarCapas();
  };

  // ---- Reordenación con puntero y teclado ----------------------------------
  type Arrastre = {
    ref: string;
    boton: HTMLButtonElement;
    pointerId: number;
    filas: HTMLElement[];
    origen: number;
    destino: number;
    /** `false` mientras no se supera el umbral de movimiento (un clic no arrastra). */
    activo: boolean;
    inicioY: number;
  };
  let arrastre: Arrastre | null = null;

  const limpiarArrastre = (): void => {
    for (const fila of listaCapas.querySelectorAll(".catalog-layer")) {
      fila.classList.remove("is-dragging", "is-drop-before", "is-drop-after");
    }
  };

  function cancelarArrastre(): void {
    if (!arrastre) return;
    const { boton, pointerId } = arrastre;
    arrastre = null;
    document.removeEventListener("keydown", alEscapeArrastre, true);
    if (boton.hasPointerCapture?.(pointerId)) boton.releasePointerCapture(pointerId);
    limpiarArrastre();
  }

  function alEscapeArrastre(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !arrastre) return;
    event.stopImmediatePropagation();
    cancelarArrastre();
    opciones.onMensaje?.("Reordenación cancelada.");
  }

  const nombreCapa = (ref: string): string =>
    buscarRecurso(catalogo, ref)?.recurso.nombre ?? ref;

  const anunciarPosicion = (ref: string): void => {
    const capas = gestor.capas();
    const posicion = capas.findIndex((capa) => capa.ref === ref) + 1;
    opciones.onMensaje?.(
      `Recurso ${nombreCapa(ref)} en posición ${posicion} de ${capas.length}.`,
    );
  };

  const marcarDestino = (): void => {
    if (!arrastre) return;
    limpiarArrastre();
    arrastre.filas[arrastre.origen]?.classList.add("is-dragging");
    const otras = arrastre.filas.filter((_, i) => i !== arrastre?.origen);
    const referencia = otras[arrastre.destino];
    if (referencia) referencia.classList.add("is-drop-before");
    else otras[otras.length - 1]?.classList.add("is-drop-after");
  };

  const UMBRAL_ARRASTRE_PX = 4;

  listaCapas.addEventListener("pointerdown", (event) => {
    const objetivo = event.target as Element;
    const asa = objetivo.closest<HTMLButtonElement>("[data-catalog-handle]");
    const fila = objetivo.closest<HTMLElement>(".catalog-layer-row");
    // Con ratón o lápiz se arrastra desde toda la fila salvo sus controles; con el
    // dedo solo desde la asa, para no impedir el desplazamiento del panel.
    const desdeFila =
      !asa &&
      fila !== null &&
      event.pointerType !== "touch" &&
      !objetivo.closest("button, input, a, label");
    if (!asa && !desdeFila) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const ref =
      asa?.dataset.ref ??
      fila?.closest<HTMLElement>(".catalog-layer")?.dataset.layerRef ??
      "";
    const boton =
      asa ?? fila?.querySelector<HTMLButtonElement>("[data-catalog-handle]") ?? null;
    const filas = [...listaCapas.querySelectorAll<HTMLElement>(".catalog-layer")];
    const origen = gestor.capas().findIndex((capa) => capa.ref === ref);
    if (!boton || origen < 0 || filas.length < 2) return;
    if (asa) event.preventDefault();
    boton.setPointerCapture?.(event.pointerId);
    arrastre = {
      ref,
      boton,
      pointerId: event.pointerId,
      filas,
      origen,
      destino: origen,
      activo: Boolean(asa),
      inicioY: event.clientY,
    };
    document.addEventListener("keydown", alEscapeArrastre, true);
    if (asa) {
      boton.focus();
      marcarDestino();
    }
  });

  listaCapas.addEventListener("pointermove", (event) => {
    if (!arrastre || event.pointerId !== arrastre.pointerId) return;
    if (!arrastre.activo) {
      if (Math.abs(event.clientY - arrastre.inicioY) < UMBRAL_ARRASTRE_PX) return;
      arrastre.activo = true;
      arrastre.boton.focus();
      marcarDestino();
    }
    const centros = arrastre.filas
      .filter((_, i) => i !== arrastre?.origen)
      .map((fila) => {
        const caja = fila.getBoundingClientRect();
        return caja.top + caja.height / 2;
      });
    const destino = indiceDestinoArrastre(centros, event.clientY);
    if (destino !== arrastre.destino) {
      arrastre.destino = destino;
      marcarDestino();
    }
  });

  const terminarArrastre = (event: PointerEvent, confirmar: boolean): void => {
    if (!arrastre || event.pointerId !== arrastre.pointerId) return;
    const { ref, origen, destino, activo } = arrastre;
    cancelarArrastre();
    if (!activo || !confirmar || destino === origen) return;
    gestor.colocar(ref, destino);
    pintarCapas();
    listaCapas
      .querySelector<HTMLButtonElement>(
        `[data-catalog-handle][data-ref="${CSS.escape(ref)}"]`,
      )
      ?.focus();
    anunciarPosicion(ref);
  };
  listaCapas.addEventListener("pointerup", (event) => terminarArrastre(event, true));
  listaCapas.addEventListener("pointercancel", (event) =>
    terminarArrastre(event, false),
  );

  listaCapas.addEventListener("keydown", (event) => {
    const boton = (event.target as Element).closest<HTMLButtonElement>(
      "[data-catalog-handle]",
    );
    if (!boton || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    event.preventDefault();
    const ref = boton.dataset.ref ?? "";
    gestor.mover(ref, event.key === "ArrowUp" ? "arriba" : "abajo");
    pintarCapas();
    listaCapas
      .querySelector<HTMLButtonElement>(
        `[data-catalog-handle][data-ref="${CSS.escape(ref)}"]`,
      )
      ?.focus();
    anunciarPosicion(ref);
  });

  listaCapas.addEventListener("input", (event) => {
    const campo = event.target as HTMLInputElement;
    const ref = campo.dataset.ref;
    if (!ref) return;
    const color = campo.dataset.catalogColor as CampoColor | undefined;
    const transparencia = campo.dataset.catalogTransparencia as CampoColor | undefined;
    let cambios: Partial<EstiloCapa> | null = null;
    if (color === "relleno" || color === "contorno") {
      cambios = { [color]: campo.value };
    } else if (transparencia === "relleno" || transparencia === "contorno") {
      const opacidad = 1 - Number(campo.value) / 100;
      cambios =
        transparencia === "relleno"
          ? { opacidadRelleno: opacidad }
          : { opacidadContorno: opacidad };
    }
    const simbolo = campo.dataset.catalogSimbolo;
    if (simbolo === "forma") cambios = { forma: campo.value as FormaPunto };
    else if (simbolo === "trama") cambios = { trama: campo.value as Trama };
    else if (simbolo === "etiquetaCampo") cambios = { etiquetaCampo: campo.value };
    else if (simbolo === "puntoTamano" || simbolo === "etiquetaTamano") {
      cambios = { [simbolo]: Number(campo.value) };
    }
    if (!cambios) return;
    editandoColor = true;
    try {
      gestor.cambiarEstilo(ref, cambios);
    } finally {
      editandoColor = false;
    }
    actualizarMuestras();
  });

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
    if (!boton || !ref || boton.getAttribute("aria-disabled") === "true") return;
    const eraVacia = gestor.capas().length === 0;
    // Cargar una capa no mueve la cámara: se conserva el encuadre y la vista (2D/3D).
    void gestor.cargar(ref, { encuadrar: false }).then((cargada) => {
      if (!cargada || !eraVacia) return;
      // El panel del catálogo se oculta: si el foco estaba en él, pasa al de capas cargadas.
      const mueveFoco = panelCatalogo.contains(document.activeElement);
      abrir(1);
      if (mueveFoco) toggleCapas.focus();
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
      case "restablecer":
        gestor.restablecerEstilo(ref);
        break;
      case "info":
        conmutarInfo(boton);
        break;
      case "centrar":
        gestor.encuadrar(ref);
        break;
      case "tabla":
        alternarTabla(ref);
        break;
      case "quitar": {
        const indice = gestor.capas().findIndex((capa) => capa.ref === ref);
        abiertos.delete(ref);
        if (tablaPedida === ref) tablaPedida = null;
        gestor.quitar(ref);
        // El foco pasa a la capa siguiente, a la anterior o, sin capas, al botón del panel.
        const restantes = gestor.capas();
        const vecina = restantes[Math.min(indice, restantes.length - 1)]?.ref;
        const destino = vecina
          ? listaCapas.querySelector<HTMLButtonElement>(
              `[data-catalog-action="quitar"][data-ref="${CSS.escape(vecina)}"]`,
            )
          : null;
        (destino ?? toggleCapas).focus();
        break;
      }
      default:
    }
    // Conserva el foco en la misma acción tras repintar la lista.
    const accion = boton.dataset.catalogAction;
    if (
      accion === "visibilidad" ||
      accion === "restablecer" ||
      (accion === "tabla" && opciones.tabla?.abiertaRef() !== ref)
    ) {
      listaCapas
        .querySelector<HTMLButtonElement>(
          `[data-catalog-action="${accion}"][data-ref="${CSS.escape(ref)}"]`,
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
    // Cerrar la tabla de atributos devuelve el foco a este panel: no es un clic exterior.
    if (ruta.some((n) => n instanceof Element && n.hasAttribute("data-tabla-cerrar"))) {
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

  const enfocarTabla = (ref: string): void => {
    if (panelCapas.hidden) abrir(1);
    listaCapas
      .querySelector<HTMLButtonElement>(
        `[data-catalog-action="tabla"][data-ref="${CSS.escape(ref)}"]`,
      )
      ?.focus();
  };

  return { close, abrirCapas: () => abrir(1), refrescar, enfocarTabla };
}
