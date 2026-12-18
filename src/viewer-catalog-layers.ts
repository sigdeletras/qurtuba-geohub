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

/** Colores editables de una capa: relleno y contorno (línea o borde de punto). */
export type EstiloCapa = { relleno: string; contorno: string };

/** Capa del catálogo cargada en el visor. La primera de la lista se dibuja encima. */
export type CapaCatalogo = {
  ref: string;
  visible: boolean;
  estilo: EstiloCapa;
  /** Los datos traen colores KML (`fill`, `stroke`): se usan hasta que la persona los cambie. */
  estiloDatos?: boolean;
  /** Canales cuyo color eligió la persona; sustituyen al color de los datos. */
  personalizado?: Partial<Record<keyof EstiloCapa, boolean>>;
};

export type ControlEstilo = { campo: keyof EstiloCapa; etiqueta: string };

const COLOR_HEX = /^#[0-9a-f]{6}$/i;
const COLOR_BORDE_PUNTO = "#ffffff";
const COLOR_BASE = "#0b7a4b";

/** Devuelve el color normalizado a minúsculas o `null` si no es `#rrggbb`. */
export function colorValido(valor: string): string | null {
  return COLOR_HEX.test(valor) ? valor.toLowerCase() : null;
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
  if (Object.keys(validos).length === 0) return capas;
  return capas.map((capa) =>
    capa.ref === ref
      ? {
          ...capa,
          estilo: { ...capa.estilo, ...validos },
          personalizado: {
            ...capa.personalizado,
            ...Object.fromEntries(Object.keys(validos).map((campo) => [campo, true])),
          },
        }
      : capa,
  );
}

export function restablecerEstilo(
  capas: CapaCatalogo[],
  ref: string,
  porDefecto: EstiloCapa,
): CapaCatalogo[] {
  return capas.map((capa) =>
    capa.ref === ref
      ? { ...capa, estilo: { ...porDefecto }, personalizado: undefined }
      : capa,
  );
}

// ---- Estilo KML de los datos ------------------------------------------------

/** Propiedades KML/simplestyle que describen el dibujo y no son atributos de interés. */
const PROPIEDAD_ESTILO =
  /^(styleUrl|styleHash|styleMapHash|fill|fill-opacity|stroke|stroke-opacity|stroke-width|stroke-linecap|marker-[a-z-]+|icon(-[a-z]+)?|label-[a-z-]+)$/i;

export function esPropiedadEstilo(clave: string): boolean {
  return PROPIEDAD_ESTILO.test(clave.trim());
}

/** Normaliza `#rgb` y `#rrggbb` a `#rrggbb` en minúsculas, o `null`. */
export function colorKml(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const texto = valor.trim();
  if (/^#[0-9a-f]{6}$/i.test(texto)) return texto.toLowerCase();
  const corto = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(texto);
  return corto
    ? `#${corto[1]}${corto[1]}${corto[2]}${corto[2]}${corto[3]}${corto[3]}`.toLowerCase()
    : null;
}

function masFrecuente(valores: string[]): string | null {
  const cuenta = new Map<string, number>();
  for (const valor of valores) cuenta.set(valor, (cuenta.get(valor) ?? 0) + 1);
  let mejor: string | null = null;
  let max = 0;
  for (const [valor, n] of cuenta) {
    if (n > max) {
      mejor = valor;
      max = n;
    }
  }
  return mejor;
}

/**
 * Detecta si las entidades traen colores KML. No todas las capas los tienen:
 * sin ellos devuelve el estilo base. Con ellos, los colores más frecuentes son
 * el estilo por defecto (muestra y selector) y el mapa pinta cada entidad con el suyo.
 */
export function estiloDesdeDatos(
  datos: GeoJSON.GeoJSON,
  base: EstiloCapa,
): { estilo: EstiloCapa; conEstilo: boolean } {
  const entidades =
    datos.type === "FeatureCollection"
      ? datos.features
      : datos.type === "Feature"
        ? [datos]
        : [];
  const rellenos: string[] = [];
  const contornos: string[] = [];
  for (const entidad of entidades) {
    const propiedades = (entidad.properties ?? {}) as Record<string, unknown>;
    const relleno = colorKml(propiedades.fill);
    const contorno = colorKml(propiedades.stroke);
    if (relleno) rellenos.push(relleno);
    if (contorno) contornos.push(contorno);
  }
  if (rellenos.length === 0 && contornos.length === 0) {
    return { estilo: base, conEstilo: false };
  }
  return {
    estilo: {
      relleno: masFrecuente(rellenos) ?? base.relleno,
      contorno: masFrecuente(contornos) ?? base.contorno,
    },
    conEstilo: true,
  };
}

type Expresion = string | number | unknown[];

function colorPintura(
  capa: Pick<CapaCatalogo, "estilo" | "estiloDatos" | "personalizado">,
  campo: keyof EstiloCapa,
  propiedad: "fill" | "stroke",
): Expresion {
  return capa.estiloDatos && !capa.personalizado?.[campo]
    ? ["to-color", ["get", propiedad], capa.estilo[campo]]
    : capa.estilo[campo];
}

/** Pintura de MapLibre por capa: colores de los datos mientras no se personalicen. */
export function pinturaCapa(
  capa: Pick<CapaCatalogo, "estilo" | "estiloDatos" | "personalizado">,
): Record<"fill" | "line" | "circle", Record<string, Expresion>> {
  const kml = Boolean(capa.estiloDatos);
  const relleno = colorPintura(capa, "relleno", "fill");
  const contorno = colorPintura(capa, "contorno", "stroke");
  return {
    fill: {
      "fill-color": relleno,
      "fill-opacity": kml
        ? ["to-number", ["get", "fill-opacity"], FILL_OPACITY]
        : FILL_OPACITY,
    },
    line: {
      "line-color": contorno,
      "line-width": kml
        ? ["to-number", ["get", "stroke-width"], LINE_WIDTH]
        : LINE_WIDTH,
      "line-opacity": kml ? ["to-number", ["get", "stroke-opacity"], 1] : 1,
    },
    circle: {
      "circle-color": relleno,
      "circle-stroke-color": contorno,
    },
  };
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

/** Color representativo para la muestra de la fila. */
export function colorMuestra(recurso: Recurso, estilo: EstiloCapa): string {
  const soloLinea =
    tieneGeometria(recurso, "linea") &&
    !tieneGeometria(recurso, "poligono") &&
    !tieneGeometria(recurso, "punto");
  return soloLinea ? estilo.contorno : estilo.relleno;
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
  estiloDatos = false,
): CapaCatalogo[] {
  if (capas.some((capa) => capa.ref === ref)) return capas;
  return [
    {
      ref,
      visible: true,
      estilo: { ...estilo },
      ...(estiloDatos ? { estiloDatos } : {}),
    },
    ...capas,
  ];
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
  | "once"
>;

export type GestorCapasCatalogo = {
  capas: () => CapaCatalogo[];
  estaCargando: (ref: string) => boolean;
  cargar: (ref: string, opciones?: { encuadrar?: boolean }) => Promise<boolean>;
  cargarVarias: (refs: string[]) => Promise<void>;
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
  };

  const anadirAlMapa = (
    ref: string,
    recurso: Recurso,
    datos: GeoJSON.GeoJSON,
    capa: Pick<CapaCatalogo, "estilo" | "estiloDatos" | "personalizado">,
  ): void => {
    const pintura = pinturaCapa(capa);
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
        paint: pintura.fill,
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
        paint: pintura.line,
      });
    }
    if (tieneGeometria(recurso, "punto")) {
      map.addLayer({
        id: idCapa(ref, "circle"),
        type: "circle",
        source: idFuente(ref),
        filter: ["in", ["geometry-type"], ["literal", ["Point", "MultiPoint"]]],
        paint: {
          ...pintura.circle,
          "circle-radius": CIRCLE_RADIUS,
          "circle-stroke-width": 1.5,
        },
      });
    }
  };

  const pintarEstilo = (
    ref: string,
    capa: Pick<CapaCatalogo, "estilo" | "estiloDatos" | "personalizado">,
  ): void => {
    const pintura = pinturaCapa(capa);
    for (const sufijo of sufijos) {
      const id = idCapa(ref, sufijo);
      if (!map.getLayer(id)) continue;
      for (const [propiedad, valor] of Object.entries(pintura[sufijo])) {
        map.setPaintProperty(id, propiedad, valor as never);
      }
    }
  };

  const quitarDelMapa = (ref: string): void => {
    for (const sufijo of sufijos) {
      const id = idCapa(ref, sufijo);
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource(idFuente(ref))) map.removeSource(idFuente(ref));
  };

  const encuadrarRecursos = (recursos: Recurso[]): void => {
    const limites = limitesUnion(recursos);
    if (limites) map.fitBounds(limites, { padding: 60, maxZoom: 17, duration: 0 });
  };

  const gestor: GestorCapasCatalogo = {
    capas: () => capas,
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
        const { estilo, conEstilo } = estiloDesdeDatos(
          datos,
          estiloPorDefecto(dataset, recurso),
        );
        await conEstiloListo(() =>
          anadirAlMapa(ref, recurso, datos, { estilo, estiloDatos: conEstilo }),
        );
        cambiar(agregarCapa(capas, ref, estilo, conEstilo));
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

    async cargarVarias(refs) {
      const resultados = await Promise.all(
        refs.map((ref) => gestor.cargar(ref, { encuadrar: false })),
      );
      const cargadas = refs
        .filter((_, i) => resultados[i])
        .map((ref) => buscarRecurso(catalogo, ref)?.recurso)
        .filter((recurso): recurso is Recurso => Boolean(recurso));
      encuadrarRecursos(cargadas);
      // Las cargas terminan en orden arbitrario: se restaura el orden de la URL.
      const orden = new Map(refs.map((ref, i) => [ref, i]));
      cambiar(
        [...capas].sort((a, b) => (orden.get(a.ref) ?? 0) - (orden.get(b.ref) ?? 0)),
      );
      ordenarEnMapa();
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
      for (const sufijo of sufijos) {
        const id = idCapa(ref, sufijo);
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", capa.visible ? "visible" : "none");
        }
      }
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
      pintarEstilo(ref, capa);
      cambiar(nuevas);
    },

    restablecerEstilo(ref) {
      const porDefecto = gestor.estiloPredeterminado(ref);
      if (!porDefecto || !capas.some((capa) => capa.ref === ref)) return;
      const restablecidas = restablecerEstilo(capas, ref, porDefecto);
      pintarEstilo(ref, restablecidas.find((capa) => capa.ref === ref) as CapaCatalogo);
      cambiar(restablecidas);
      hooks.onMensaje("Colores de la capa restablecidos.");
    },

    estiloPredeterminado(ref) {
      const encontrado = buscarRecurso(catalogo, ref);
      if (!encontrado) return null;
      const base = estiloPorDefecto(encontrado.dataset, encontrado.recurso);
      const datos = cache.get(ref);
      return datos ? estiloDesdeDatos(datos, base).estilo : base;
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
