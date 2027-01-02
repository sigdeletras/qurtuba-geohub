import {
  resolverEstadoVisor,
  type ConfiguracionVista,
  type EstadoVisor,
  type MenuHerramientas,
  type Vista,
} from "./viewer-capabilities";
import { CATALOGO_PARAM } from "./viewer-catalog-layers";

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

export type EstadoAplicacion = "disponible" | "en-preparacion";

export type Aplicacion = {
  id: AplicacionId;
  estado: EstadoAplicacion;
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

/** Lo mínimo que necesita el visor para componerse; toda `Aplicacion` lo cumple. */
export type ComposicionVisor = {
  id: string;
  nombre?: string;
  entrada: string;
  modulos: readonly ModuloId[];
  /** Zona a la que se limita la cámara y la búsqueda; sin valor, todo el municipio. */
  cobertura?: CoberturaPnoa;
};

export const APLICACIONES: readonly Aplicacion[] = [
  {
    id: "explorador",
    estado: "disponible",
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
    estado: "disponible",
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
    estado: "disponible",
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

export function getAplicacionesDisponibles(): Aplicacion[] {
  return APLICACIONES.filter((aplicacion) => aplicacion.estado === "disponible");
}

/** Identificadores antiguos de ficha (`ficha.html?app=`) y la aplicación que los recoge. */
const ALIAS_FICHA: Record<string, AplicacionId> = {
  mediciones: "explorador",
  "edificios-noroeste": "gemelo-urbano",
};

/** Aplicación a la que corresponde un identificador de ficha, antiguo o actual. */
export function resolverAplicacionDeFicha(id: string | null): Aplicacion | undefined {
  if (id === null) {
    return undefined;
  }
  return getAplicacion(ALIAS_FICHA[id] ?? id);
}

export function urlFichaAplicacion(id: AplicacionId): string {
  return `./ficha.html?app=${id}`;
}

export const ETIQUETA_MODULO: Record<ModuloId, string> = {
  buscador: "Buscador de direcciones, lugares y referencias catastrales",
  "selector-vista": "Cambio entre mapa plano (2D) y volumen (3D)",
  "mapas-base": "Elección del mapa de fondo",
  "mediciones-2d":
    "Medidas sobre el plano: puntos, distancias, longitudes y superficies",
  catalogo: "Catálogo de datos abiertos, con tablas y colores",
  lod1: "Edificios en 3D, con gráficos, filtros y datos de cada uno",
  "pnoa-3d": "Modelo fotográfico en 3D de la ciudad",
  "consulta-pnoa": "Consulta de coordenadas sobre el modelo en 3D",
};

export function tieneModulo(
  aplicacion: { modulos: readonly ModuloId[] },
  modulo: ModuloId,
): boolean {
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

function normalizarVista(value: string | null): Vista | null {
  return value === "2d" || value === "3d" ? value : null;
}

/** Vistas que puede mostrar una composición, según sus módulos. */
export function vistasDeComposicion(app: ComposicionVisor): Vista[] {
  if (tieneModulo(app, "selector-vista")) {
    return ["2d", "3d"];
  }
  return tieneModulo(app, "pnoa-3d") ? ["3d"] : ["2d"];
}

/** Vista con la que se abre la composición si la URL no pide otra. */
export function vistaInicialDeComposicion(app: ComposicionVisor): Vista {
  const vistas = vistasDeComposicion(app);
  if (tieneModulo(app, "lod1") && vistas.includes("3d")) {
    return "3d";
  }
  return vistas.includes("2d") ? "2d" : "3d";
}

/**
 * Estado inicial de una aplicación a partir de la URL. Parte de
 * `resolverEstadoVisor` y ajusta capas, vista y menús a los módulos que la
 * componen: el Gemelo urbano siempre abre con LOD1 activo y sin PNOA 3D.
 */
export function resolverEstadoAplicacion(
  app: ComposicionVisor,
  search: string,
): EstadoVisor {
  const conLod1 = tieneModulo(app, "lod1");
  const conPnoa = tieneModulo(app, "pnoa-3d");
  if (conPnoa) {
    return resolverEstadoPnoa(app, search);
  }
  const params = new URLSearchParams(search);
  let avisoLod1: string | null = null;
  if (conLod1) {
    const capa = params.get("capa");
    const appParam = params.get("app");
    if (capa !== null && capa !== "lod1") {
      avisoLod1 =
        "La capa solicitada no está disponible en el Gemelo urbano; se muestran los edificios LOD1.";
    } else if (
      appParam !== null &&
      appParam !== "mediciones" &&
      appParam !== "edificios-noroeste"
    ) {
      avisoLod1 = "La aplicación solicitada no existe; se abre el Gemelo urbano.";
    }
    if (appParam === "mediciones" && !params.has("cap")) {
      params.set("cap", "mediciones");
    }
    params.delete("app");
    params.set("capa", "lod1");
  }
  const base = resolverEstadoVisor(params.toString());

  const permitidas = vistasDeComposicion(app);
  const solicitada = normalizarVista(new URLSearchParams(search).get("view"));
  const porDefecto = vistaInicialDeComposicion(app);
  let vista: Vista = solicitada ?? porDefecto;
  let mensaje = base.mensaje ?? avisoLod1;
  if (!permitidas.includes(vista)) {
    vista = porDefecto;
    mensaje ??= `La vista solicitada no está disponible en esta aplicación; se muestra la vista ${vista.toUpperCase()}.`;
  }

  return {
    vista,
    capaActiva: { "pnoa-3d": conPnoa && !conLod1, "lod1-noroeste": conLod1 },
    capaInicial: conLod1 ? "lod1-noroeste" : undefined,
    menuInicial: tieneModulo(app, "mediciones-2d") ? base.menuInicial : undefined,
    mensaje,
  };
}

/** Estado inicial de la aplicación de la malla PNOA: siempre 3D, sin capas ni menús de medición. */
function resolverEstadoPnoa(app: ComposicionVisor, search: string): EstadoVisor {
  const params = new URLSearchParams(search);
  const capa = params.get("capa");
  const solicitada = normalizarVista(params.get("view"));
  const vista = vistaInicialDeComposicion(app);
  let mensaje: string | null = null;
  if (capa !== null && capa !== "pnoa-3d") {
    mensaje =
      "La capa solicitada no está disponible en la Vista aérea 3D; se muestra la malla PNOA.";
  } else if (solicitada !== null && solicitada !== vista) {
    mensaje = `La vista solicitada no está disponible en esta aplicación; se muestra la vista ${vista.toUpperCase()}.`;
  }
  return {
    vista,
    capaActiva: { "pnoa-3d": true, "lod1-noroeste": false },
    capaInicial: undefined,
    menuInicial: undefined,
    mensaje,
  };
}

/**
 * Cámara de una aplicación limitada a una cobertura: centrada en ella y con
 * los zooms mínimo y máximo que mantienen la vista dentro de la malla.
 */
export function configVistaDeCobertura(
  app: ComposicionVisor,
  vista: Vista,
): (ConfiguracionVista & { centro: [number, number]; zoom: number }) | undefined {
  if (!app.cobertura) {
    return undefined;
  }
  const [oeste, sur, este, norte] = app.cobertura.bbox;
  return {
    centro: [(oeste + este) / 2, (sur + norte) / 2],
    zoom: vista === "3d" ? 14 : 12.5,
    pitch: vista === "3d" ? 55 : 0,
    bearing: vista === "3d" ? -18 : 0,
    zoomMin: 12,
    zoomMax: 19,
  };
}

export type ParametrosUrlAplicacion = {
  vista?: Vista;
  menuInicial?: MenuHerramientas | null;
};

/** URL canónica de una aplicación: omite la vista por defecto y lo que no aplica. */
export function construirUrlAplicacion(
  app: ComposicionVisor,
  estado: ParametrosUrlAplicacion = {},
): string {
  const params = new URLSearchParams();
  const vista = estado.vista ?? vistaInicialDeComposicion(app);
  if (vista !== vistaInicialDeComposicion(app)) {
    params.set("view", vista);
  }
  if (estado.menuInicial === "mediciones" && tieneModulo(app, "mediciones-2d")) {
    params.set("cap", "mediciones");
  }
  const query = params.toString();
  return query ? `./${app.entrada}?${query}` : `./${app.entrada}`;
}

/**
 * URL canónica a partir de la actual: rehace solo `view` y `cap` (y retira los
 * alias antiguos `app` y `capa`); conserva el resto de parámetros del enlace.
 */
export function normalizarUrlAplicacion(
  app: ComposicionVisor,
  estado: ParametrosUrlAplicacion,
  search: string,
): string {
  const canonica = construirUrlAplicacion(app, estado);
  const params = new URLSearchParams(canonica.split("?")[1]);
  for (const [clave, valor] of new URLSearchParams(search)) {
    if (!["view", "cap", "app", "capa"].includes(clave)) {
      params.append(clave, valor);
    }
  }
  const query = params.toString();
  return query ? `./${app.entrada}?${query}` : `./${app.entrada}`;
}

/**
 * Enlaces antiguos de `visor.html` que abrían el LOD1 (`?capa=lod1`,
 * `?cap=edificios-noroeste`, `?app=edificios-noroeste`). Devuelve la ruta
 * equivalente del Gemelo urbano, conservando vista, menú de mediciones y capas
 * del catálogo; `null` si el enlace no pedía el LOD1.
 */
export function rutaGemeloDesdeEnlaceLegado(search: string): string | null {
  const params = new URLSearchParams(search);
  const app = params.get("app");
  const cap = params.get("cap");
  const capa = params.get("capa");
  const pideLod1 =
    capa === "lod1" ||
    cap === "edificios-noroeste" ||
    (app === "edificios-noroeste" && cap === null && capa === null);
  if (!pideLod1) {
    return null;
  }
  const destino = new URLSearchParams();
  const view = params.get("view");
  if (view !== null) {
    destino.set("view", view);
  }
  if (cap === "mediciones" || (app === "mediciones" && cap === null)) {
    destino.set("cap", "mediciones");
  }
  const catalogo = params.get(CATALOGO_PARAM);
  if (catalogo !== null) {
    destino.set(CATALOGO_PARAM, catalogo);
  }
  const query = destino.toString();
  return query ? `./gemelo.html?${query}` : "./gemelo.html";
}

/**
 * Enlaces antiguos de `visor.html` que abrían las teselas PNOA (`?capa=pnoa-3d`
 * o `?view=3d`, que las activaba por defecto). Devuelve la ruta de la Vista
 * aérea 3D; `null` si el enlace no pedía la malla. Se evalúa después de
 * `rutaGemeloDesdeEnlaceLegado`.
 */
export function rutaVistaAereaDesdeEnlaceLegado(search: string): string | null {
  const params = new URLSearchParams(search);
  const pideMalla = params.get("capa") === "pnoa-3d" || params.get("view") === "3d";
  return pideMalla ? "./vista-aerea-3d.html" : null;
}
