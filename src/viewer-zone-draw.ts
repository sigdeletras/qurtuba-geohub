/**
 * Dibujo de la zona del Gemelo urbano (spec `gemelo-filtros`, criterios 9 y 10): botón,
 * panel, cruz central, teclado y vértices. El mapa lo pinta la capa LOD1 y el filtro lo
 * guarda `viewer.ts`: aquí solo vive el borrador.
 */
import type { Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import type { Vista } from "./viewer-capabilities";
import { projectToUtm30, type MeasurementCoordinate } from "./viewer-geometry";
import { icono } from "./viewer-icons";
import {
  LOD1_ZONA_MAXIMO,
  LOD1_ZONA_MINIMO,
  motivoZonaNoValida,
  redondearVertice,
  type Lod1Zona,
} from "./viewer-lod1-filters";

const ETIQUETA = "Filtrar por zona";
const ETIQUETA_CON_ZONA = "Volver a dibujar la zona";

/** Distancia al primer vértice con la que se termina la zona, en píxeles. */
const CIERRE_RATON_PX = 12;
const CIERRE_TOQUE_PX = 22;
/** Margen para la segunda pulsación de un doble clic que termina la zona. */
const ESPERA_DOBLE_CLIC_MS = 400;

export function renderZoneToggle(): string {
  return `<button type="button" class="tool-button" id="zona-toggle" aria-expanded="false" aria-controls="zona-panel" aria-label="${ETIQUETA}" title="${ETIQUETA}" disabled>${icono("draw-zone")}<span class="tool-label">${ETIQUETA}</span></button>`;
}

export function renderZonePanel(): string {
  return `
    <section class="tool-context zona-panel" id="zona-panel" aria-label="Filtro por zona" hidden>
      <div class="zona-dibujo" data-zona-dibujo>
        <p class="tool-result zona-estado" role="status" aria-live="polite" data-zona-estado></p>
        <div class="tool-actions zona-acciones" role="group" aria-label="Acciones del dibujo de la zona">
          <button type="button" data-zona-action="add">${icono("add-center-vertex")}<span>Añadir vértice en el centro</span></button>
          <button type="button" data-zona-action="finish">${icono("finish")}<span>Terminar</span></button>
          <button type="button" data-zona-action="undo" aria-disabled="true">${icono("undo")}<span>Deshacer</span></button>
          <button type="button" data-zona-action="cancel">${icono("cancel")}<span>Cancelar</span></button>
        </div>
      </div>
      <div class="tool-unavailable" data-zona-aviso role="note" hidden>
        <p>La zona se dibuja en vista 2D.</p>
        <button type="button" class="tool-unavailable-action" data-zona-2d>Cambiar a vista 2D</button>
      </div>
    </section>
  `;
}

/** Cruz del centro del mapa, donde pone el vértice «Añadir vértice en el centro». */
export function renderZoneCross(): string {
  return `<div class="zona-cruz" aria-hidden="true" hidden></div>`;
}

export type ControladorZona = {
  /** Sin edificios cargados no hay nada que filtrar. */
  setEnabled: (habilitado: boolean) => void;
  /** Zona aplicada, para el nombre del botón. */
  setZona: (zona: Lod1Zona | null) => void;
  /** Vértices puestos; `null` si no se está dibujando. */
  borrador: () => Lod1Zona | null;
  /** El clic del mapa es del dibujo, también el que lo termina. */
  consumeClic: () => boolean;
  /** Cancela el trazado sin terminar; `false` si no había ninguno. */
  cancelar: (anunciar?: boolean) => boolean;
  /** Cierra el aviso de 3D al abrir otra herramienta; el dibujo sigue. */
  cerrarAviso: () => void;
  /** Cambiar de vista cancela el trazado, sin anunciarlo; `true` si había uno. */
  alCambiarVista: (vista: Vista) => boolean;
};

export function createZoneDraw(
  root: HTMLElement,
  map: MapLibreMap,
  opciones: {
    vista: () => Vista;
    /** Antes de empezar, y antes de tocar el doble clic. */
    onInicio: () => void;
    /** Antes de abrir el aviso de 3D. */
    onAviso: () => void;
    onCambiarA2d: () => void;
    /** Han cambiado los vértices que hay que pintar. */
    onBorrador: () => void;
    onTerminar: (zona: Lod1Zona) => void;
    anunciar: (mensaje: string) => void;
  },
): ControladorZona {
  const consulta = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const node = root.querySelector<T>(selector);
    if (!node) {
      throw new Error("No se encontró el control de la zona dibujada.");
    }
    return node;
  };
  const boton = consulta<HTMLButtonElement>("#zona-toggle");
  const rotulo = consulta("#zona-toggle .tool-label");
  const panel = consulta("#zona-panel");
  const dibujo = consulta("[data-zona-dibujo]");
  const aviso = consulta("[data-zona-aviso]");
  const estado = consulta("[data-zona-estado]");
  const deshacerBoton = consulta('[data-zona-action="undo"]');
  const cruz = consulta(".zona-cruz");

  let vertices: MeasurementCoordinate[] | null = null;
  let avisando = false;
  /** Se dibujaba al empezar la pulsación en curso. */
  let alPulsar = false;
  let puntero = "mouse";
  /** Hasta entonces, las pulsaciones siguen siendo del dibujo ya terminado. */
  let margenHasta = 0;

  const pintar = (): void => {
    const dibujando = vertices !== null;
    panel.hidden = !dibujando && !avisando;
    panel.classList.toggle("is-dibujando", dibujando);
    dibujo.hidden = !dibujando;
    aviso.hidden = !avisando;
    cruz.hidden = !dibujando;
    boton.setAttribute("aria-expanded", String(dibujando || avisando));
    deshacerBoton.setAttribute("aria-disabled", String(!vertices?.length));
  };

  /** Si el foco estaba en el panel, que se oculta, o en ninguna parte, va al botón. */
  const devolverFoco = (previo: Element | null): void => {
    if (!previo || previo === document.body || panel.contains(previo)) boton.focus();
  };

  const decir = (mensaje: string): void => {
    estado.textContent = mensaje;
  };

  const acabar = (): void => {
    const foco = document.activeElement;
    vertices = null;
    estado.textContent = "";
    pintar();
    devolverFoco(foco);
    opciones.onBorrador();
  };

  const cancelar = (anunciar = true): boolean => {
    if (!vertices) return false;
    acabar();
    map.doubleClickZoom.enable();
    if (anunciar) opciones.anunciar("Dibujo de la zona cancelado.");
    return true;
  };

  const cerrarAviso = (): void => {
    if (!avisando) return;
    avisando = false;
    pintar();
  };

  const terminar = (): void => {
    if (!vertices) return;
    const motivo = motivoZonaNoValida(vertices);
    if (motivo) {
      decir(`No se puede terminar. ${motivo} Vértices puestos: ${vertices.length}.`);
      return;
    }
    const zona = vertices;
    acabar();
    // Un doble clic sobre el primer vértice no debe ampliar el mapa ni seleccionar.
    margenHasta = performance.now() + ESPERA_DOBLE_CLIC_MS;
    window.setTimeout(() => {
      if (!vertices) map.doubleClickZoom.enable();
    }, ESPERA_DOBLE_CLIC_MS);
    opciones.onTerminar(zona);
  };

  const cercaDelPrimero = (vertice: MeasurementCoordinate): boolean => {
    const primero = map.project(vertices![0]!);
    const punto = map.project(vertice);
    return (
      Math.hypot(punto.x - primero.x, punto.y - primero.y) <=
      (puntero === "touch" ? CIERRE_TOQUE_PX : CIERRE_RATON_PX)
    );
  };

  const agregar = (coordenada: MeasurementCoordinate): void => {
    if (!vertices) return;
    const vertice = redondearVertice(coordenada);
    if (vertices.length >= LOD1_ZONA_MINIMO && cercaDelPrimero(vertice)) {
      terminar();
      return;
    }
    const ultimo = vertices.at(-1);
    if (ultimo && ultimo[0] === vertice[0] && ultimo[1] === vertice[1]) {
      decir("Ese punto ya es el último vértice.");
      return;
    }
    if (vertices.length >= LOD1_ZONA_MAXIMO) {
      decir(`La zona admite como máximo ${LOD1_ZONA_MAXIMO} vértices.`);
      return;
    }
    try {
      projectToUtm30(vertice);
    } catch {
      decir("El punto está fuera de la zona de trabajo (UTM 30N).");
      return;
    }
    // Lista nueva en cada cambio: deck.gl compara los datos por referencia.
    vertices = [...vertices, vertice];
    pintar();
    decir(`Vértice ${vertices.length} añadido.`);
    opciones.onBorrador();
  };

  /** El centro que se ve; `getCenter` cambia con el margen de la cámara. */
  const agregarEnCentro = (): void => {
    const contenedor = map.getContainer();
    const { lng, lat } = map.unproject([
      contenedor.clientWidth / 2,
      contenedor.clientHeight / 2,
    ]);
    agregar([lng, lat]);
  };

  const deshacer = (): void => {
    if (!vertices?.length) return;
    const eliminado = vertices.length;
    vertices = vertices.slice(0, -1);
    pintar();
    decir(`Vértice ${eliminado} eliminado. Quedan ${vertices.length}.`);
    opciones.onBorrador();
  };

  const empezar = (): void => {
    opciones.onInicio();
    vertices = [];
    map.doubleClickZoom.disable();
    pintar();
    decir("Pulsa en el mapa para poner vértices.");
    map.getCanvas().focus();
    opciones.onBorrador();
  };

  boton.addEventListener("click", () => {
    if (vertices) {
      cancelar();
    } else if (avisando) {
      cerrarAviso();
    } else if (opciones.vista() === "3d") {
      opciones.onAviso();
      avisando = true;
      pintar();
    } else {
      empezar();
    }
  });

  const acciones: Record<string, () => void> = {
    add: agregarEnCentro,
    finish: terminar,
    undo: deshacer,
    cancel: () => void cancelar(),
  };
  for (const accion of panel.querySelectorAll<HTMLButtonElement>(
    "[data-zona-action]",
  )) {
    accion.addEventListener("click", () => acciones[accion.dataset.zonaAction!]!());
  }

  consulta("[data-zona-2d]").addEventListener("click", () => {
    cerrarAviso();
    opciones.onCambiarA2d();
    boton.focus();
  });

  map.on("click", (event: MapMouseEvent) => {
    agregar([event.lngLat.lng, event.lngLat.lat]);
  });

  // Pulsar el primer vértice termina durante su propio clic: se anota antes.
  root.addEventListener(
    "pointerdown",
    (event) => {
      alPulsar = vertices !== null || performance.now() < margenHasta;
      puntero = (event as PointerEvent).pointerType || "mouse";
    },
    true,
  );

  // Solo con el foco en el mapa: en los botones, Intro conserva su función.
  root.addEventListener("keydown", (event) => {
    if (!vertices || event.target !== map.getCanvas()) return;
    if (event.key !== "Enter" && event.key !== "Backspace") return;
    event.preventDefault();
    if (event.key === "Backspace") deshacer();
    else if (!event.repeat) agregarEnCentro();
  });

  // En captura: Escape cancela el dibujo antes de que otro panel o la ficha lo atiendan.
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !vertices || !root.isConnected) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      cancelar();
    },
    true,
  );

  // El aviso de 3D se cierra como los demás paneles: con Escape y al pulsar fuera.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !avisando || !root.isConnected) return;
    event.stopImmediatePropagation();
    cerrarAviso();
    boton.focus();
  });
  root.addEventListener("click", (event) => {
    const ruta = event.composedPath();
    if (!ruta.includes(panel) && !ruta.includes(boton)) cerrarAviso();
  });

  return {
    setEnabled: (habilitado) => {
      boton.disabled = !habilitado;
      if (habilitado) return;
      cancelar(false);
      cerrarAviso();
    },
    setZona: (zona) => {
      const texto = zona ? ETIQUETA_CON_ZONA : ETIQUETA;
      rotulo.textContent = texto;
      boton.setAttribute("aria-label", texto);
      boton.title = texto;
    },
    borrador: () => vertices,
    consumeClic: () => vertices !== null || alPulsar,
    cancelar,
    cerrarAviso,
    alCambiarVista: (vista) => {
      if (vista === "2d") {
        cerrarAviso();
        return false;
      }
      return cancelar(false);
    },
  };
}
