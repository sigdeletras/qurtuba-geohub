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

/** Capa del catálogo cargada en el visor. La primera de la lista se dibuja encima. */
export type CapaCatalogo = { ref: string; visible: boolean };

export type EntradaLeyenda = {
  tipo: "poligono" | "linea" | "punto";
  color: string;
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

export function agregarCapa(capas: CapaCatalogo[], ref: string): CapaCatalogo[] {
  if (capas.some((capa) => capa.ref === ref)) return capas;
  return [{ ref, visible: true }, ...capas];
}

export function quitarCapa(capas: CapaCatalogo[], ref: string): CapaCatalogo[] {
  return capas.filter((capa) => capa.ref !== ref);
}

export function alternarCapa(capas: CapaCatalogo[], ref: string): CapaCatalogo[] {
  return capas.map((capa) =>
    capa.ref === ref ? { ...capa, visible: !capa.visible } : capa,
  );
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
  const copia = [...capas];
  const [capa] = copia.splice(indice, 1);
  copia.splice(destino, 0, capa as CapaCatalogo);
  return copia;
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

export function leyendaRecurso(dataset: Dataset, recurso: Recurso): EntradaLeyenda[] {
  const leyenda: EntradaLeyenda[] = [];
  const color = dataset.color;
  if (tieneGeometria(recurso, "poligono")) {
    leyenda.push({
      tipo: "poligono",
      color,
      etiqueta: `Polígonos: relleno al ${Math.round(FILL_OPACITY * 100)} % y contorno de ${LINE_WIDTH} px`,
    });
  }
  if (tieneGeometria(recurso, "linea")) {
    leyenda.push({ tipo: "linea", color, etiqueta: `Líneas de ${LINE_WIDTH} px` });
  }
  if (tieneGeometria(recurso, "punto")) {
    leyenda.push({
      tipo: "punto",
      color,
      etiqueta: `Puntos: círculo de ${CIRCLE_RADIUS * 2} px con borde blanco`,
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
  encuadrar: (ref: string) => void;
};

type HooksGestor = {
  onChange: (capas: CapaCatalogo[]) => void;
  onMensaje: (mensaje: string) => void;
  obtenerGeoJson?: (url: string) => Promise<GeoJSON.GeoJSON>;
};

const sufijos = ["fill", "line", "circle"] as const;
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
    dataset: Dataset,
    recurso: Recurso,
    datos: GeoJSON.GeoJSON,
  ): void => {
    if (map.getSource(idFuente(ref))) {
      (map.getSource(idFuente(ref)) as GeoJSONSource).setData(datos);
      return;
    }
    const color = dataset.color;
    map.addSource(idFuente(ref), { type: "geojson", data: datos });
    if (tieneGeometria(recurso, "poligono")) {
      map.addLayer({
        id: idCapa(ref, "fill"),
        type: "fill",
        source: idFuente(ref),
        filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]],
        paint: { "fill-color": color, "fill-opacity": FILL_OPACITY },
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
        paint: { "line-color": color, "line-width": LINE_WIDTH },
      });
    }
    if (tieneGeometria(recurso, "punto")) {
      map.addLayer({
        id: idCapa(ref, "circle"),
        type: "circle",
        source: idFuente(ref),
        filter: ["in", ["geometry-type"], ["literal", ["Point", "MultiPoint"]]],
        paint: {
          "circle-color": color,
          "circle-radius": CIRCLE_RADIUS,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.5,
        },
      });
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
        await conEstiloListo(() => anadirAlMapa(ref, dataset, recurso, datos));
        cambiar(agregarCapa(capas, ref));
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

    encuadrar(ref) {
      const recurso = buscarRecurso(catalogo, ref)?.recurso;
      if (recurso) encuadrarRecursos([recurso]);
    },
  };

  return gestor;
}
