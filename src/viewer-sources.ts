export const PNOA_TILESET_URL = "https://servicios3d.idee.es/pnoa-ma/json/tileset.json";

export const PNOA_WMS_URL =
  "https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&FORMAT=image/jpeg&TRANSPARENT=false&SRS=EPSG%3A3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}";

export const OSM_TILES_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const IGN_BASE_WMTS_URL =
  "https://www.ign.es/wmts/ign-base?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=IGNBaseTodo&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image%2Fjpeg";

export const LOD1_NOROESTE_URL = "./data/lod1/noroeste.geojson";

/**
 * Indica si un rechazo sin capturar procede de la malla PNOA: fallo de red, o respuesta
 * de error del servicio, que loaders.gl lanza como un `FetchError` con su `url`.
 */
export function esFalloServicioPnoa(motivo: unknown): boolean {
  if (!(motivo instanceof Error)) {
    return false;
  }
  if (motivo instanceof TypeError) {
    return /failed to fetch|networkerror|load failed/i.test(motivo.message);
  }
  const url: unknown = "url" in motivo ? motivo.url : undefined;
  return (
    typeof url === "string" &&
    URL.canParse(url) &&
    new URL(url).origin === new URL(PNOA_TILESET_URL).origin
  );
}

/** Comprueba que la respuesta del servicio es un tileset y no otra cosa con código 200. */
export function esTilesetValido(datos: unknown): boolean {
  return (
    typeof datos === "object" &&
    datos !== null &&
    "root" in datos &&
    typeof datos.root === "object" &&
    datos.root !== null
  );
}
