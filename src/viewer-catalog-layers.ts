import type { Map as MapLibreMap, GeoJSONSource } from "maplibre-gl";
import {
  buscarRecurso,
  type Catalogo,
  type Dataset,
  type Recurso,
} from "./catalogo-data";

export const CATALOGO_PARAM = "catalogo";
const FILL_OPACITY = 0.28;
const LINE_WIDTH = 2;
const CIRCLE_RADIUS = 5;

/**
 * Estilo editable de una capa: colores de relleno y contorno (línea o borde de
 * punto) y su opacidad (0–1). Sin opacidad explícita se usa la de por defecto.
 */
export type EstiloCapa = {
  relleno: string;
  contorno: string;
  opacidadRelleno?: number;
  opacidadContorno?: number;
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

export function estiloPorDefecto(dataset: Dataset, recurso: Recurso): EstiloCapa {
  const color = colorValido(dataset.color) ?? COLOR_BASE;
  const soloPuntos =
    tieneGeometria(recurso, "punto") &&
    !tieneGeometria(recurso, "poligono") &&
    !tieneGeometria(recurso, "linea");
  return { relleno: color, contorno: soloPuntos ? COLOR_BORDE_PUNTO : color };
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

/** Opacidad por defecto: el relleno de polígonos es translúcido; el resto, opaco. */
export function opacidadesEstilo(
  recurso: Recurso,
  estilo: EstiloCapa,
): { relleno: number; contorno: number } {
  return {
    relleno:
      estilo.opacidadRelleno ??
      (tieneGeometria(recurso, "poligono") ? FILL_OPACITY : 1),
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
    if (/^[^/\s]+\/[^/\s]+$/.test(ref)) vistas.add(ref);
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

/**
 * Inserta una capa de un enlace respetando su orden: delante de la primera capa
 * ya presente que vaya después en `orden`. Las demás no se mueven, así que se
 * conserva lo que el usuario haya reordenado o añadido mientras cargaban.
 */
export function insertarSegunOrden<T extends { ref: string }>(
  capas: readonly T[],
  capa: T,
  orden: readonly string[],
): T[] {
  const posicion = orden.indexOf(capa.ref);
  const siguiente = capas.findIndex((otra) => orden.indexOf(otra.ref) > posicion);
  const copia = [...capas];
  copia.splice(siguiente < 0 ? copia.length : siguiente, 0, capa);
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

export type GestorCapasCatalogo = {
  capas: () => CapaCatalogo[];
  /** GeoJSON en caché de una capa cargada. */
  datos: (ref: string) => GeoJSON.GeoJSON | undefined;
  estaCargando: (ref: string) => boolean;
  cargar: (
    ref: string,
    opciones?: { encuadrar?: boolean; visible?: boolean; orden?: readonly string[] },
  ) => Promise<boolean>;
  cargarVarias: (
    refs: string[],
    opciones?: { encuadrar?: boolean; ocultas?: readonly string[] },
  ) => Promise<void>;
  quitar: (ref: string) => void;
  alternar: (ref: string) => void;
  mover: (ref: string, direccion: "arriba" | "abajo") => void;
  colocar: (ref: string, indiceDestino: number) => void;
  cambiarEstilo: (ref: string, cambios: Partial<EstiloCapa>) => void;
  restablecerEstilo: (ref: string) => void;
  estiloPredeterminado: (ref: string) => EstiloCapa | null;
  /** Ids de capas MapLibre visibles de una capa del catálogo. */
  idsCapasMapa: () => string[];
  encuadrar: (ref: string) => void;
};

type HooksGestor = {
  onChange: (capas: CapaCatalogo[]) => void;
  onMensaje: (mensaje: string) => void;
  obtenerGeoJson?: (url: string) => Promise<GeoJSON.GeoJSON>;
};

const sufijos = ["fill", "line", "circle"] as const;
/** Extrae la referencia `dataset/recurso` del id de una capa MapLibre del catálogo. */
export function refDeIdCapa(id: string): string | null {
  const m = /^catalogo:(.+):(fill|line|circle)$/.exec(id);
  return m ? (m[1] as string) : null;
}
const idFuente = (ref: string): string => `catalogo:${ref}`;
const idCapa = (ref: string, sufijo: (typeof sufijos)[number]): string =>
  `catalogo:${ref}:${sufijo}`;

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
  const cargando = new Set<string>();
  const cache = new Map<string, GeoJSON.GeoJSON>();
  const obtener = hooks.obtenerGeoJson ?? descargarGeoJson;
  const conEstiloListo = (accion: () => void): Promise<void> =>
    reintentarHastaEstiloListo(map, accion);

  const cambiar = (nuevas: CapaCatalogo[]): void => {
    capas = nuevas;
    hooks.onChange(capas);
  };

  const ordenarEnMapa = (): void => {
    for (let i = capas.length - 1; i >= 0; i -= 1) {
      const ref = (capas[i] as CapaCatalogo).ref;
      for (const sufijo of sufijos) {
        const id = idCapa(ref, sufijo);
        if (map.getLayer(id)) map.moveLayer(id);
      }
    }
    for (const id of IDS_CAPAS_RESALTE) {
      if (map.getLayer(id)) map.moveLayer(id);
    }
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
    if (tieneGeometria(recurso, "punto")) {
      map.addLayer({
        id: idCapa(ref, "circle"),
        type: "circle",
        source: idFuente(ref),
        filter: ["in", ["geometry-type"], ["literal", ["Point", "MultiPoint"]]],
        paint: {
          "circle-color": estilo.relleno,
          "circle-radius": CIRCLE_RADIUS,
          "circle-stroke-color": estilo.contorno,
          "circle-stroke-width": 1.5,
          "circle-opacity": opacidad.relleno,
          "circle-stroke-opacity": opacidad.contorno,
        },
      });
    }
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
    ];
    for (const [sufijo, propiedad, valor] of pintura) {
      const id = idCapa(ref, sufijo);
      if (map.getLayer(id)) map.setPaintProperty(id, propiedad, valor);
    }
  };

  const quitarDelMapa = (ref: string): void => {
    for (const sufijo of sufijos) {
      const id = idCapa(ref, sufijo);
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource(idFuente(ref))) map.removeSource(idFuente(ref));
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

  const gestor: GestorCapasCatalogo = {
    capas: () => capas,
    datos: (ref) =>
      capas.some((capa) => capa.ref === ref) ? cache.get(ref) : undefined,
    estaCargando: (ref) => cargando.has(ref),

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
        let datos = cache.get(ref);
        if (!datos) {
          datos = await obtener(`./${recurso.archivo}`);
          cache.set(ref, datos);
        }
        await conEstiloListo(() =>
          anadirAlMapa(ref, recurso, datos, estiloPorDefecto(dataset, recurso)),
        );
        let nuevas = agregarCapa(capas, ref, estiloPorDefecto(dataset, recurso));
        if (opciones.orden) {
          const [nueva, ...resto] = nuevas as [CapaCatalogo, ...CapaCatalogo[]];
          nuevas = insertarSegunOrden(resto, nueva, opciones.orden);
        }
        if (opciones.visible === false) {
          fijarVisibilidad(ref, false);
          nuevas = alternarCapa(nuevas, ref);
        }
        cambiar(nuevas);
        ordenarEnMapa();
        if (opciones.encuadrar !== false) encuadrarRecursos([recurso]);
        hooks.onMensaje(`Capa cargada: ${recurso.nombre}.`);
        return true;
      } catch (error) {
        console.error("No se pudo cargar la capa del catálogo.", error);
        quitarDelMapa(ref);
        hooks.onMensaje(
          `No se pudo cargar la capa «${recurso.nombre}». Inténtalo de nuevo.`,
        );
        return false;
      } finally {
        cargando.delete(ref);
        hooks.onChange(capas);
      }
    },

    async cargarVarias(refs, opciones = {}) {
      const resultados = await Promise.all(
        refs.map((ref) =>
          gestor.cargar(ref, {
            encuadrar: false,
            visible: !opciones.ocultas?.includes(ref),
            orden: refs,
          }),
        ),
      );
      const cargadas = refs
        .filter((_, i) => resultados[i])
        .map((ref) => buscarRecurso(catalogo, ref)?.recurso)
        .filter((recurso): recurso is Recurso => Boolean(recurso));
      if (opciones.encuadrar !== false) encuadrarRecursos(cargadas);
    },

    quitar(ref) {
      if (!capas.some((capa) => capa.ref === ref)) return;
      quitarDelMapa(ref);
      cambiar(quitarCapa(capas, ref));
      hooks.onMensaje("Capa del catálogo retirada.");
    },

    alternar(ref) {
      const nuevas = alternarCapa(capas, ref);
      const capa = nuevas.find((item) => item.ref === ref);
      if (!capa) return;
      fijarVisibilidad(ref, capa.visible);
      cambiar(nuevas);
      hooks.onMensaje(capa.visible ? "Capa visible." : "Capa oculta.");
    },

    mover(ref, direccion) {
      const nuevas = moverCapa(capas, ref, direccion);
      if (nuevas === capas) return;
      cambiar(nuevas);
      ordenarEnMapa();
      hooks.onMensaje(
        direccion === "arriba"
          ? "Capa movida hacia arriba."
          : "Capa movida hacia abajo.",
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
      pintarEstilo(ref, capa.estilo);
      cambiar(nuevas);
    },

    restablecerEstilo(ref) {
      const porDefecto = gestor.estiloPredeterminado(ref);
      if (!porDefecto || !capas.some((capa) => capa.ref === ref)) return;
      pintarEstilo(ref, porDefecto);
      cambiar(restablecerEstilo(capas, ref, porDefecto));
      hooks.onMensaje("Colores de la capa restablecidos.");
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
        .flatMap((capa) => sufijos.map((sufijo) => idCapa(capa.ref, sufijo)))
        .filter((id) => Boolean(map.getLayer(id)));
    },

    encuadrar(ref) {
      const recurso = buscarRecurso(catalogo, ref)?.recurso;
      if (recurso) encuadrarRecursos([recurso]);
    },
  };

  return gestor;
}
