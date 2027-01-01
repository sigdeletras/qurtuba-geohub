import type { Map as MapLibreMap, GeoJSONSource } from "maplibre-gl";
import {
  buscarRecurso,
  resolverReferencia,
  type Catalogo,
  type Dataset,
  type Recurso,
} from "./catalogo-data";
import { estiloDeRecurso } from "./catalogo-presentacion";
import {
  datosEtiquetas,
  FORMAS_PUNTO,
  imagenPunto,
  imagenTrama,
  MAX_PUNTOS_SIN_ZOOM_MINIMO,
  PIXEL_RATIO,
  TAMANO_ETIQUETA,
  TAMANO_PUNTO,
  TRAMAS,
  ZOOM_MINIMO_ETIQUETA,
  ZOOM_MINIMO_FORMA,
  type FormaPunto,
  type Imagen,
  type Trama,
} from "./viewer-catalog-symbols";

export const CATALOGO_PARAM = "catalogo";
const FILL_OPACITY = 0.28;
const LINE_WIDTH = 2;

/**
 * Estilo editable de una capa: colores de relleno y contorno (línea o borde de
 * punto), su opacidad (0–1), forma y radio de los puntos, trama de los polígonos
 * y etiqueta. Lo que no sea explícito usa el valor por defecto.
 */
export type EstiloCapa = {
  relleno: string;
  contorno: string;
  opacidadRelleno?: number;
  opacidadContorno?: number;
  forma?: FormaPunto;
  puntoTamano?: number;
  trama?: Trama;
  /** Atributo con el que etiquetar; `null` o ausente: sin etiqueta. */
  etiquetaCampo?: string | null;
  etiquetaTamano?: number;
};

export type CampoColor = "relleno" | "contorno";

/** Capa del catálogo cargada en el visor. La primera de la lista se dibuja encima. */
export type CapaCatalogo = { ref: string; visible: boolean; estilo: EstiloCapa };

export type ControlEstilo = { campo: CampoColor; etiqueta: string };

const COLOR_HEX = /^#[0-9a-f]{6}$/i;
const COLOR_BORDE_PUNTO = "#ffffff";
const COLOR_BASE = "#0b7a4b";

/** Devuelve el color normalizado a minúsculas o `null` si no es `#rrggbb`. */
export function colorValido(valor: string): string | null {
  return COLOR_HEX.test(valor) ? valor.toLowerCase() : null;
}

/** Propiedades KML/simplestyle (incluidas las extensiones `gx_*`, p. ej. `gx_media_links`) que no son atributos de interés. */
const PROPIEDAD_ESTILO =
  /^(styleUrl|styleHash|styleMapHash|fill|fill-opacity|stroke|stroke-opacity|stroke-width|stroke-linecap|marker-[a-z-]+|icon(-[a-z]+)?|label-[a-z-]+|gx_[a-z_]+)$/i;

export function esPropiedadEstilo(clave: string): boolean {
  return PROPIEDAD_ESTILO.test(clave.trim());
}

/** Estilo del recurso en la tabla de presentación; sin entrada, el color de su dataset. */
export function estiloPorDefecto(dataset: Dataset, recurso: Recurso): EstiloCapa {
  const propio = estiloDeRecurso(`${dataset.id}/${recurso.id}`);
  const color = propio?.color ?? colorValido(dataset.color) ?? COLOR_BASE;
  const punto = tieneGeometria(recurso, "punto");
  const poligono = tieneGeometria(recurso, "poligono");
  const soloPuntos = punto && !poligono && !tieneGeometria(recurso, "linea");
  return {
    relleno: color,
    contorno: soloPuntos ? COLOR_BORDE_PUNTO : color,
    // `circulo` y `solido` son los valores implícitos.
    ...(punto && propio?.forma && propio.forma !== "circulo"
      ? { forma: propio.forma }
      : {}),
    ...(poligono && propio?.trama && propio.trama !== "solido"
      ? { trama: propio.trama }
      : {}),
  };
}

export function cambiarEstilo(
  capas: CapaCatalogo[],
  ref: string,
  cambios: Partial<EstiloCapa>,
): CapaCatalogo[] {
  const validos: Partial<EstiloCapa> = {};
  for (const campo of ["relleno", "contorno"] as const) {
    const valor = cambios[campo];
    const normalizado = valor === undefined ? null : colorValido(valor);
    if (normalizado) validos[campo] = normalizado;
  }
  for (const campo of ["opacidadRelleno", "opacidadContorno"] as const) {
    const valor = cambios[campo];
    if (typeof valor === "number" && Number.isFinite(valor)) {
      validos[campo] = Math.min(1, Math.max(0, valor));
    }
  }
  if (FORMAS_PUNTO.some((f) => f.id === cambios.forma)) validos.forma = cambios.forma;
  if (TRAMAS.some((t) => t.id === cambios.trama)) validos.trama = cambios.trama;
  for (const [campo, rango] of [
    ["puntoTamano", TAMANO_PUNTO],
    ["etiquetaTamano", TAMANO_ETIQUETA],
  ] as const) {
    const valor = cambios[campo];
    if (typeof valor === "number" && Number.isFinite(valor)) {
      validos[campo] = Math.min(rango.max, Math.max(rango.min, Math.round(valor)));
    }
  }
  if (cambios.etiquetaCampo !== undefined) {
    validos.etiquetaCampo = cambios.etiquetaCampo || null;
  }
  if (Object.keys(validos).length === 0) return capas;
  return capas.map((capa) =>
    capa.ref === ref ? { ...capa, estilo: { ...capa.estilo, ...validos } } : capa,
  );
}

export function restablecerEstilo(
  capas: CapaCatalogo[],
  ref: string,
  porDefecto: EstiloCapa,
): CapaCatalogo[] {
  return capas.map((capa) =>
    capa.ref === ref ? { ...capa, estilo: { ...porDefecto } } : capa,
  );
}

/** Atributos con algún valor, sin las propiedades de estilo, para etiquetar. */
export function camposDisponibles(datos: GeoJSON.GeoJSON): string[] {
  if (datos.type !== "FeatureCollection") return [];
  const campos = new Set<string>();
  for (const { properties } of datos.features) {
    for (const [clave, valor] of Object.entries(properties ?? {})) {
      if (valor !== null && valor !== "" && !esPropiedadEstilo(clave)) {
        campos.add(clave);
      }
    }
  }
  return [...campos];
}

/**
 * Opacidad por defecto: el relleno liso de polígonos es translúcido; el resto
 * (incluidas las tramas, que ya dejan huecos) es opaco.
 */
export function opacidadesEstilo(
  recurso: Recurso,
  estilo: EstiloCapa,
): { relleno: number; contorno: number } {
  return {
    relleno:
      estilo.opacidadRelleno ??
      (tieneGeometria(recurso, "poligono") && (estilo.trama ?? "solido") === "solido"
        ? FILL_OPACITY
        : 1),
    contorno: estilo.opacidadContorno ?? 1,
  };
}

/** Color `#rrggbb` con opacidad como `rgb(r g b / a)`; una opacidad 1 devuelve el hex. */
export function colorConOpacidad(color: string, opacidad: number): string {
  const hex = colorValido(color);
  if (!hex || opacidad >= 1) return color;
  const n = Number.parseInt(hex.slice(1), 16);
  const alfa = Math.round(Math.min(1, Math.max(0, opacidad)) * 100) / 100;
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${alfa})`;
}

/** Controles de color que tienen sentido según la geometría del recurso. */
export function controlesEstilo(recurso: Recurso): ControlEstilo[] {
  const poligono = tieneGeometria(recurso, "poligono");
  const linea = tieneGeometria(recurso, "linea");
  const punto = tieneGeometria(recurso, "punto");
  if (poligono) {
    return [
      { campo: "relleno", etiqueta: "Relleno" },
      { campo: "contorno", etiqueta: "Contorno" },
    ];
  }
  if (linea && punto) {
    return [
      { campo: "relleno", etiqueta: "Relleno de puntos" },
      { campo: "contorno", etiqueta: "Línea y borde" },
    ];
  }
  if (linea) return [{ campo: "contorno", etiqueta: "Línea" }];
  return [
    { campo: "relleno", etiqueta: "Relleno" },
    { campo: "contorno", etiqueta: "Borde" },
  ];
}

export type EntradaLeyenda = {
  tipo: "poligono" | "linea" | "punto";
  color: string;
  forma?: FormaPunto;
  trama?: Trama;
  /** Color de contorno o borde cuando difiere del principal (polígonos y puntos). */
  contorno?: string;
  etiqueta: string;
};

// ---- Estado puro -----------------------------------------------------------

export function parsearReferencias(search: string): string[] {
  const valor = new URLSearchParams(search).get(CATALOGO_PARAM) ?? "";
  const vistas = new Set<string>();
  for (const parte of valor.split(",")) {
    const ref = parte.trim();
    if (/^[^/\s]+\/[^/\s]+$/.test(ref)) vistas.add(resolverReferencia(ref));
  }
  return [...vistas];
}

export function serializarReferencias(capas: CapaCatalogo[]): string {
  return capas.map((capa) => capa.ref).join(",");
}

export function agregarCapa(
  capas: CapaCatalogo[],
  ref: string,
  estilo: EstiloCapa = { relleno: COLOR_BASE, contorno: COLOR_BASE },
): CapaCatalogo[] {
  if (capas.some((capa) => capa.ref === ref)) return capas;
  return [{ ref, visible: true, estilo: { ...estilo } }, ...capas];
}

export function quitarCapa(capas: CapaCatalogo[], ref: string): CapaCatalogo[] {
  return capas.filter((capa) => capa.ref !== ref);
}

export function alternarCapa(capas: CapaCatalogo[], ref: string): CapaCatalogo[] {
  return capas.map((capa) =>
    capa.ref === ref ? { ...capa, visible: !capa.visible } : capa,
  );
}

/** Coloca la capa en `indiceDestino` (se limita a los extremos de la lista). */
export function colocarCapa(
  capas: CapaCatalogo[],
  ref: string,
  indiceDestino: number,
): CapaCatalogo[] {
  const indice = capas.findIndex((capa) => capa.ref === ref);
  if (indice < 0) return capas;
  const destino = Math.min(Math.max(Math.trunc(indiceDestino), 0), capas.length - 1);
  if (destino === indice) return capas;
  const copia = [...capas];
  const [capa] = copia.splice(indice, 1);
  copia.splice(destino, 0, capa as CapaCatalogo);
  return copia;
}

/** `arriba` acerca la capa al principio de la lista (se dibuja encima). */
export function moverCapa(
  capas: CapaCatalogo[],
  ref: string,
  direccion: "arriba" | "abajo",
): CapaCatalogo[] {
  const indice = capas.findIndex((capa) => capa.ref === ref);
  const destino = direccion === "arriba" ? indice - 1 : indice + 1;
  if (indice < 0 || destino < 0 || destino >= capas.length) return capas;
  return colocarCapa(capas, ref, destino);
}

export function atribucionesCatalogo(
  catalogo: Catalogo,
  capas: CapaCatalogo[],
): string[] {
  const atribuciones = new Set<string>();
  for (const capa of capas) {
    if (!capa.visible) continue;
    const encontrado = buscarRecurso(catalogo, capa.ref);
    if (encontrado) {
      atribuciones.add(
        `${encontrado.dataset.atribucion} (${encontrado.dataset.licencia.id})`,
      );
    }
  }
  return [...atribuciones];
}

export function esCapaPuntosMasiva(recurso: Recurso): boolean {
  return (
    recurso.entidades > MAX_PUNTOS_SIN_ZOOM_MINIMO && tieneGeometria(recurso, "punto")
  );
}

export function tieneGeometria(
  recurso: Recurso,
  tipo: EntradaLeyenda["tipo"],
): boolean {
  const patron = { poligono: "Polygon", linea: "LineString", punto: "Point" }[tipo];
  return recurso.geometria.some((geometria) => geometria.includes(patron));
}

/** Muestras de la leyenda de la capa: una por tipo de geometría, con el color actual. */
export function leyendaRecurso(
  dataset: Dataset,
  recurso: Recurso,
  estilo: EstiloCapa = estiloPorDefecto(dataset, recurso),
): EntradaLeyenda[] {
  const leyenda: EntradaLeyenda[] = [];
  const etiqueta = recurso.nombre;
  if (tieneGeometria(recurso, "poligono")) {
    leyenda.push({
      tipo: "poligono",
      color: estilo.relleno,
      contorno: estilo.contorno,
      etiqueta,
      ...(estilo.trama && estilo.trama !== "solido" ? { trama: estilo.trama } : {}),
    });
  }
  if (tieneGeometria(recurso, "linea")) {
    leyenda.push({ tipo: "linea", color: estilo.contorno, etiqueta });
  }
  if (tieneGeometria(recurso, "punto")) {
    leyenda.push({
      tipo: "punto",
      color: estilo.relleno,
      contorno: estilo.contorno,
      etiqueta,
      ...(estilo.forma && estilo.forma !== "circulo" ? { forma: estilo.forma } : {}),
    });
  }
  return leyenda;
}

export function limitesUnion(
  recursos: Recurso[],
): [[number, number], [number, number]] | null {
  if (recursos.length === 0) return null;
  const bbox = recursos.reduce<[number, number, number, number]>(
    (acc, recurso) => [
      Math.min(acc[0], recurso.bbox[0]),
      Math.min(acc[1], recurso.bbox[1]),
      Math.max(acc[2], recurso.bbox[2]),
      Math.max(acc[3], recurso.bbox[3]),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  return [
    [bbox[0], bbox[1]],
    [bbox[2], bbox[3]],
  ];
}

// ---- Sincronización con MapLibre ------------------------------------------

export type MapaCatalogo = Pick<
  MapLibreMap,
  | "addSource"
  | "addLayer"
  | "getSource"
  | "getLayer"
  | "removeLayer"
  | "removeSource"
  | "moveLayer"
  | "setLayoutProperty"
  | "setPaintProperty"
  | "addImage"
  | "updateImage"
  | "removeImage"
  | "hasImage"
  | "triggerRepaint"
  | "setLayerZoomRange"
  | "fitBounds"
  | "getPitch"
  | "getBearing"
  | "once"
>;

/** Capas MapLibre del resalte de una entidad (de abajo arriba); se mantienen sobre las del catálogo. */
export const IDS_CAPAS_RESALTE = [
  "catalogo-resalte:fill",
  "catalogo-resalte:halo",
  "catalogo-resalte:line",
  "catalogo-resalte:circle",
] as const;

/** Datos de una capa: sin pedir, pidiéndose, con error o en memoria. */
export type EstadoDescarga = "pendiente" | "cargando" | "fallida" | "lista";

export type GestorCapasCatalogo = {
  capas: () => CapaCatalogo[];
  /** GeoJSON en caché de una capa de la lista. */
  datos: (ref: string) => GeoJSON.GeoJSON | undefined;
  estadoDescarga: (ref: string) => EstadoDescarga;
  /** Hay una petición de «Cargar capa» en curso para la referencia. */
  estaCargando: (ref: string) => boolean;
  /** La descarga falló y apagó la capa, sin que nadie la haya tocado después. */
  apagadaPorFallo: (ref: string) => boolean;
  /** Descarga la capa y, si va bien, la añade visible encima. */
  cargar: (ref: string, opciones?: { encuadrar?: boolean }) => Promise<boolean>;
  /**
   * Añade todas las capas a la lista a la vez y descarga solo las visibles.
   * Devuelve, sin anunciar nada, las referencias cuya descarga ha fallado.
   */
  cargarVarias: (
    refs: string[],
    opciones?: { encuadrar?: boolean; ocultas?: readonly string[] },
  ) => Promise<string[]>;
  /** Datos de una capa de la lista, pidiéndolos si faltan; no la hace visible. */
  obtenerDatos: (ref: string) => Promise<GeoJSON.GeoJSON | undefined>;
  quitar: (ref: string) => void;
  alternar: (ref: string) => void;
  mover: (ref: string, direccion: "arriba" | "abajo") => void;
  colocar: (ref: string, indiceDestino: number) => void;
  cambiarEstilo: (ref: string, cambios: Partial<EstiloCapa>) => void;
  restablecerEstilo: (ref: string) => void;
  estiloPredeterminado: (ref: string) => EstiloCapa | null;
  /** Atributos disponibles para etiquetar una capa cargada. */
  campos: (ref: string) => string[];
  /** Ids de capas MapLibre visibles de una capa del catálogo. */
  idsCapasMapa: () => string[];
  encuadrar: (ref: string) => void;
  /** Encuadra la unión de los límites del índice; no necesita los datos. */
  encuadrarVarias: (refs: readonly string[]) => void;
};

type HooksGestor = {
  onChange: (capas: CapaCatalogo[]) => void;
  onMensaje: (mensaje: string) => void;
  obtenerGeoJson?: (url: string) => Promise<GeoJSON.GeoJSON>;
};

/** Capas de geometría (consultables) y de etiquetas, de abajo arriba. */
const sufijosGeometria = ["fill", "line", "circle", "icono"] as const;
const sufijosEtiqueta = ["etiqueta-linea", "etiqueta"] as const;
const sufijos = [...sufijosGeometria, ...sufijosEtiqueta] as const;
/** Extrae la referencia `dataset/recurso` del id de una capa MapLibre del catálogo. */
export function refDeIdCapa(id: string): string | null {
  const m = /^catalogo:(.+):(fill|line|circle|icono)$/.exec(id);
  return m ? (m[1] as string) : null;
}
const idFuente = (ref: string): string => `catalogo:${ref}`;
const idCapa = (ref: string, sufijo: (typeof sufijos)[number]): string =>
  `catalogo:${ref}:${sufijo}`;
const idFuenteEtiquetas = (ref: string): string => `catalogo:${ref}:etiquetas`;
const idTrama = (ref: string): string => `catalogo-trama:${ref}`;
/** El tamaño forma parte del id: cambiarlo bajo el mismo id corrompe el atlas. */
const idIcono = (ref: string, lado: number): string => `catalogo-icono:${ref}:${lado}`;

const FILTRO_PUNTOS = [
  "in",
  ["geometry-type"],
  ["literal", ["Point", "MultiPoint"]],
] as ["in", ["geometry-type"], ["literal", string[]]];
const PINTURA_ETIQUETA = {
  "text-color": "#16201c",
  "text-halo-color": "#ffffff",
  "text-halo-width": 1.5,
};

async function descargarGeoJson(url: string): Promise<GeoJSON.GeoJSON> {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  return (await respuesta.json()) as GeoJSON.GeoJSON;
}

/**
 * MapLibre lanza «Style is not done loading» si el estilo aún no está cargado.
 * `isStyleLoaded()` no sirve: es falso también mientras cargan teselas.
 */
async function reintentarHastaEstiloListo(
  map: Pick<MapaCatalogo, "once">,
  accion: () => void,
): Promise<void> {
  for (;;) {
    try {
      accion();
      return;
    } catch (error) {
      if (!/not done loading/i.test(String(error))) throw error;
      await new Promise<void>((resolver) => {
        map.once("style.load", () => resolver());
      });
    }
  }
}

export function crearGestorCapasCatalogo(
  map: MapaCatalogo,
  catalogo: Catalogo,
  hooks: HooksGestor,
): GestorCapasCatalogo {
  let capas: CapaCatalogo[] = [];
  /** Peticiones de «Cargar capa» en curso. */
  const cargando = new Set<string>();
  /** Una sola descarga en curso por referencia, compartida por quien la pida. */
  const descargas = new Map<string, Promise<GeoJSON.GeoJSON>>();
  const fallidas = new Set<string>();
  const apagadasPorFallo = new Set<string>();
  /** Descargas de la apertura: ni éxito ni fallo se anuncian uno a uno. */
  const silenciosas = new Set<string>();
  let agrupando = false;
  /** Capas activadas sin datos: se anuncian al dibujarse. */
  const porAnunciar = new Set<string>();
  const cache = new Map<string, GeoJSON.GeoJSON>();
  const cacheCampos = new Map<string, string[]>();
  /** Lado de cada imagen registrada: `updateImage` exige el mismo tamaño. */
  const imagenes = new Map<string, number>();
  /**
   * Imágenes de icono de cada capa, la última en uso al final. Las de otros
   * tamaños se conservan: las teselas aún pueden pedirlas mientras se redibujan.
   */
  const iconos = new Map<string, string[]>();
  /** Campo con el que se generó la fuente de etiquetas de cada capa. */
  const etiquetadas = new Map<string, string>();
  /** Tamaño y separación aplicados: evita recolocar etiquetas al cambiar solo colores. */
  const maquetadas = new Map<string, string>();
  const obtener = hooks.obtenerGeoJson ?? descargarGeoJson;
  const conEstiloListo = (accion: () => void): Promise<void> =>
    reintentarHastaEstiloListo(map, accion);

  const cambiar = (nuevas: CapaCatalogo[]): void => {
    capas = nuevas;
    hooks.onChange(capas);
  };

  const ordenarEnMapa = (): void => {
    // Primero las geometrías y después las etiquetas, para que ninguna las tape.
    for (const grupo of [sufijosGeometria, sufijosEtiqueta]) {
      for (let i = capas.length - 1; i >= 0; i -= 1) {
        const ref = (capas[i] as CapaCatalogo).ref;
        for (const sufijo of grupo) {
          const id = idCapa(ref, sufijo);
          if (map.getLayer(id)) map.moveLayer(id);
        }
      }
    }
    for (const id of IDS_CAPAS_RESALTE) {
      if (map.getLayer(id)) map.moveLayer(id);
    }
  };

  const anadirCirculo = (
    ref: string,
    estilo: EstiloCapa,
    opacidad: { relleno: number; contorno: number },
  ): void => {
    map.addLayer({
      id: idCapa(ref, "circle"),
      type: "circle",
      source: idFuente(ref),
      filter: FILTRO_PUNTOS,
      paint: {
        "circle-color": estilo.relleno,
        "circle-radius": estilo.puntoTamano ?? TAMANO_PUNTO.defecto,
        "circle-stroke-color": estilo.contorno,
        "circle-stroke-width": 1.5,
        "circle-opacity": opacidad.relleno,
        "circle-stroke-opacity": opacidad.contorno,
      },
    });
  };

  const anadirAlMapa = (
    ref: string,
    recurso: Recurso,
    datos: GeoJSON.GeoJSON,
    estilo: EstiloCapa,
  ): void => {
    const opacidad = opacidadesEstilo(recurso, estilo);
    if (map.getSource(idFuente(ref))) {
      (map.getSource(idFuente(ref)) as GeoJSONSource).setData(datos);
      return;
    }
    map.addSource(idFuente(ref), { type: "geojson", data: datos });
    if (tieneGeometria(recurso, "poligono")) {
      map.addLayer({
        id: idCapa(ref, "fill"),
        type: "fill",
        source: idFuente(ref),
        filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]],
        paint: { "fill-color": estilo.relleno, "fill-opacity": opacidad.relleno },
      });
    }
    if (tieneGeometria(recurso, "poligono") || tieneGeometria(recurso, "linea")) {
      map.addLayer({
        id: idCapa(ref, "line"),
        type: "line",
        source: idFuente(ref),
        filter: [
          "in",
          ["geometry-type"],
          ["literal", ["Polygon", "MultiPolygon", "LineString", "MultiLineString"]],
        ],
        paint: {
          "line-color": estilo.contorno,
          "line-width": LINE_WIDTH,
          "line-opacity": opacidad.contorno,
        },
      });
    }
    if (tieneGeometria(recurso, "punto")) anadirCirculo(ref, estilo, opacidad);
  };

  const pintarEstilo = (ref: string, estilo: EstiloCapa): void => {
    const recurso = buscarRecurso(catalogo, ref)?.recurso;
    if (!recurso) return;
    const opacidad = opacidadesEstilo(recurso, estilo);
    const pintura: [(typeof sufijos)[number], string, string | number][] = [
      ["fill", "fill-color", estilo.relleno],
      ["fill", "fill-opacity", opacidad.relleno],
      ["line", "line-color", estilo.contorno],
      ["line", "line-opacity", opacidad.contorno],
      ["circle", "circle-color", estilo.relleno],
      ["circle", "circle-opacity", opacidad.relleno],
      ["circle", "circle-stroke-color", estilo.contorno],
      ["circle", "circle-stroke-opacity", opacidad.contorno],
      ["circle", "circle-radius", estilo.puntoTamano ?? TAMANO_PUNTO.defecto],
    ];
    for (const [sufijo, propiedad, valor] of pintura) {
      const id = idCapa(ref, sufijo);
      if (map.getLayer(id)) map.setPaintProperty(id, propiedad, valor);
    }
  };

  const registrarImagen = (id: string, imagen: Imagen): void => {
    if (map.hasImage(id)) {
      if (imagenes.get(id) === imagen.width) {
        map.updateImage(id, imagen);
        // `updateImage` no repinta por sí solo.
        map.triggerRepaint();
        return;
      }
      map.removeImage(id);
    }
    map.addImage(id, imagen, { pixelRatio: PIXEL_RATIO });
    imagenes.set(id, imagen.width);
  };

  const eliminarImagen = (id: string): void => {
    if (!imagenes.delete(id)) return;
    if (map.hasImage(id)) map.removeImage(id);
  };

  const eliminarIcono = (ref: string): void => {
    for (const id of iconos.get(ref) ?? []) eliminarImagen(id);
    iconos.delete(ref);
  };

  const eliminarCapa = (ref: string, sufijo: (typeof sufijos)[number]): void => {
    const id = idCapa(ref, sufijo);
    if (map.getLayer(id)) map.removeLayer(id);
  };

  const eliminarEtiquetas = (ref: string): void => {
    for (const sufijo of sufijosEtiqueta) eliminarCapa(ref, sufijo);
    if (map.getSource(idFuenteEtiquetas(ref))) {
      map.removeSource(idFuenteEtiquetas(ref));
    }
    etiquetadas.delete(ref);
    maquetadas.delete(ref);
  };

  const aplicarTrama = (ref: string, estilo: EstiloCapa): void => {
    const id = idCapa(ref, "fill");
    if (!map.getLayer(id)) return;
    if (estilo.trama && estilo.trama !== "solido") {
      registrarImagen(idTrama(ref), imagenTrama(estilo.trama, estilo.relleno));
      map.setPaintProperty(id, "fill-pattern", idTrama(ref));
    } else if (imagenes.has(idTrama(ref))) {
      map.setPaintProperty(id, "fill-pattern", undefined);
      eliminarImagen(idTrama(ref));
    }
  };

  /** Los puntos usan la capa `circle` o, con otra forma, una de iconos. */
  const aplicarForma = (ref: string, recurso: Recurso, estilo: EstiloCapa): boolean => {
    if (!tieneGeometria(recurso, "punto")) return false;
    const opacidad = opacidadesEstilo(recurso, estilo);
    const forma = estilo.forma ?? "circulo";
    const masiva = esCapaPuntosMasiva(recurso);
    if (forma === "circulo") {
      eliminarCapa(ref, "icono");
      eliminarIcono(ref);
      if (map.getLayer(idCapa(ref, "circle"))) {
        if (masiva) map.setLayerZoomRange(idCapa(ref, "circle"), 0, 24);
        return false;
      }
      anadirCirculo(ref, estilo, opacidad);
      return true;
    }
    const imagen = imagenPunto({
      forma,
      radio: estilo.puntoTamano ?? TAMANO_PUNTO.defecto,
      relleno: estilo.relleno,
      contorno: estilo.contorno,
      opacidadRelleno: opacidad.relleno,
      opacidadContorno: opacidad.contorno,
    });
    const icono = idIcono(ref, imagen.width);
    const usadas = iconos.get(ref) ?? [];
    const anterior = usadas.at(-1);
    registrarImagen(icono, imagen);
    iconos.set(ref, [...usadas.filter((id) => id !== icono), icono]);
    if (anterior !== icono && map.getLayer(idCapa(ref, "icono"))) {
      map.setLayoutProperty(idCapa(ref, "icono"), "icon-image", icono);
    }
    // En capas masivas el círculo se conserva a zoom bajo.
    if (masiva) {
      map.setLayerZoomRange(idCapa(ref, "circle"), 0, ZOOM_MINIMO_FORMA);
    } else {
      eliminarCapa(ref, "circle");
    }
    if (map.getLayer(idCapa(ref, "icono"))) return false;
    map.addLayer({
      id: idCapa(ref, "icono"),
      type: "symbol",
      source: idFuente(ref),
      filter: FILTRO_PUNTOS,
      layout: {
        "icon-image": icono,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    });
    if (masiva) {
      map.setLayerZoomRange(idCapa(ref, "icono"), ZOOM_MINIMO_FORMA, 24);
    }
    return true;
  };

  const aplicarEtiquetas = (ref: string, estilo: EstiloCapa): boolean => {
    const campo = estilo.etiquetaCampo;
    const datos = cache.get(ref);
    if (!campo || !datos) {
      eliminarEtiquetas(ref);
      return false;
    }
    const tamano = estilo.etiquetaTamano ?? TAMANO_ETIQUETA.defecto;
    // Separación bajo el punto, en «em», para no tapar el símbolo.
    const radio = estilo.puntoTamano ?? TAMANO_PUNTO.defecto;
    // Triángulo y rombo sobresalen más que el círculo del mismo radio.
    const alcance = (estilo.forma ?? "circulo") === "circulo" ? radio : radio * 1.3;
    const bajo = (alcance + 3) / tamano;
    const desplazamiento = [
      "match",
      ["get", "_tipo"],
      "punto",
      ["literal", [0, bajo]],
      ["literal", [0, 0]],
    ];
    const maqueta = `${tamano}/${bajo}`;
    const recolocar = maquetadas.get(ref) !== maqueta;
    maquetadas.set(ref, maqueta);
    const nueva = !map.getSource(idFuenteEtiquetas(ref));
    if (etiquetadas.get(ref) !== campo) {
      const etiquetas = datosEtiquetas(datos, campo);
      if (nueva) {
        // Trazado más simplificado que el dibujado: el texto no cabe en los
        // quiebros de líneas muy sinuosas.
        map.addSource(idFuenteEtiquetas(ref), {
          type: "geojson",
          data: etiquetas,
          tolerance: 4,
        });
      } else {
        (map.getSource(idFuenteEtiquetas(ref)) as GeoJSONSource).setData(etiquetas);
      }
      etiquetadas.set(ref, campo);
    }
    if (nueva) {
      map.addLayer({
        id: idCapa(ref, "etiqueta-linea"),
        type: "symbol",
        source: idFuenteEtiquetas(ref),
        filter: ["==", ["get", "_tipo"], "linea"],
        layout: {
          "symbol-placement": "line",
          "text-max-angle": 60,
          "text-field": ["get", "_etiqueta"],
          "text-font": ["sans-serif"],
          "text-size": tamano,
        },
        paint: PINTURA_ETIQUETA,
      });
      map.addLayer({
        id: idCapa(ref, "etiqueta"),
        type: "symbol",
        source: idFuenteEtiquetas(ref),
        filter: ["!=", ["get", "_tipo"], "linea"],
        layout: {
          "text-field": ["get", "_etiqueta"],
          "text-font": ["sans-serif"],
          "text-size": tamano,
          "text-anchor": ["match", ["get", "_tipo"], "punto", "top", "center"],
          "text-offset": desplazamiento as unknown as [number, number],
        },
        paint: PINTURA_ETIQUETA,
      });
      const recurso = buscarRecurso(catalogo, ref)?.recurso;
      if (recurso && esCapaPuntosMasiva(recurso)) {
        for (const sufijo of sufijosEtiqueta) {
          map.setLayerZoomRange(idCapa(ref, sufijo), ZOOM_MINIMO_ETIQUETA, 24);
        }
      }
      return true;
    }
    if (!recolocar) return false;
    for (const sufijo of sufijosEtiqueta) {
      map.setLayoutProperty(idCapa(ref, sufijo), "text-size", tamano);
    }
    map.setLayoutProperty(idCapa(ref, "etiqueta"), "text-offset", desplazamiento);
    return false;
  };

  const aplicarEstilo = (ref: string, estilo: EstiloCapa, visible: boolean): void => {
    const recurso = buscarRecurso(catalogo, ref)?.recurso;
    // Sin datos no hay fuente: el estilo se guarda y se aplica al dibujar.
    if (!recurso || !map.getSource(idFuente(ref))) return;
    pintarEstilo(ref, estilo);
    aplicarTrama(ref, estilo);
    const formaNueva = aplicarForma(ref, recurso, estilo);
    const etiquetasNuevas = aplicarEtiquetas(ref, estilo);
    if (!formaNueva && !etiquetasNuevas) return;
    if (!visible) {
      for (const sufijo of sufijos) {
        const id = idCapa(ref, sufijo);
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      }
    }
    ordenarEnMapa();
  };

  const quitarDelMapa = (ref: string): void => {
    eliminarEtiquetas(ref);
    for (const sufijo of sufijos) {
      const id = idCapa(ref, sufijo);
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource(idFuente(ref))) map.removeSource(idFuente(ref));
    eliminarImagen(idTrama(ref));
    eliminarIcono(ref);
  };

  const fijarVisibilidad = (ref: string, visible: boolean): void => {
    for (const sufijo of sufijos) {
      const id = idCapa(ref, sufijo);
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
      }
    }
  };

  const encuadrarRecursos = (recursos: Recurso[]): void => {
    const limites = limitesUnion(recursos);
    // fitBounds reinicia la inclinación y el giro: se conservan los actuales para no
    // perder la vista 3D al centrar en una capa.
    if (limites)
      map.fitBounds(limites, {
        padding: 60,
        maxZoom: 17,
        duration: 0,
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
  };

  const nombreDe = (ref: string): string =>
    buscarRecurso(catalogo, ref)?.recurso.nombre ?? ref;

  /** La capa de la lista queda apagada, con aviso y sin promesa que impida reintentar. */
  const fallar = (ref: string): void => {
    porAnunciar.delete(ref);
    const capa = capas.find((item) => item.ref === ref);
    if (!capa) return;
    fallidas.add(ref);
    if (capa.visible) {
      apagadasPorFallo.add(ref);
      fijarVisibilidad(ref, false);
      capas = alternarCapa(capas, ref);
    }
    if (!silenciosas.has(ref)) {
      hooks.onMensaje(
        `No se pudo cargar el recurso «${nombreDe(ref)}». Actívalo para reintentar.`,
      );
    }
  };

  const descargar = (ref: string, recurso: Recurso): Promise<GeoJSON.GeoJSON> => {
    const enCache = cache.get(ref);
    if (enCache) return Promise.resolve(enCache);
    const enCurso = descargas.get(ref);
    if (enCurso) return enCurso;
    const peticion = new Promise<GeoJSON.GeoJSON>((resolver) => {
      resolver(obtener(`./${recurso.archivo}`));
    }).then(
      (datos) => {
        cache.set(ref, datos);
        descargas.delete(ref);
        hooks.onChange(capas);
        return datos;
      },
      (error: unknown) => {
        console.error("No se pudo cargar la capa del catálogo.", error);
        descargas.delete(ref);
        fallar(ref);
        hooks.onChange(capas);
        throw error;
      },
    );
    descargas.set(ref, peticion);
    // Al abrir varias, un solo repintado muestra todas las que están cargando.
    if (!agrupando) hooks.onChange(capas);
    return peticion;
  };

  /** Dibuja, con su estado actual, una capa que siga en la lista y visible. */
  const dibujar = (ref: string, recurso: Recurso, datos: GeoJSON.GeoJSON): void => {
    const capa = capas.find((item) => item.ref === ref);
    if (!capa?.visible) return;
    if (map.getSource(idFuente(ref))) {
      fijarVisibilidad(ref, true);
      return;
    }
    anadirAlMapa(ref, recurso, datos, capa.estilo);
    aplicarEstilo(ref, capa.estilo, true);
    ordenarEnMapa();
    if (porAnunciar.delete(ref)) hooks.onMensaje(`Recurso cargado: ${recurso.nombre}.`);
  };

  const mostrar = async (ref: string): Promise<void> => {
    const recurso = buscarRecurso(catalogo, ref)?.recurso;
    if (!recurso) return;
    fallidas.delete(ref);
    let datos: GeoJSON.GeoJSON;
    try {
      datos = await descargar(ref, recurso);
    } catch {
      return; // `descargar` ya lo ha reflejado.
    }
    try {
      await conEstiloListo(() => dibujar(ref, recurso, datos));
    } catch (error) {
      console.error("No se pudo dibujar la capa del catálogo.", error);
      quitarDelMapa(ref);
      fallar(ref);
      hooks.onChange(capas);
    }
  };

  const olvidar = (ref: string): void => {
    for (const marcas of [fallidas, apagadasPorFallo, silenciosas, porAnunciar]) {
      marcas.delete(ref);
    }
  };

  const recursosDe = (refs: readonly string[]): Recurso[] =>
    refs
      .map((ref) => buscarRecurso(catalogo, ref)?.recurso)
      .filter((recurso): recurso is Recurso => Boolean(recurso));

  const gestor: GestorCapasCatalogo = {
    capas: () => capas,
    datos: (ref) =>
      capas.some((capa) => capa.ref === ref) ? cache.get(ref) : undefined,
    estadoDescarga: (ref) =>
      descargas.has(ref)
        ? "cargando"
        : fallidas.has(ref)
          ? "fallida"
          : cache.has(ref)
            ? "lista"
            : "pendiente",
    estaCargando: (ref) => cargando.has(ref),
    apagadaPorFallo: (ref) => apagadasPorFallo.has(ref),

    async cargar(ref, opciones = {}) {
      const encontrado = buscarRecurso(catalogo, ref);
      if (!encontrado) {
        hooks.onMensaje("El recurso del catálogo solicitado no existe.");
        return false;
      }
      if (capas.some((capa) => capa.ref === ref) || cargando.has(ref)) return false;
      const { dataset, recurso } = encontrado;
      cargando.add(ref);
      hooks.onChange(capas);
      try {
        const datos = await descargar(ref, recurso);
        const estilo = estiloPorDefecto(dataset, recurso);
        await conEstiloListo(() => {
          anadirAlMapa(ref, recurso, datos, estilo);
          aplicarEstilo(ref, estilo, true);
        });
        cambiar(agregarCapa(capas, ref, estilo));
        ordenarEnMapa();
        if (opciones.encuadrar !== false) encuadrarRecursos([recurso]);
        hooks.onMensaje(`Recurso cargado: ${recurso.nombre}.`);
        return true;
      } catch (error) {
        console.error("No se pudo añadir la capa del catálogo.", error);
        quitarDelMapa(ref);
        hooks.onMensaje(
          `No se pudo cargar el recurso «${recurso.nombre}». Inténtalo de nuevo.`,
        );
        return false;
      } finally {
        cargando.delete(ref);
        hooks.onChange(capas);
      }
    },

    async cargarVarias(refs, opciones = {}) {
      const nuevas: CapaCatalogo[] = [];
      for (const ref of new Set(refs)) {
        const encontrado = buscarRecurso(catalogo, ref);
        if (!encontrado || capas.some((capa) => capa.ref === ref)) continue;
        nuevas.push({
          ref,
          visible: !opciones.ocultas?.includes(ref),
          estilo: estiloPorDefecto(encontrado.dataset, encontrado.recurso),
        });
      }
      const visibles = nuevas.filter((capa) => capa.visible).map((capa) => capa.ref);
      for (const ref of visibles) silenciosas.add(ref);
      capas = [...capas, ...nuevas];
      agrupando = true;
      const descargando = Promise.all(visibles.map(mostrar));
      agrupando = false;
      hooks.onChange(capas);
      if (opciones.encuadrar !== false) {
        encuadrarRecursos(
          recursosDe(visibles.length ? visibles : nuevas.map((capa) => capa.ref)),
        );
      }
      await descargando;
      for (const ref of visibles) silenciosas.delete(ref);
      return visibles.filter((ref) => fallidas.has(ref));
    },

    async obtenerDatos(ref) {
      const recurso = buscarRecurso(catalogo, ref)?.recurso;
      if (!recurso || !capas.some((capa) => capa.ref === ref)) return undefined;
      // Pedir la tabla es una acción de la persona: su fallo se anuncia.
      silenciosas.delete(ref);
      if (!cache.has(ref)) {
        fallidas.delete(ref);
        try {
          await descargar(ref, recurso);
        } catch {
          return undefined;
        }
      }
      return gestor.datos(ref);
    },

    quitar(ref) {
      if (!capas.some((capa) => capa.ref === ref)) return;
      quitarDelMapa(ref);
      olvidar(ref);
      cambiar(quitarCapa(capas, ref));
      hooks.onMensaje("Recurso del catálogo retirado.");
    },

    alternar(ref) {
      const nuevas = alternarCapa(capas, ref);
      const capa = nuevas.find((item) => item.ref === ref);
      if (!capa) return;
      capas = nuevas;
      apagadasPorFallo.delete(ref);
      silenciosas.delete(ref);
      let mensaje = capa.visible ? "Recurso visible." : "Recurso oculto.";
      if (!capa.visible) {
        porAnunciar.delete(ref);
        fijarVisibilidad(ref, false);
      } else if (map.getSource(idFuente(ref))) {
        fijarVisibilidad(ref, true);
      } else {
        if (!cache.has(ref)) {
          porAnunciar.add(ref);
          mensaje = `Cargando el recurso «${nombreDe(ref)}»…`;
        }
        void mostrar(ref);
      }
      cambiar(capas);
      hooks.onMensaje(mensaje);
    },

    mover(ref, direccion) {
      const nuevas = moverCapa(capas, ref, direccion);
      if (nuevas === capas) return;
      cambiar(nuevas);
      ordenarEnMapa();
      hooks.onMensaje(
        direccion === "arriba"
          ? "Recurso movido hacia arriba."
          : "Recurso movido hacia abajo.",
      );
    },

    colocar(ref, indiceDestino) {
      const nuevas = colocarCapa(capas, ref, indiceDestino);
      if (nuevas === capas) return;
      cambiar(nuevas);
      ordenarEnMapa();
    },

    cambiarEstilo(ref, cambios) {
      const nuevas = cambiarEstilo(capas, ref, cambios);
      if (nuevas === capas) return;
      const capa = nuevas.find((item) => item.ref === ref);
      if (!capa) return;
      aplicarEstilo(ref, capa.estilo, capa.visible);
      cambiar(nuevas);
    },

    restablecerEstilo(ref) {
      const porDefecto = gestor.estiloPredeterminado(ref);
      const actual = capas.find((capa) => capa.ref === ref);
      if (!porDefecto || !actual) return;
      cambiar(restablecerEstilo(capas, ref, porDefecto));
      aplicarEstilo(ref, porDefecto, actual.visible);
      hooks.onMensaje("Simbología del recurso restablecida.");
    },

    campos(ref) {
      const datos = gestor.datos(ref);
      if (!datos) return [];
      let campos = cacheCampos.get(ref);
      if (!campos) {
        campos = camposDisponibles(datos);
        cacheCampos.set(ref, campos);
      }
      return campos;
    },

    estiloPredeterminado(ref) {
      const encontrado = buscarRecurso(catalogo, ref);
      return encontrado
        ? estiloPorDefecto(encontrado.dataset, encontrado.recurso)
        : null;
    },

    idsCapasMapa() {
      return capas
        .filter((capa) => capa.visible)
        .flatMap((capa) => sufijosGeometria.map((sufijo) => idCapa(capa.ref, sufijo)))
        .filter((id) => Boolean(map.getLayer(id)));
    },

    encuadrar(ref) {
      encuadrarRecursos(recursosDe([ref]));
    },

    encuadrarVarias(refs) {
      encuadrarRecursos(recursosDe(refs));
    },
  };

  return gestor;
}
