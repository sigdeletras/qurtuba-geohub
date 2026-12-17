import type { Map as MapLibreMap, GeoJSONSource } from "maplibre-gl";
import {
  buscarRecurso,
  cargarCatalogo,
  urlCatalogo,
  type Dataset,
  type Recurso,
} from "./catalogo-data";

export const CATALOGO_PARAM = "catalogo";
export const CATALOGO_SOURCE_ID = "catalogo-recurso";
const LAYER_FILL = "catalogo-recurso-relleno";
const LAYER_LINE = "catalogo-recurso-linea";
const LAYER_POINT = "catalogo-recurso-puntos";

export function referenciaCatalogo(search: string): string | null {
  return new URLSearchParams(search).get(CATALOGO_PARAM);
}

export function tieneGeometria(
  recurso: Recurso,
  tipo: "poligono" | "linea" | "punto",
): boolean {
  return recurso.geometria.some((g) =>
    tipo === "poligono"
      ? g.includes("Polygon")
      : tipo === "linea"
        ? g.includes("LineString")
        : g.includes("Point"),
  );
}

export function renderAvisoCatalogo(dataset: Dataset, recurso: Recurso): string {
  const escapar = (t: string): string =>
    t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `
    <div class="viewer-catalog" id="viewer-catalog" role="region" aria-label="Capa del catálogo">
      <p class="viewer-catalog__label">Capa del catálogo</p>
      <p class="viewer-catalog__name">
        <span class="viewer-catalog__swatch" style="background:${escapar(dataset.color)}" aria-hidden="true"></span>
        ${escapar(recurso.nombre)}
      </p>
      <p class="viewer-catalog__meta">${escapar(dataset.titulo)} · ${escapar(dataset.atribucion)}</p>
      <div class="viewer-catalog__actions">
        <a href="${urlCatalogo({}, dataset.id)}">Volver a la ficha</a>
        <a href="./catalogo.html">Catálogo</a>
        <button type="button" id="viewer-catalog-quitar">Quitar capa</button>
      </div>
    </div>`;
}

export function anadirCapaCatalogo(
  map: MapLibreMap,
  dataset: Dataset,
  recurso: Recurso,
  datos: GeoJSON.GeoJSON,
): void {
  if (map.getSource(CATALOGO_SOURCE_ID)) {
    (map.getSource(CATALOGO_SOURCE_ID) as GeoJSONSource).setData(datos);
    return;
  }
  const color = dataset.color;
  map.addSource(CATALOGO_SOURCE_ID, { type: "geojson", data: datos });
  if (tieneGeometria(recurso, "poligono")) {
    map.addLayer({
      id: LAYER_FILL,
      type: "fill",
      source: CATALOGO_SOURCE_ID,
      filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]],
      paint: { "fill-color": color, "fill-opacity": 0.28 },
    });
  }
  if (tieneGeometria(recurso, "poligono") || tieneGeometria(recurso, "linea")) {
    map.addLayer({
      id: LAYER_LINE,
      type: "line",
      source: CATALOGO_SOURCE_ID,
      filter: [
        "in",
        ["geometry-type"],
        ["literal", ["Polygon", "MultiPolygon", "LineString", "MultiLineString"]],
      ],
      paint: { "line-color": color, "line-width": 2 },
    });
  }
  if (tieneGeometria(recurso, "punto")) {
    map.addLayer({
      id: LAYER_POINT,
      type: "circle",
      source: CATALOGO_SOURCE_ID,
      filter: ["in", ["geometry-type"], ["literal", ["Point", "MultiPoint"]]],
      paint: {
        "circle-color": color,
        "circle-radius": 5,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 1.5,
      },
    });
  }
}

export function quitarCapaCatalogo(map: MapLibreMap): void {
  for (const id of [LAYER_POINT, LAYER_LINE, LAYER_FILL]) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(CATALOGO_SOURCE_ID)) map.removeSource(CATALOGO_SOURCE_ID);
}

/** Carga y muestra el recurso del catálogo indicado en `?catalogo=dataset/recurso`. */
export async function iniciarCapaCatalogo(
  map: MapLibreMap,
  mapArea: HTMLElement,
  referencia: string,
  onEstado: (mensaje: string) => void,
  onQuitar: () => void,
): Promise<void> {
  try {
    const catalogo = await cargarCatalogo();
    const encontrado = buscarRecurso(catalogo, referencia);
    if (!encontrado) {
      onEstado("El recurso del catálogo solicitado no existe.");
      return;
    }
    const { dataset, recurso } = encontrado;
    const respuesta = await fetch(`./${recurso.archivo}`);
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const datos = (await respuesta.json()) as GeoJSON.GeoJSON;

    mapArea.insertAdjacentHTML("beforeend", renderAvisoCatalogo(dataset, recurso));
    mapArea.querySelector("#viewer-catalog-quitar")?.addEventListener("click", () => {
      quitarCapaCatalogo(map);
      mapArea.querySelector("#viewer-catalog")?.remove();
      onQuitar();
      onEstado("Capa del catálogo retirada.");
    });

    const pintar = (): void => anadirCapaCatalogo(map, dataset, recurso, datos);
    if (map.isStyleLoaded()) pintar();
    else map.once("load", pintar);

    const [oeste, sur, este, norte] = recurso.bbox;
    map.fitBounds(
      [
        [oeste, sur],
        [este, norte],
      ],
      { padding: 60, maxZoom: 17, duration: 0 },
    );
    onEstado(`Capa del catálogo cargada: ${recurso.nombre}.`);
  } catch (error) {
    console.error("No se pudo cargar la capa del catálogo.", error);
    onEstado("No se pudo cargar la capa del catálogo.");
  }
}
