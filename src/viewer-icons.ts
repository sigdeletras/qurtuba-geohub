/**
 * Catálogo de los iconos SVG de interfaz del visor. Cada identificador nombra un
 * concepto, no una forma, y todos comparten la misma geometría. El tamaño lo fija
 * la clase CSS y el nombre accesible lo aporta el control que contiene el icono.
 */

const TRAZOS = {
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  "view-2d":
    '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  "view-3d":
    '<path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  "base-map":
    '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/>',
  "data-catalog":
    '<path d="M4 5c0-1 3.6-2 8-2s8 1 8 2-3.600 2-8 2-8-1-8-2Z"/><path d="M4 5v7c0 1 3.600 2 8 2s8-1 8-2V5M4 12v7c0 1 3.600 2 8 2s8-1 8-2v-7"/>',
  "map-layers": '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  measure: '<path d="m3 17 14-14 4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  "measure-coordinate":
    '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  "measure-distance":
    '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="m7.5 16.5 9-9"/>',
  "measure-length":
    '<path d="M3 18 9 9l6 5 6-8"/><circle cx="3" cy="18" r="1.5"/><circle cx="21" cy="6" r="1.5"/>',
  "measure-area": '<path d="M5 8 11 4l8 3-2 10-9 2z"/>',
  "query-coordinate-3d":
    '<path d="M12 10 22 15.5 12 21 2 15.5Z"/><circle cx="12" cy="6" r="3"/><path d="M12 9v7M12 1.5V3M7 6h2M15 6h2"/>',
  finish: '<path d="m5 12 5 5 9-10"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  cancel: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  remove: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  share:
    '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  "app-sheet":
    '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  cadastre: '<path d="M4 21h16M6 21V9l6-4 6 4v12"/><path d="M10 21v-6h4v6"/>',
  "center-scope":
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  reorder:
    '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  "attribute-table":
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  "draw-zone":
    '<path d="M8 6h8M18 7l-1 10M14 18l-6-2M6 14V8"/><circle cx="6" cy="6" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="16" cy="19" r="2"/><circle cx="6" cy="16" r="2"/>',
  "add-center-vertex":
    '<circle cx="12" cy="12" r="2"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
} as const;

export type IconoId = keyof typeof TRAZOS;

export const ICONO_IDS = Object.keys(TRAZOS) as IconoId[];

/** Atributos comunes a los SVG de interfaz, para la clase CSS indicada. */
export function atributosSvg(clase: string): string {
  return `class="${clase}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
}

export function icono(id: IconoId, clase = "tool-icon"): string {
  return `<svg ${atributosSvg(clase)}>${TRAZOS[id]}</svg>`;
}
