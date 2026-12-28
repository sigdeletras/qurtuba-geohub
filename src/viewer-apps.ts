import type { Vista } from "./viewer-capabilities";

/**
 * Registro declarativo de las aplicaciones públicas (ADR 0012).
 *
 * Cada aplicación es una composición de módulos del núcleo compartido. Este
 * registro todavía no enlaza páginas ni arranca nada: las entradas
 * `gemelo.html` y `vista-aerea-3d.html` llegan en las unidades 2 y 3 de
 * `docs/specs/separacion-tres-aplicaciones.md`.
 */

export type AplicacionId = "explorador" | "gemelo-urbano" | "vista-aerea-3d";

export type ModuloId =
  | "buscador"
  | "selector-vista"
  | "mapas-base"
  | "mediciones-2d"
  | "catalogo"
  | "lod1"
  | "pnoa-3d"
  | "consulta-pnoa";

/** Rectángulo en grados EPSG:4326: [oeste, sur, este, norte]. */
export type Bbox = [number, number, number, number];

export type CoberturaPnoa = {
  /** Bloque municipal del `tileset.json` del IGN al que corresponde. */
  bloque: string;
  /** Envolvente en EPSG:4326 de las ocho esquinas del `boundingVolume` del bloque. */
  bbox: Bbox;
  /** Fecha (AAAA-MM-DD) en que se leyó el `tileset.json`. */
  verificado: string;
  fuente: string;
};

/**
 * Cobertura de la malla PNOA 3D en Córdoba. Procede de un servicio externo y
 * puede cambiar: revisar `bbox` cuando el IGN publique una nueva edición.
 */
export const COBERTURA_PNOA_CORDOBA: CoberturaPnoa = {
  bloque: "AND_2025_14021_COR",
  bbox: [-4.867, 37.8289, -4.7149, 37.943],
  verificado: "2026-12-28",
  fuente: "https://servicios3d.idee.es/pnoa-ma/json/tileset.json",
};

export type Aplicacion = {
  id: AplicacionId;
  nombre: string;
  /** Tarea que resuelve para el visitante, en una frase. */
  lema: string;
  /** Fuente y alcance, para cabecera y ficha. */
  subtitulo: string;
  entrada: string;
  vistas: Vista[];
  vistaInicial: Vista;
  modulos: ModuloId[];
  /** Zona a la que se limita la cámara y la búsqueda; sin valor, todo el municipio. */
  cobertura?: CoberturaPnoa;
};

export const APLICACIONES: readonly Aplicacion[] = [
  {
    id: "explorador",
    nombre: "Explorador",
    lema: "Consulta los datos abiertos de Córdoba y mide en planta.",
    subtitulo: "Catálogo de datos abiertos y mediciones 2D",
    entrada: "visor.html",
    vistas: ["2d"],
    vistaInicial: "2d",
    modulos: ["buscador", "mapas-base", "mediciones-2d", "catalogo"],
  },
  {
    id: "gemelo-urbano",
    nombre: "Gemelo urbano",
    lema: "Analiza los edificios de Córdoba con temáticas y estadísticas.",
    subtitulo: "Edificios LOD1 de Catastro, catálogo de datos abiertos y mediciones 2D",
    entrada: "gemelo.html",
    vistas: ["2d", "3d"],
    vistaInicial: "2d",
    modulos: [
      "buscador",
      "selector-vista",
      "mapas-base",
      "mediciones-2d",
      "catalogo",
      "lod1",
    ],
  },
  {
    id: "vista-aerea-3d",
    nombre: "Vista aérea 3D",
    lema: "Mira la ciudad tal como se ve desde el aire.",
    subtitulo: "Modelo fotográfico en 3D del IGN (PNOA) · zona de cobertura limitada",
    entrada: "vista-aerea-3d.html",
    vistas: ["3d"],
    vistaInicial: "3d",
    modulos: ["buscador", "pnoa-3d", "consulta-pnoa"],
    cobertura: COBERTURA_PNOA_CORDOBA,
  },
];

export function getAplicacion(id: string | null | undefined): Aplicacion | undefined {
  return APLICACIONES.find((aplicacion) => aplicacion.id === id);
}

export function tieneModulo(aplicacion: Aplicacion, modulo: ModuloId): boolean {
  return aplicacion.modulos.includes(modulo);
}

export function bboxValido(bbox: Bbox): boolean {
  const [oeste, sur, este, norte] = bbox;
  return (
    bbox.every(Number.isFinite) &&
    oeste >= -180 &&
    este <= 180 &&
    sur >= -90 &&
    norte <= 90 &&
    oeste < este &&
    sur < norte
  );
}

export function puntoEnBbox(punto: [number, number], bbox: Bbox): boolean {
  const [lon, lat] = punto;
  return lon >= bbox[0] && lon <= bbox[2] && lat >= bbox[1] && lat <= bbox[3];
}

/** Punto de la cobertura más cercano al indicado (el propio punto si está dentro). */
export function ajustarAlBbox(punto: [number, number], bbox: Bbox): [number, number] {
  return [
    Math.min(Math.max(punto[0], bbox[0]), bbox[2]),
    Math.min(Math.max(punto[1], bbox[1]), bbox[3]),
  ];
}

/**
 * Comprueba las reglas de composición del ADR 0012. Devuelve la lista de
 * problemas; vacía si el registro es coherente.
 */
export function validarAplicaciones(
  aplicaciones: readonly Aplicacion[] = APLICACIONES,
): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();
  const entradas = new Set<string>();

  for (const app of aplicaciones) {
    const etiqueta = `«${app.id}»`;
    if (ids.has(app.id)) {
      problemas.push(`${etiqueta}: id duplicado.`);
    }
    ids.add(app.id);
    if (entradas.has(app.entrada)) {
      problemas.push(`${etiqueta}: la entrada ${app.entrada} está repetida.`);
    }
    entradas.add(app.entrada);

    if (app.vistas.length === 0) {
      problemas.push(`${etiqueta}: no declara vistas.`);
    }
    if (!app.vistas.includes(app.vistaInicial)) {
      problemas.push(`${etiqueta}: la vista inicial no está entre sus vistas.`);
    }
    if (new Set(app.modulos).size !== app.modulos.length) {
      problemas.push(`${etiqueta}: módulos repetidos.`);
    }

    const selector = tieneModulo(app, "selector-vista");
    if (selector !== app.vistas.length > 1) {
      problemas.push(
        `${etiqueta}: el selector 2D/3D solo debe existir con más de una vista.`,
      );
    }
    if (tieneModulo(app, "lod1") && tieneModulo(app, "pnoa-3d")) {
      problemas.push(`${etiqueta}: LOD1 y PNOA 3D no pueden convivir (ADR 0012).`);
    }
    if (tieneModulo(app, "consulta-pnoa") && !tieneModulo(app, "pnoa-3d")) {
      problemas.push(`${etiqueta}: la consulta PNOA requiere el módulo PNOA 3D.`);
    }
    if (tieneModulo(app, "pnoa-3d")) {
      if (tieneModulo(app, "mapas-base")) {
        problemas.push(`${etiqueta}: la malla PNOA no admite mapas base.`);
      }
      if (!app.cobertura) {
        problemas.push(`${etiqueta}: la malla PNOA exige declarar su cobertura.`);
      }
    }
    if (
      tieneModulo(app, "pnoa-3d") &&
      (app.vistas.length !== 1 || app.vistas[0] !== "3d")
    ) {
      problemas.push(`${etiqueta}: la malla PNOA solo existe en una vista 3D única.`);
    }
    if (app.cobertura && !bboxValido(app.cobertura.bbox)) {
      problemas.push(`${etiqueta}: la cobertura no es un rectángulo válido.`);
    }
  }
  return problemas;
}
