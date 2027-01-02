import type { AplicacionId } from "./viewer-apps";

/**
 * Capturas de las aplicaciones que ilustran la portada (spec
 * `docs/specs/portada-capturas-aplicaciones.md`).
 *
 * Fuente única del marcado, los tests y `scripts/capturas-portada.mjs`.
 * Node carga este módulo directamente: solo admite `import type`.
 */

export type Captura = {
  /** Dirección de la aplicación, relativa a la raíz del sitio, con la vista que se captura. */
  ruta: string;
  alt: string;
};

export const CAPTURAS: Partial<Record<AplicacionId, Captura>> = {
  explorador: {
    ruta: "visor.html?cam=-4.7794,37.8845,14.2,0,0&catalogo=patrimonio-cultura/casas-y-palacios",
    alt: "Mapa 2D del centro de Córdoba sobre ortofotografía aérea, con puntos que señalan las casas y palacios del catálogo y la barra de herramientas encima.",
  },
  "gemelo-urbano": {
    ruta: "gemelo.html?view=3d&cam=-4.797000,37.893000,15.80,-20.0,55.0",
    alt: "Panel del distrito Noroeste con un mapa 3D de los edificios coloreados según su uso, las cifras principales del ámbito y gráficos de uso y de inmuebles residenciales.",
  },
  "vista-aerea-3d": {
    ruta: "vista-aerea-3d.html",
    alt: "Modelo fotográfico 3D de Córdoba visto desde el aire, con la trama de calles y tejados del casco urbano.",
  },
};

export const CAPTURA_DIRECTORIO = "media/aplicaciones";
export const CAPTURA_ANCHOS = [480, 960] as const;
export const CAPTURA_ANCHO_MAXIMO = 960;
export const CAPTURA_ALTO_MAXIMO = 600;
export const CAPTURA_CALIDAD = 0.7;
/** Límite de bytes por imagen, según su ancho. */
export const CAPTURA_LIMITES: Record<(typeof CAPTURA_ANCHOS)[number], number> = {
  480: 45_000,
  960: 150_000,
};
/** Ventana del navegador con la que se captura. */
export const CAPTURA_VENTANA = { ancho: 1280, alto: 800 } as const;

const SIZES = "(max-width: 700px) calc(100vw - 5rem), (max-width: 1200px) 33vw, 25rem";

function escaparHtml(valor: string): string {
  return valor.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function rutaImagenCaptura(
  id: AplicacionId,
  ancho: (typeof CAPTURA_ANCHOS)[number],
): string {
  return `${CAPTURA_DIRECTORIO}/${id}-${ancho}.webp`;
}

export function renderCaptura(id: AplicacionId): string {
  const captura = CAPTURAS[id];
  if (!captura) {
    return "";
  }
  const src = `./${rutaImagenCaptura(id, 960)}`;
  const srcset = `./${rutaImagenCaptura(id, 480)} 480w, ${src} 960w`;
  return `
          <figure class="app-card__shot">
            <img src="${src}" srcset="${srcset}" sizes="${SIZES}" width="${CAPTURA_ANCHO_MAXIMO}" height="${CAPTURA_ALTO_MAXIMO}" loading="lazy" decoding="async" alt="${escaparHtml(captura.alt)}" />
          </figure>`;
}
