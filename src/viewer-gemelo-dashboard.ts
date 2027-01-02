/**
 * Composición del Gemelo urbano como dashboard (spec `gemelo-dashboard`): shell propio,
 * selector de ámbito, ficha sobre el mapa, panel inferior en pantallas estrechas y
 * coordinación con las herramientas. El Explorador y la Vista aérea 3D
 * siguen usando `renderViewerLayout`.
 */
import type { Map as MapLibreMap, PaddingOptions } from "maplibre-gl";
import { formatAmbito, type Lod1Ambito } from "./lod1-ambitos";
import type { ComposicionVisor } from "./viewer-apps";
import { tieneModulo } from "./viewer-apps";
import { renderBasemapPanel, renderBasemapToggle } from "./viewer-basemaps";
import type { EstadoVisor } from "./viewer-capabilities";
import { renderCatalogoPaneles, renderCatalogoToggles } from "./viewer-catalog-panels";
import {
  renderMenuButtons,
  renderSearchPanel,
  renderSearchToggle,
  renderSelectedResult,
  renderViewControl,
  SVG_ATTRS,
} from "./viewer-chrome";
import {
  renderLod1AvisoFiltros,
  renderLod1Calidad,
  renderLod1ControlesMapa,
  renderLod1Ficha,
  renderLod1Filtros,
  renderLod1Graficos,
  renderLod1Indicadores,
} from "./viewer-lod1-chrome";
import { renderSharePanel, renderShareToggle } from "./viewer-share-panel";
import { renderZoneCross, renderZonePanel, renderZoneToggle } from "./viewer-zone-draw";

/** Fragmentos comunes que compone `viewer.ts` para las tres aplicaciones. */
export type PiezasGemelo = {
  menuPanels: string;
  contextPanels: string;
  fichaLink: string;
};

/**
 * Composición estrecha; coincide con la regla de `style.css`. Incluye el móvil apaisado:
 * el mapa de la composición media llenaría la pantalla y no dejaría desplazar la página.
 */
export const PANTALLA_ESTRECHA =
  "(max-width: 740px), (max-height: 500px) and (pointer: coarse)";

const TOOLS_ICON = `<svg ${SVG_ATTRS}><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>`;

export function renderGemeloLayout(
  estado: EstadoVisor,
  app: ComposicionVisor,
  piezas: PiezasGemelo,
): string {
  const aviso = estado.mensaje
    ? `<p class="viewer-notice" id="viewer-notice" role="status" aria-live="polite">${estado.mensaje}</p>`
    : "";
  // El orden del DOM es el de tabulación y el de lectura en una sola columna.
  return `
    <main class="gemelo-shell" data-vista="resumen" data-panel="plegado">
      <header class="gemelo-header">
        <a class="viewer-brand" href="./" aria-label="Volver a la portada">Qurtuba GeoHub</a>
        <h1 class="gemelo-title">Gemelo urbano</h1>
        <button type="button" class="gemelo-boton gemelo-menu" aria-expanded="false" aria-controls="gemelo-enlaces">Menú</button>
        <div class="gemelo-ambito">
          <label for="lod1-ambito-select">Ámbito</label>
          <select id="lod1-ambito-select" disabled></select>
        </div>
        <nav class="gemelo-enlaces" id="gemelo-enlaces" aria-label="Otras aplicaciones y ficha">
          <a class="gemelo-enlace" href="./visor.html">Explorador</a>
          <a class="gemelo-enlace" href="./vista-aerea-3d.html">Vista aérea 3D</a>
          ${piezas.fichaLink}
        </nav>
      </header>
      ${renderLod1Indicadores()}
      ${renderLod1Filtros()}
      <div class="gemelo-principal">
        <section class="gemelo-mapa" aria-labelledby="gemelo-mapa-heading">
          <h2 class="visually-hidden" id="gemelo-mapa-heading">Mapa</h2>
          <div class="viewer-toolbar gemelo-toolbar" role="group" aria-label="Herramientas del visor">
            ${tieneModulo(app, "buscador") ? renderSearchToggle() : ""}
            <button type="button" class="tool-button gemelo-herramientas-toggle" aria-expanded="false" aria-controls="gemelo-herramientas">${TOOLS_ICON}<span class="tool-label">Herramientas</span></button>
            <div class="gemelo-herramientas" id="gemelo-herramientas">
              ${tieneModulo(app, "mapas-base") ? renderBasemapToggle() : ""}
              ${tieneModulo(app, "catalogo") ? renderCatalogoToggles() : ""}
              ${renderMenuButtons({
                mediciones: tieneModulo(app, "mediciones-2d"),
                consulta: false,
              })}
              ${renderZoneToggle()}
              ${renderShareToggle()}
              ${tieneModulo(app, "selector-vista") ? renderViewControl(estado.vista) : ""}
            </div>
          </div>
          <div class="gemelo-escenario">
            <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
              <div class="viewer-tools">
                <div class="viewer-tool-dock">
                  <div class="viewer-tool-stack">
                    ${tieneModulo(app, "buscador") ? renderSearchPanel() : ""}
                    ${tieneModulo(app, "mapas-base") ? renderBasemapPanel() : ""}
                    ${tieneModulo(app, "catalogo") ? renderCatalogoPaneles() : ""}
                    ${renderSharePanel({ conZona: true })}
                    <div class="viewer-menu-panels">${piezas.menuPanels}</div>
                    ${tieneModulo(app, "buscador") ? renderSelectedResult() : ""}
                    ${piezas.contextPanels}
                    ${renderZonePanel()}
                  </div>
                </div>
                <p class="viewer-status visually-hidden" id="viewer-status" role="status" aria-live="polite">
                  Cargando mapa base…
                </p>
              </div>
              <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
              ${renderZoneCross()}
              ${renderLod1ControlesMapa()}
              ${renderLod1AvisoFiltros()}
              ${aviso}
            </section>
            <div class="gemelo-panel-barra">
              <div class="gemelo-panel-vistas" role="group" aria-label="Contenido del panel">
                <button type="button" class="gemelo-boton" data-panel-vista="resumen" aria-pressed="true">Resumen</button>
                <button type="button" class="gemelo-boton" data-panel-vista="edificio" aria-pressed="false">Edificio</button>
              </div>
              <button type="button" class="gemelo-boton" data-panel-ampliar aria-expanded="false" aria-controls="lod1-selection gemelo-resumen">Ampliar</button>
            </div>
            ${renderLod1Ficha()}
            <p class="gemelo-sin-seleccion">Para ver sus datos, selecciona un edificio en el mapa o búscalo con «Buscar» por dirección o referencia catastral.</p>
          </div>
        </section>
        ${renderLod1Calidad(`./ficha.html?app=${app.id}`)}
      </div>
      <div class="gemelo-resumen" id="gemelo-resumen">
        ${renderLod1Graficos()}
      </div>
    </main>
  `;
}

export type Caja = { left: number; top: number; right: number; bottom: number };

/** Margen del encuadre sin nada superpuesto, y holgura junto a lo que tapa el mapa. */
const MARGEN_ENCUADRE = 40;
const HOLGURA = 12;
/** Hueco mínimo que debe quedar libre: MapLibre no encuadra sin sitio. */
const HUECO_MINIMO = 120;

/** Márgenes de cámara que descuentan lo superpuesto al mapa. */
export function paddingDeEncuadre(
  mapa: Caja,
  superpuestos: readonly Caja[],
): Required<PaddingOptions> {
  const ancho = mapa.right - mapa.left;
  const alto = mapa.bottom - mapa.top;
  const padding = {
    top: MARGEN_ENCUADRE,
    bottom: MARGEN_ENCUADRE,
    left: MARGEN_ENCUADRE,
    right: MARGEN_ENCUADRE,
  };
  if (ancho <= 0 || alto <= 0) {
    return padding;
  }
  for (const caja of superpuestos) {
    const left = Math.max(caja.left, mapa.left);
    const right = Math.min(caja.right, mapa.right);
    const top = Math.max(caja.top, mapa.top);
    const bottom = Math.min(caja.bottom, mapa.bottom);
    if (right <= left || bottom <= top) {
      continue;
    }
    // Se descuenta por el lado que menos mapa quita.
    const lados = [
      ["left", right - mapa.left, ancho],
      ["right", mapa.right - left, ancho],
      ["top", bottom - mapa.top, alto],
      ["bottom", mapa.bottom - top, alto],
    ] as const;
    const [lado, medida] = lados.reduce((mejor, actual) =>
      actual[1] / actual[2] < mejor[1] / mejor[2] ? actual : mejor,
    );
    padding[lado] = Math.max(padding[lado], Math.ceil(medida) + HOLGURA);
  }
  const limitar = (a: "left" | "top", b: "right" | "bottom", total: number): void => {
    const maximo = total - Math.min(HUECO_MINIMO, total / 2);
    const suma = padding[a] + padding[b];
    if (suma > maximo) {
      padding[a] = Math.floor((padding[a] * maximo) / suma);
      padding[b] = Math.floor((padding[b] * maximo) / suma);
    }
  };
  limitar("left", "right", ancho);
  limitar("top", "bottom", alto);
  return padding;
}

/** Separación mínima entre el edificio y el borde del mapa. */
const MARGEN_EDIFICIO = 24;
/** Junto a un panel hace falta más: lo que se mide es el centro del edificio. */
const MARGEN_PANEL = 60;
/** En estrecha, la escala y la atribución ocupan la franja inferior del mapa. */
const MARGEN_CONTROLES = 48;

/**
 * Desplazamiento respecto al centro del mapa donde hay que llevar un punto para que se
 * vea; `null` si ya se ve. `tapados` son la ficha y los paneles, en píxeles del mapa.
 */
export function desplazamientoParaVer(
  [x, y]: readonly [number, number],
  ancho: number,
  alto: number,
  tapados: readonly Caja[],
  margenInferior: number = MARGEN_EDIFICIO,
): [number, number] | null {
  if (ancho <= 0 || alto <= 0) {
    return null;
  }
  const maxX = ancho - MARGEN_EDIFICIO;
  const maxY = alto - margenInferior;
  const dentro = x >= MARGEN_EDIFICIO && x <= maxX && y >= MARGEN_EDIFICIO && y <= maxY;
  const oculto = tapados.some(
    (caja) =>
      x >= caja.left &&
      x <= caja.right + MARGEN_PANEL &&
      y >= caja.top &&
      y <= caja.bottom + MARGEN_PANEL,
  );
  if (dentro && !oculto) {
    return null;
  }
  const libre = paddingDeEncuadre(
    { left: 0, top: 0, right: ancho, bottom: alto },
    tapados,
  );
  // Los paneles se abren arriba a la izquierda: solo se descuentan esos dos lados.
  const minimo = (margen: number, maximo: number): number =>
    margen > MARGEN_ENCUADRE
      ? Math.min(maximo, margen - HOLGURA + MARGEN_PANEL)
      : MARGEN_EDIFICIO;
  const limitar = (valor: number, desde: number, hasta: number): number =>
    Math.min(Math.max(valor, desde), hasta);
  return [
    limitar(x, minimo(libre.left, maxX), maxX) - ancho / 2,
    limitar(y, minimo(libre.top, maxY), maxY) - alto / 2,
  ];
}

export type ControladorGemelo = {
  setAmbitos: (
    cargados: readonly Lod1Ambito[],
    noDisponibles: readonly Lod1Ambito[],
  ) => void;
  /** Muestra el ámbito activo en el selector; no emite el cambio. */
  setAmbito: (id: string) => void;
  /** Sin datos cargados no se puede elegir ámbito ni centrar en él. */
  habilitar: (habilitado: boolean) => void;
  paddingDeEncuadre: () => Required<PaddingOptions>;
  /** Desplaza la cámara lo necesario para que el punto no quede oculto. */
  mostrarEnMapa: (punto: [number, number]) => void;
  /**
   * Ejecuta la selección hecha en el mapa cuando ha pasado el `click` de la pulsación.
   * Ampliar el panel o mover la cámara antes lo llevaría a otro control o a un hueco.
   */
  trasPulsacion: (accion: () => void) => void;
  /** En estrecha muestra «Edificio», amplía el panel y cierra las herramientas. */
  alSeleccionarEdificio: () => void;
  /** Al quedar sin selección, el panel vuelve a «Resumen». */
  alDeseleccionar: () => void;
  /** Al abrir una herramienta, que en estrecha necesita el mapa. */
  plegarPanel: () => void;
  enfocarFicha: () => void;
  /**
   * Se llama antes de cerrar la ficha; la función que devuelve lleva el foco al control
   * que la abrió o, si no sigue visible, al lienzo del mapa.
   */
  prepararCierreDeFicha: (abridor: HTMLElement | null) => () => void;
};

/** Margen para el `click` de una pulsación; no siempre llega. */
const ESPERA_CLICK_MS = 500;

/** Margen de tiempo y distancia de un doble toque, los mismos que usa MapLibre. */
const DOBLE_TOQUE_MS = 500;
const EVENTOS_DE_PULSACION = [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  "touchstart",
  "touchmove",
  "touchend",
  "touchcancel",
  "mousedown",
  "mouseup",
  "click",
  "dblclick",
] as const;
const DOBLE_TOQUE_PX = 30;

type VistaPanel = "resumen" | "edificio";

type PanelEstrecho = {
  esEstrecha: () => boolean;
  alSeleccionar: () => void;
  alDeseleccionar: () => void;
  plegar: () => void;
  /** Cierra el menú desplegado y le devuelve el foco; `false` si no había ninguno. */
  cerrarMenu: () => boolean;
};

function buscador(root: HTMLElement) {
  return <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const node = root.querySelector<T>(selector);
    if (!node) {
      throw new Error("No se encontró la composición del Gemelo urbano.");
    }
    return node;
  };
}

/**
 * El edificio se selecciona al soltar, antes del `click` de la misma pulsación. Devuelve
 * una función que aplaza la acción hasta que el mapa lo atiende, o hasta que vence el plazo.
 * En estrecha, la selección mueve el mapa: el segundo toque de un doble toque caería en
 * otro edificio o control, así que se descarta.
 */
function esperarClick(
  root: HTMLElement,
  esEstrecha: () => boolean,
): (accion: () => void) => void {
  let toque: { x: number; y: number } | null = null;
  let ultimoToque = -Infinity;
  let descartando = false;
  root.addEventListener(
    "pointerdown",
    (event) => {
      descartando =
        event.pointerType === "touch" &&
        toque !== null &&
        esEstrecha() &&
        performance.now() - ultimoToque < DOBLE_TOQUE_MS &&
        Math.hypot(event.clientX - toque.x, event.clientY - toque.y) < DOBLE_TOQUE_PX;
      if (descartando) ultimoToque = performance.now();
      else {
        toque =
          event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
        ultimoToque = -Infinity;
      }
    },
    true,
  );
  for (const tipo of EVENTOS_DE_PULSACION) {
    root.addEventListener(
      tipo,
      (event) => {
        if (!descartando) return;
        if (event.cancelable) event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true, passive: false },
    );
  }
  const ejecutar = (accion: () => void): void => {
    ultimoToque = performance.now();
    accion();
  };

  let esperando = false;
  let pendiente: (() => void) | null = null;
  let temporizador: number | undefined;
  const terminar = (): void => {
    window.clearTimeout(temporizador);
    esperando = false;
    const accion = pendiente;
    pendiente = null;
    if (accion) ejecutar(accion);
  };
  // Otra pulsación antes del plazo aplaza lo pendiente: nada se mueve bajo el dedo.
  root.addEventListener(
    "pointerdown",
    () => {
      window.clearTimeout(temporizador);
      esperando = false;
    },
    true,
  );
  for (const tipo of ["pointerup", "pointercancel"] as const) {
    root.addEventListener(
      tipo,
      (event) => {
        const enMapa =
          event.target instanceof Element &&
          event.target.closest("#cordoba-map") !== null;
        if (!enMapa && !pendiente) return;
        esperando = true;
        window.clearTimeout(temporizador);
        temporizador = window.setTimeout(terminar, ESPERA_CLICK_MS);
      },
      true,
    );
  }
  // En burbuja: el mapa ya ha atendido el `click` en la posición pulsada.
  root.addEventListener("click", terminar);

  return (accion) => {
    if (esperando) pendiente = accion;
    else ejecutar(accion);
  };
}

/**
 * Composición estrecha: panel con dos vistas, menús «Herramientas» y «Menú» y traslado
 * de los bloques que cambian de sitio. La presentación la resuelve CSS a partir de
 * `data-vista`, `data-panel` y `aria-expanded`.
 */
function setupPanelEstrecho(
  root: HTMLElement,
  map: MapLibreMap,
  /** Cierra las herramientas abiertas y, si se pide, la tabla de atributos. */
  cerrarHerramientas: (incluirTabla: boolean) => void,
): PanelEstrecho {
  const consulta = buscador(root);
  const shell = consulta(".gemelo-shell");
  const indicadores = consulta("#gemelo-indicadores");
  const filtros = consulta("#gemelo-filtros");
  const avisoFiltros = consulta("#gemelo-filtros-aviso");
  const principal = consulta(".gemelo-principal");
  const calidad = consulta(".gemelo-calidad");
  const resumen = consulta("#gemelo-resumen");
  const graficos = consulta(".gemelo-graficos");
  const ficha = consulta("#lod1-selection");
  const ambito = consulta(".gemelo-ambito");
  const barra = consulta(".gemelo-panel-barra");
  const ampliar = consulta<HTMLButtonElement>("[data-panel-ampliar]");
  const vistas = Array.from(
    barra.querySelectorAll<HTMLButtonElement>("[data-panel-vista]"),
  );
  const botonMenu = consulta<HTMLButtonElement>(".gemelo-menu");
  const enlaces = consulta("#gemelo-enlaces");
  const botonHerramientas = consulta<HTMLButtonElement>(".gemelo-herramientas-toggle");
  const herramientas = consulta("#gemelo-herramientas");

  let estrecha = false;
  let vista: VistaPanel = "resumen";
  let ampliado = false;

  const pintar = (): void => {
    shell.dataset.vista = vista;
    shell.dataset.panel = ampliado ? "ampliado" : "plegado";
    for (const boton of vistas) {
      boton.setAttribute("aria-pressed", String(boton.dataset.panelVista === vista));
    }
    ampliar.setAttribute("aria-expanded", String(ampliado));
    ampliar.textContent = ampliado ? "Plegar" : "Ampliar";
  };

  const abierto = (boton: HTMLElement): boolean =>
    boton.getAttribute("aria-expanded") === "true";
  const desplegar = (boton: HTMLElement, valor: boolean): void =>
    boton.setAttribute("aria-expanded", String(valor));

  const plegar = (): void => {
    if (!estrecha) return;
    ampliado = false;
    pintar();
  };

  /** Lleva el foco al panel que abre ese control, si está abierto. */
  const enfocarPanel = (control: HTMLElement): boolean => {
    const id = abierto(control) ? control.getAttribute("aria-controls") : null;
    const panel = id ? root.querySelector<HTMLElement>(`#${id}`) : null;
    if (!panel) return false;
    // Al empezar a dibujar la zona, el foco ya está en el mapa.
    if (
      !panel.contains(document.activeElement) &&
      document.activeElement !== map.getCanvas()
    ) {
      panel.tabIndex = -1;
      panel.focus();
    }
    return true;
  };

  // En estrecha, las herramientas agrupadas no se ven con el menú cerrado: cuando un
  // panel les devuelve el foco, este va al panel abierto o a «Herramientas».
  for (const control of herramientas.querySelectorAll<HTMLButtonElement>("button")) {
    const enfocar = control.focus.bind(control);
    control.focus = (opciones) => {
      if (!estrecha || abierto(botonHerramientas)) enfocar(opciones);
      else if (!enfocarPanel(control)) botonHerramientas.focus(opciones);
    };
  }

  // Se ejecuta después del manejador de la herramienta elegida, que ya abrió su panel.
  herramientas.addEventListener("click", (event) => {
    const control =
      event.target instanceof Element ? event.target.closest("button") : null;
    if (!control || !abierto(botonHerramientas)) return;
    desplegar(botonHerramientas, false);
    if (!enfocarPanel(control)) botonHerramientas.focus();
  });

  botonHerramientas.addEventListener("click", () => {
    const abrir = !abierto(botonHerramientas);
    if (abrir) {
      cerrarHerramientas(false);
      plegar();
    }
    desplegar(botonHerramientas, abrir);
  });

  botonMenu.addEventListener("click", () => {
    desplegar(botonMenu, !abierto(botonMenu));
  });

  const menus = [
    [botonHerramientas, herramientas],
    [botonMenu, enlaces],
  ] as const;

  root.addEventListener("click", (event) => {
    const ruta = event.composedPath();
    for (const [boton, menu] of menus) {
      if (!ruta.includes(boton) && !ruta.includes(menu)) desplegar(boton, false);
    }
  });

  for (const boton of vistas) {
    boton.addEventListener("click", () => {
      vista = boton.dataset.panelVista === "edificio" ? "edificio" : "resumen";
      pintar();
    });
  }

  ampliar.addEventListener("click", () => {
    ampliado = !ampliado;
    if (ampliado) cerrarHerramientas(true);
    pintar();
  });

  const herramientaAbierta = (): boolean =>
    root.querySelector(
      '.gemelo-toolbar [aria-expanded="true"]:not(.gemelo-herramientas-toggle), .catalog-table-panel',
    ) !== null;

  /** Control visible que sustituye, en la composición actual, al que tenía el foco. */
  const equivalente = (foco: HTMLElement): HTMLElement | null => {
    if (!estrecha) {
      const tema = foco.dataset.tematica;
      if (tema) return consulta(`[data-lod1-theme="${tema}"]`);
      if (foco === botonHerramientas) return herramientas.querySelector("button");
      if (foco === botonMenu) return enlaces.querySelector("a");
      // El aviso sobre el mapa solo se ve en la estrecha.
      if (avisoFiltros.contains(foco)) {
        return filtros.querySelector<HTMLElement>("[data-filtros-quitar]");
      }
      if (!barra.contains(foco)) return foco;
      if (foco.dataset.panelVista !== "edificio") return indicadores;
      return ficha.hidden ? map.getCanvas() : consulta("#lod1-selection-heading");
    }
    const grafico = foco.closest<HTMLElement>(".gemelo-chart");
    if (
      grafico &&
      (foco.matches("[data-lod1-theme]") || !grafico.classList.contains("is-active"))
    ) {
      foco = consulta(`[data-tematica="${grafico.dataset.tema}"]`);
    }
    // Con la ficha a la vista y el panel ampliado, la tarjeta del buscador se oculta.
    if (ampliado && !ficha.hidden && foco.closest("#viewer-search-selected")) {
      return consulta("#lod1-selection-heading");
    }
    if (herramientas.contains(foco)) return botonHerramientas;
    if (enlaces.contains(foco)) return botonMenu;
    const oculto =
      !ampliado &&
      (graficos.contains(foco) ||
        filtros.contains(foco) ||
        calidad.contains(foco) ||
        (ficha.contains(foco) && foco.closest(".lod1-ficha") !== null));
    return oculto
      ? (vistas.find((boton) => boton.dataset.panelVista === vista) ?? null)
      : foco;
  };

  const media = window.matchMedia?.(PANTALLA_ESTRECHA);
  /** Control que perdió el foco porque CSS ya aplicaba la otra composición. */
  let perdido: HTMLElement | null = null;
  root.addEventListener("focusout", (event) => {
    if (media && media.matches !== estrecha && event.target instanceof HTMLElement) {
      perdido = event.target;
    }
  });
  root.addEventListener("focusin", () => {
    perdido = null;
  });

  const midiendo = (): boolean =>
    root.querySelector('[data-measure-mode][aria-pressed="true"]') !== null;
  /** El último toque fue un punto de medición, aunque haya terminado la medida. */
  let toqueDeMedicion = false;
  root.addEventListener(
    "pointerdown",
    (event) => {
      toqueDeMedicion =
        event.target instanceof Element &&
        event.target.closest("#cordoba-map") !== null &&
        midiendo();
    },
    true,
  );

  const componer = (valor: boolean): void => {
    if (valor === estrecha) return;
    const activo = document.activeElement;
    const foco =
      activo instanceof HTMLElement && activo !== document.body ? activo : perdido;
    estrecha = valor;
    if (estrecha) {
      if (!ficha.hidden) {
        vista = "edificio";
        ampliado = true;
      }
      // El foco manda: si estaba en un bloque del resumen, se sigue viendo.
      const delResumen = [filtros, indicadores, graficos, calidad];
      if (foco && delResumen.some((n) => n.contains(foco))) {
        vista = "resumen";
        ampliado ||= !indicadores.contains(foco);
      }
      if (herramientaAbierta()) ampliado = false;
      resumen.prepend(filtros, indicadores);
      resumen.append(calidad);
      botonMenu.after(enlaces);
    } else {
      principal.before(indicadores, filtros);
      principal.append(calidad);
      ambito.after(enlaces);
    }
    for (const [boton] of menus) desplegar(boton, false);
    pintar();
    // Mover un nodo le quita el foco.
    const destino = foco && equivalente(foco);
    if (destino && destino !== document.activeElement) destino.focus();
  };

  componer(Boolean(media?.matches));
  // El mapa se creó con los bloques aún sin recolocar, cuando su contenedor no tenía ancho.
  if (estrecha) map.resize?.();
  media?.addEventListener?.("change", () => componer(media.matches));

  return {
    esEstrecha: () => estrecha,
    alSeleccionar: () => {
      if (!estrecha) return;
      vista = "edificio";
      desplegar(botonHerramientas, false);
      // Midiendo, cada toque añade un punto: el mapa no cambia de tamaño.
      if (!midiendo() && !toqueDeMedicion) {
        ampliado = true;
        cerrarHerramientas(true);
      }
      toqueDeMedicion = false;
      pintar();
    },
    alDeseleccionar: () => {
      vista = "resumen";
      pintar();
    },
    plegar,
    cerrarMenu: () => {
      const menu = menus.find(([boton]) => abierto(boton));
      if (!menu) return false;
      desplegar(menu[0], false);
      menu[0].focus();
      return true;
    },
  };
}

export function setupGemeloDashboard(
  root: HTMLElement,
  map: MapLibreMap,
  options: {
    onAmbitoChange: (ambitoId: string) => void;
    onCenter: () => void;
    /** Cierra la ficha si hay un edificio seleccionado. */
    onCerrarFicha: () => void;
    /** Cierra las herramientas abiertas y, si se pide, la tabla de atributos. */
    onCerrarHerramientas: (incluirTabla: boolean) => void;
  },
): ControladorGemelo {
  const consulta = buscador(root);
  const select = consulta<HTMLSelectElement>("#lod1-ambito-select");
  const centrar = consulta<HTMLButtonElement>('[data-lod1-action="center"]');
  const aviso = consulta("#lod1-ambitos-notice");
  const ficha = consulta("#lod1-selection");
  const mapa = consulta("#cordoba-map");

  select.addEventListener("change", () => options.onAmbitoChange(select.value));
  centrar.addEventListener("click", () => options.onCenter());
  const trasPulsacion = esperarClick(root, () => panel.esEstrecha());
  const panel = setupPanelEstrecho(root, map, options.onCerrarHerramientas);

  /**
   * Escape cierra primero la herramienta o el menú abiertos (cada uno con su manejador)
   * y después la ficha. Se mira en captura, antes de que ningún manejador cambie el estado.
   */
  let ocupado = false;
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      const objetivo = event.target;
      ocupado =
        Boolean(
          root.querySelector(
            '.viewer-toolbar [aria-expanded="true"], [data-measure-mode][aria-pressed="true"], .lod1-help-tooltip:not([hidden])',
          ),
        ) ||
        (objetivo instanceof Element &&
          objetivo.closest(".catalog-table-panel") !== null);
    },
    true,
  );
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !root.isConnected || event.defaultPrevented) {
      return;
    }
    if (!panel.cerrarMenu() && !ocupado) {
      options.onCerrarFicha();
    }
  });

  /** Lo que está sobre el mapa: la ficha, el panel abierto y la tabla de atributos. */
  const superpuestos = (): Caja[] =>
    Array.from(
      root.querySelectorAll<HTMLElement>(
        ".gemelo-toolbar, #gemelo-filtros-aviso, #lod1-selection, .viewer-tool-stack > *, .viewer-menu-panels > *, .viewer-tool-context > *, .catalog-table-panel",
      ),
    )
      .filter(
        (node) =>
          node.closest("[hidden]") === null &&
          !node.matches(".viewer-menu-panels, .viewer-tool-context"),
      )
      .map((node) => node.getBoundingClientRect())
      .filter((caja) => caja.right > caja.left && caja.bottom > caja.top);

  const desplazar = (punto: [number, number]): void => {
    if (typeof map.project !== "function") return;
    const limites = mapa.getBoundingClientRect();
    const posicion = map.project(punto);
    const offset = desplazamientoParaVer(
      [posicion.x, posicion.y],
      limites.width,
      limites.height,
      superpuestos()
        .filter((caja) => caja.top < limites.bottom && caja.bottom > limites.top)
        .map((caja) => ({
          left: caja.left - limites.left,
          top: caja.top - limites.top,
          right: caja.right - limites.left,
          bottom: caja.bottom - limites.top,
        })),
      panel.esEstrecha() ? MARGEN_CONTROLES : undefined,
    );
    // `offset` y no `padding`: el margen persistiría y alteraría «Compartir».
    if (offset) map.easeTo({ center: punto, offset });
  };

  return {
    setAmbitos: (cargados, noDisponibles) => {
      const previo = select.value;
      select.replaceChildren(
        ...cargados.map((ambito) => {
          const option = document.createElement("option");
          option.value = ambito.id;
          option.textContent = formatAmbito(ambito);
          return option;
        }),
      );
      if (cargados.some((ambito) => ambito.id === previo)) {
        select.value = previo;
      }
      aviso.hidden = noDisponibles.length === 0;
      aviso.textContent =
        noDisponibles.length === 0
          ? ""
          : `Ámbitos no disponibles: ${noDisponibles.map((ambito) => ambito.nombre).join(", ")}.`;
    },
    setAmbito: (id) => {
      select.value = id;
    },
    habilitar: (habilitado) => {
      select.disabled = !habilitado;
      centrar.disabled = !habilitado;
      // El error de carga se explica en el resumen.
      if (!habilitado) panel.alDeseleccionar();
    },
    paddingDeEncuadre: () => {
      // En estrecha el alto del mapa depende del contenido del panel.
      if (panel.esEstrecha()) map.resize?.();
      return paddingDeEncuadre(mapa.getBoundingClientRect(), superpuestos());
    },
    mostrarEnMapa: (punto) => {
      if (!panel.esEstrecha()) {
        desplazar(punto);
        return;
      }
      // El mapa acaba de cambiar de tamaño. Se espera a que terminen los demás
      // manejadores del clic, que consultan el mapa en la posición pulsada.
      queueMicrotask(() => {
        map.resize?.();
        desplazar(punto);
      });
    },
    trasPulsacion,
    alSeleccionarEdificio: panel.alSeleccionar,
    alDeseleccionar: panel.alDeseleccionar,
    plegarPanel: panel.plegar,
    enfocarFicha: () => {
      ficha.querySelector<HTMLElement>("#lod1-selection-heading")?.focus();
    },
    prepararCierreDeFicha: (abridor) => {
      const foco = document.activeElement;
      // Con el foco en otro control visible, cerrar la ficha no lo mueve.
      const mover = !foco || foco === document.body || ficha.contains(foco);
      return () => {
        if (!mover) return;
        if (abridor?.isConnected && !abridor.closest("[hidden]")) {
          abridor.focus();
        } else {
          map.getCanvas()?.focus?.();
        }
      };
    },
  };
}
