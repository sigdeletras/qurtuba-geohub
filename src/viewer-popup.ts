import type { Map as MapLibreMap, Popup } from "maplibre-gl";

/** Separación entre el popup y los controles o el borde del mapa. */
const MARGEN_PX = 6;

type Caja = Pick<DOMRect, "left" | "top" | "right" | "bottom">;

/** Desplazamiento mínimo para que `popup` quede dentro de `libre`; manda el borde superior izquierdo. */
export function desplazamientoPopup(popup: Caja, libre: Caja): [number, number] {
  const eje = (desde: number, hasta: number, minimo: number, maximo: number): number =>
    desde < minimo
      ? desde - minimo
      : Math.max(0, Math.min(hasta - maximo, desde - minimo));
  return [
    eje(popup.left, popup.right, libre.left, libre.right),
    eje(popup.top, popup.bottom, libre.top, libre.bottom),
  ];
}

/**
 * Con la botonera lateral (pantalla estrecha), mueve el mapa lo justo para que el popup
 * no quede bajo la barra, el zoom ni la tabla de atributos.
 */
export function encajarPopup(map: MapLibreMap, popup: Popup): void {
  const contenedor = map.getContainer?.();
  const area = contenedor?.closest<HTMLElement>(".viewer-map-area");
  const barra = area?.querySelector<HTMLElement>(".is-compact .viewer-toolbar");
  const elemento = popup.getElement?.();
  if (!contenedor || !area || !barra || !elemento) return;
  const mapa = contenedor.getBoundingClientRect();
  const zoom = area
    .querySelector<HTMLElement>(".maplibregl-ctrl-top-right .maplibregl-ctrl-group")
    ?.getBoundingClientRect();
  const tabla = area
    .querySelector<HTMLElement>(".catalog-table-panel")
    ?.getBoundingClientRect();
  const [x, y] = desplazamientoPopup(elemento.getBoundingClientRect(), {
    left: barra.getBoundingClientRect().right + MARGEN_PX,
    top: (zoom?.bottom ?? mapa.top) + MARGEN_PX,
    right: mapa.right - MARGEN_PX,
    bottom: (tabla?.top ?? mapa.bottom) - MARGEN_PX,
  });
  if (x !== 0 || y !== 0) map.panBy([x, y], { duration: 250 });
}

/** El botón de cerrar desaparece con el foco dentro: vuelve al mapa. */
export function devolverFocoAlCerrar(map: MapLibreMap, popup: Popup): void {
  popup
    .getElement?.()
    ?.querySelector(".maplibregl-popup-close-button")
    ?.addEventListener("click", () => map.getCanvas().focus());
}
