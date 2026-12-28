/**
 * Enlace permanente de una vista del visor (spec `compartir-vista`): todo el
 * estado viaja en la URL. Lógica pura: leer y escribir `URLSearchParams`.
 */
import { ajustarAlBbox, tieneModulo, type ComposicionVisor } from "./viewer-apps";
import { DEFAULT_BASEMAP_ID, isBasemapId, type BasemapId } from "./viewer-basemaps";
import type { MenuHerramientas, Vista } from "./viewer-capabilities";
import { CATALOGO_PARAM, parsearReferencias } from "./viewer-catalog-layers";
import type { Lod1ColorMode } from "./viewer-lod1";

/** Cámara en EPSG:4326: posición, zoom, giro e inclinación. */
export type Camara = {
  lon: number;
  lat: number;
  zoom: number;
  bearing: number;
  pitch: number;
};

export type EstadoCompartido = {
  camara: Camara;
  vista: Vista;
  /** Vista con la que se abre la aplicación; se omite del enlace. */
  vistaPorDefecto: Vista;
  base?: BasemapId;
  /** Capas del catálogo en su orden. */
  capas?: readonly { ref: string; visible: boolean }[];
  edificiosVisibles?: boolean;
  tema?: Lod1ColorMode;
  /** Ámbito LOD1 elegido; `null` si es el primero. */
  ambito?: string | null;
  menu?: MenuHerramientas | null;
};

export type VistaEnlazada = {
  camara?: Camara;
  base?: BasemapId;
  /** Referencias de `catalogo` que deben cargarse ocultas. */
  ocultas: string[];
  edificiosVisibles: boolean;
  tema?: Lod1ColorMode;
  ambito?: string;
  /** Valores no válidos o ajustados, para anunciarlos. */
  avisos: string[];
};

export type LimitesCamara = { vista: Vista; zoomMin?: number; zoomMax?: number };

/** Máximos por defecto de MapLibre. */
const ZOOM_MAXIMO = 22;
const PITCH_MAXIMO = 60;

const limitar = (valor: number, min: number, max: number): number =>
  Math.min(Math.max(valor, min), max);

/** Número con los decimales dados, sin «-0». */
const fijar = (valor: number, decimales: number): string =>
  (Number(valor.toFixed(decimales)) + 0).toFixed(decimales);

function leerCamara(
  valor: string,
  app: ComposicionVisor,
  limites: LimitesCamara,
  avisos: string[],
): Camara | undefined {
  const partes = valor.split(",");
  const numeros = partes.map((parte) =>
    parte.trim() === "" ? Number.NaN : Number(parte),
  );
  const [lon, lat, zoom, bearing, pitch] = numeros as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (
    partes.length !== 5 ||
    !numeros.every(Number.isFinite) ||
    Math.abs(lon) > 180 ||
    Math.abs(lat) > 90
  ) {
    avisos.push(
      "La posición del enlace no es válida; se muestra el encuadre por defecto.",
    );
    return undefined;
  }
  let centro: [number, number] = [lon, lat];
  if (app.cobertura) {
    const ajustado = ajustarAlBbox(centro, app.cobertura.bbox);
    if (ajustado[0] !== lon || ajustado[1] !== lat) {
      avisos.push(
        "La posición del enlace está fuera de la zona cubierta; se ha ajustado a ella.",
      );
      centro = ajustado;
    }
  }
  return {
    lon: centro[0],
    lat: centro[1],
    zoom: limitar(zoom, limites.zoomMin ?? 0, limites.zoomMax ?? ZOOM_MAXIMO),
    bearing,
    pitch: limites.vista === "2d" ? 0 : limitar(pitch, 0, PITCH_MAXIMO),
  };
}

/** Lee y valida por separado cada parámetro del enlace que aplica a la aplicación. */
export function leerVista(
  search: string,
  app: ComposicionVisor,
  limites: LimitesCamara,
): VistaEnlazada {
  const params = new URLSearchParams(search);
  const resultado: VistaEnlazada = {
    ocultas: [],
    edificiosVisibles: true,
    avisos: [],
  };
  const { avisos } = resultado;

  const cam = params.get("cam");
  if (cam !== null) {
    resultado.camara = leerCamara(cam, app, limites, avisos);
  }

  const base = params.get("base");
  if (base !== null && tieneModulo(app, "mapas-base")) {
    if (isBasemapId(base)) {
      resultado.base = base;
    } else {
      avisos.push("El mapa base del enlace no existe; se muestra la ortofoto PNOA.");
    }
  }

  if (tieneModulo(app, "catalogo")) {
    const refs = parsearReferencias(search);
    const pedidas = (params.get(CATALOGO_PARAM) ?? "")
      .split(",")
      .filter((parte) => parte.trim() !== "");
    if (pedidas.some((parte) => !refs.includes(parte.trim()))) {
      avisos.push("El enlace incluye capas no válidas, que se han ignorado.");
    }
    const ocultas = (params.get("ocultas") ?? "")
      .split(",")
      .map((parte) => parte.trim())
      .filter((parte) => parte !== "");
    resultado.ocultas = ocultas.filter((ref) => refs.includes(ref));
    if (resultado.ocultas.length !== ocultas.length) {
      avisos.push("El enlace oculta capas que no incluye; se han ignorado.");
    }
  }

  if (tieneModulo(app, "lod1")) {
    const edificios = params.get("edificios");
    if (edificios === "0") {
      resultado.edificiosVisibles = false;
      avisos.push("El enlace abre el mapa con los edificios ocultos.");
    } else if (edificios !== null && edificios !== "1") {
      avisos.push("El valor de edificios del enlace no es válido; se muestran.");
    }
    const tema = params.get("tema");
    if (tema === "use" || tema === "dwellings" || tema === "construction") {
      resultado.tema = tema;
    } else if (tema !== null) {
      avisos.push("La temática del enlace no existe; se muestra el uso prioritario.");
    }
    const ambito = params.get("ambito");
    if (ambito !== null) {
      if (/^[a-z0-9-]+$/.test(ambito)) {
        resultado.ambito = ambito;
      } else {
        avisos.push("El ámbito del enlace no es válido.");
      }
    }
  }

  return resultado;
}

/** Ruta relativa que reproduce el estado. Omite lo que coincide con el valor por defecto. */
export function serializarVista(
  app: ComposicionVisor,
  estado: EstadoCompartido,
): string {
  const params = new URLSearchParams();
  if (estado.vista !== estado.vistaPorDefecto) {
    params.set("view", estado.vista);
  }
  const { lon, lat, zoom, bearing, pitch } = estado.camara;
  params.set(
    "cam",
    [
      fijar(lon, 6),
      fijar(lat, 6),
      fijar(zoom, 2),
      fijar(bearing, 1),
      fijar(estado.vista === "2d" ? 0 : pitch, 1),
    ].join(","),
  );
  if (
    tieneModulo(app, "mapas-base") &&
    estado.base &&
    estado.base !== DEFAULT_BASEMAP_ID
  ) {
    params.set("base", estado.base);
  }
  const capas = tieneModulo(app, "catalogo") ? (estado.capas ?? []) : [];
  if (capas.length > 0) {
    params.set(CATALOGO_PARAM, capas.map((capa) => capa.ref).join(","));
    const ocultas = capas.filter((capa) => !capa.visible).map((capa) => capa.ref);
    if (ocultas.length > 0) {
      params.set("ocultas", ocultas.join(","));
    }
  }
  if (tieneModulo(app, "lod1")) {
    if (estado.edificiosVisibles === false) {
      params.set("edificios", "0");
    }
    if (estado.tema && estado.tema !== "use") {
      params.set("tema", estado.tema);
    }
    if (estado.ambito) {
      params.set("ambito", estado.ambito);
    }
  }
  if (estado.menu === "mediciones" && tieneModulo(app, "mediciones-2d")) {
    params.set("cap", "mediciones");
  }
  // La coma y la barra son válidas en la consulta: sin codificar, el enlace es más corto.
  const query = params.toString().replaceAll("%2C", ",").replaceAll("%2F", "/");
  return `./${app.entrada}?${query}`;
}
