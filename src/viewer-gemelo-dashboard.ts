/**
 * Composición del Gemelo urbano como dashboard (spec `gemelo-dashboard`): shell propio,
 * selector de ámbito, ficha sobre el mapa y coordinación con las herramientas. El
 * Explorador y la Vista aérea 3D siguen usando `renderViewerLayout`.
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
} from "./viewer-chrome";
import {
  renderLod1Calidad,
  renderLod1ControlesMapa,
  renderLod1Ficha,
  renderLod1Graficos,
  renderLod1Indicadores,
} from "./viewer-lod1-chrome";
import { renderSharePanel, renderShareToggle } from "./viewer-share-panel";

/** Fragmentos comunes que compone `viewer.ts` para las tres aplicaciones. */
export type PiezasGemelo = {
  menuPanels: string;
  contextPanels: string;
  fichaLink: string;
};

/** Con este ancho, la ficha va en el flujo, debajo del mapa. */
const PANTALLA_ESTRECHA = "(max-width: 740px)";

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
    <main class="gemelo-shell">
      <header class="gemelo-header">
        <a class="viewer-brand" href="./" aria-label="Volver a la portada">Qurtuba GeoHub</a>
        <h1 class="gemelo-title">Gemelo urbano</h1>
        <div class="gemelo-ambito">
          <label for="lod1-ambito-select">Ámbito</label>
          <select id="lod1-ambito-select" disabled></select>
        </div>
        <nav class="gemelo-enlaces" aria-label="Otras aplicaciones y ficha">
          <a class="gemelo-enlace" href="./visor.html">Explorador</a>
          <a class="gemelo-enlace" href="./vista-aerea-3d.html">Vista aérea 3D</a>
          ${piezas.fichaLink}
        </nav>
      </header>
      ${renderLod1Indicadores()}
      <div class="gemelo-principal">
        <section class="gemelo-mapa" aria-labelledby="gemelo-mapa-heading">
          <h2 class="visually-hidden" id="gemelo-mapa-heading">Mapa</h2>
          <div class="viewer-toolbar gemelo-toolbar" role="group" aria-label="Herramientas del visor">
            ${tieneModulo(app, "buscador") ? renderSearchToggle() : ""}
            ${tieneModulo(app, "mapas-base") ? renderBasemapToggle() : ""}
            ${tieneModulo(app, "catalogo") ? renderCatalogoToggles() : ""}
            ${renderMenuButtons({
              mediciones: tieneModulo(app, "mediciones-2d"),
              consulta: false,
            })}
            ${renderShareToggle()}
            ${tieneModulo(app, "selector-vista") ? renderViewControl(estado.vista) : ""}
          </div>
          <div class="gemelo-escenario">
            <section class="viewer-map-area" aria-label="Visor geográfico de Córdoba">
              <div class="viewer-tools">
                <div class="viewer-tool-dock">
                  <div class="viewer-tool-stack">
                    ${tieneModulo(app, "buscador") ? renderSearchPanel() : ""}
                    ${tieneModulo(app, "mapas-base") ? renderBasemapPanel() : ""}
                    ${tieneModulo(app, "catalogo") ? renderCatalogoPaneles() : ""}
                    ${renderSharePanel()}
                    <div class="viewer-menu-panels">${piezas.menuPanels}</div>
                    ${tieneModulo(app, "buscador") ? renderSelectedResult() : ""}
                    ${piezas.contextPanels}
                  </div>
                </div>
                <p class="viewer-status visually-hidden" id="viewer-status" role="status" aria-live="polite">
                  Cargando mapa base…
                </p>
              </div>
              <div class="viewer-map" id="cordoba-map" aria-label="Mapa navegable de Córdoba"></div>
              ${renderLod1ControlesMapa()}
              ${aviso}
            </section>
            ${renderLod1Ficha()}
          </div>
        </section>
        ${renderLod1Calidad(`./ficha.html?app=${app.id}`)}
      </div>
      ${renderLod1Graficos()}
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

/**
 * Desplazamiento respecto al centro del mapa donde hay que llevar un punto para que se
 * vea; `null` si ya se ve. `tapados` son la ficha y los paneles, en píxeles del mapa.
 */
export function desplazamientoParaVer(
  [x, y]: readonly [number, number],
  ancho: number,
  alto: number,
  tapados: readonly Caja[],
): [number, number] | null {
  if (ancho <= 0 || alto <= 0) {
    return null;
  }
  const maxX = ancho - MARGEN_EDIFICIO;
  const maxY = alto - MARGEN_EDIFICIO;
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
  /** Tras seleccionar: en pantalla estrecha la ficha está debajo del mapa. */
  revelarFicha: () => void;
  enfocarFicha: () => void;
  /**
   * Se llama antes de cerrar la ficha; la función que devuelve lleva el foco al control
   * que la abrió o, si no sigue visible, al lienzo del mapa.
   */
  prepararCierreDeFicha: (abridor: HTMLElement | null) => () => void;
};

export function setupGemeloDashboard(
  root: HTMLElement,
  map: MapLibreMap,
  options: {
    onAmbitoChange: (ambitoId: string) => void;
    onCenter: () => void;
    /** Cierra la ficha si hay un edificio seleccionado. */
    onCerrarFicha: () => void;
  },
): ControladorGemelo {
  const consulta = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const node = root.querySelector<T>(selector);
    if (!node) {
      throw new Error("No se encontró la composición del Gemelo urbano.");
    }
    return node;
  };
  const select = consulta<HTMLSelectElement>("#lod1-ambito-select");
  const centrar = consulta<HTMLButtonElement>('[data-lod1-action="center"]');
  const aviso = consulta("#lod1-ambitos-notice");
  const ficha = consulta("#lod1-selection");
  const mapa = consulta("#cordoba-map");

  select.addEventListener("change", () => options.onAmbitoChange(select.value));
  centrar.addEventListener("click", () => options.onCenter());

  /**
   * Escape cierra primero la herramienta abierta (cada una con su manejador) y después
   * la ficha. Se mira en captura, antes de que ningún manejador cambie el estado.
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
    if (
      event.key === "Escape" &&
      root.isConnected &&
      !event.defaultPrevented &&
      !ocupado
    ) {
      options.onCerrarFicha();
    }
  });

  /** Lo que está sobre el mapa: la ficha, el panel abierto y la tabla de atributos. */
  const superpuestos = (): Caja[] =>
    Array.from(
      root.querySelectorAll<HTMLElement>(
        "#lod1-selection, .viewer-tool-stack > *, .viewer-menu-panels > *, .viewer-tool-context > *, .catalog-table-panel",
      ),
    )
      .filter(
        (node) =>
          node.closest("[hidden]") === null &&
          !node.matches(".viewer-menu-panels, .viewer-tool-context"),
      )
      .map((node) => node.getBoundingClientRect())
      .filter((caja) => caja.right > caja.left && caja.bottom > caja.top);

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
    },
    paddingDeEncuadre: () =>
      paddingDeEncuadre(mapa.getBoundingClientRect(), superpuestos()),
    mostrarEnMapa: (punto) => {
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
      );
      // `offset` y no `padding`: el margen persistiría y alteraría «Compartir».
      if (offset) map.easeTo({ center: punto, offset });
    },
    revelarFicha: () => {
      if (window.matchMedia?.(PANTALLA_ESTRECHA).matches) {
        ficha.scrollIntoView?.({ block: "nearest" });
      }
    },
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
