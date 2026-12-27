/**
 * Enriquecimiento en cliente del LOD1 con los portales del CDAU y los barrios DERA.
 *
 * Módulo puro (sin DOM ni red) que no muta sus entradas. Reglas de unión de
 * `docs/specs/enriquecimiento-lod1-portales.md`:
 * - clave exacta `portalpk.refcatparc` = `lod1.building_id`;
 * - barrio del portal por punto en polígono (lon/lat, EPSG:4326) contra los barrios DERA;
 * - barrio/distrito del edificio a partir de sus portales (el más frecuente);
 * - `direccion_resumen` con el texto tal como lo publica el CDAU.
 *
 * Los GeoJSON son datos no confiables: todo valor se valida antes de usarse.
 * Todo el cruce es horizontal; no hay mediciones ni cambios de CRS.
 */

export type Lod1Portal = {
  nom_tip_vi: string | null;
  nom_via: string | null;
  etiqueta: string | null;
  num_por_de: number | null;
  ext_desde: string | null;
  portal: string | null;
  bloque: string | null;
  txt_app: string | null;
  cod_postal: string | null;
  seccion_ce: string | null;
  nom_nucleo: string | null;
  fecha_real: string | null;
  id_vial: number | null;
};

export type Lod1Enrichment = {
  portales: Lod1Portal[];
  n_portales: number;
  direccion_resumen: string | null;
  barrio: string | null;
  distrito: string | null;
  barrio_multiple: boolean;
  barrios: string[];
  distritos: string[];
};

export type PortalPoint = [number, number];

/** Portal conservado para la unión: sus 13 atributos y su posición (si es válida). */
export type PortalRecord = { portal: Lod1Portal; point: PortalPoint | null };

export type PortalIndex = ReadonlyMap<string, readonly PortalRecord[]>;

export type PortalIndexResult = {
  byParcel: PortalIndex;
  /** Portales examinados en el GeoJSON. */
  scanned: number;
  /** Portales sin `refcatparc` utilizable (se ignoran). */
  withoutParcel: number;
  /** Portales cuya `refcatparc` coincide con un edificio del LOD1. */
  linked: number;
};

type Ring = PortalPoint[];
type PolygonRings = Ring[];

export type BarrioArea = {
  id: number;
  nombre: string;
  distrito: string | null;
  bbox: [number, number, number, number];
  polygons: PolygonRings[];
};

export type EnrichmentSummary = {
  buildings: number;
  enriched: number;
  withoutPortal: number;
  portals: number;
  multipleBarrio: number;
  multipleDistrito: number;
};

type BuildingLike = { properties: { building_id: string } };

export type EnrichedFeature<F extends BuildingLike> = Omit<F, "properties"> & {
  properties: F["properties"] & Lod1Enrichment;
};

const MAX_STREETS_IN_SUMMARY = 3;
const NO_NUMBER_LABEL = "S/N";
const UNNAMED_STREET_LABEL = "Vía sin nombre";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function textOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parsePoint(geometry: unknown): PortalPoint | null {
  if (!isRecord(geometry) || geometry.type !== "Point") {
    return null;
  }
  const coordinates = geometry.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }
  const lon = coordinates[0];
  const lat = coordinates[1];
  if (
    typeof lon !== "number" ||
    typeof lat !== "number" ||
    !Number.isFinite(lon) ||
    !Number.isFinite(lat)
  ) {
    return null;
  }
  return [lon, lat];
}

function parsePortal(properties: Record<string, unknown>): Lod1Portal {
  return {
    nom_tip_vi: textOrNull(properties.nom_tip_vi),
    nom_via: textOrNull(properties.nom_via),
    etiqueta: textOrNull(properties.etiqueta),
    num_por_de: numberOrNull(properties.num_por_de),
    ext_desde: textOrNull(properties.ext_desde),
    portal: textOrNull(properties.portal),
    bloque: textOrNull(properties.bloque),
    txt_app: textOrNull(properties.txt_app),
    cod_postal: textOrNull(properties.cod_postal),
    seccion_ce: textOrNull(properties.seccion_ce),
    nom_nucleo: textOrNull(properties.nom_nucleo),
    fecha_real: textOrNull(properties.fecha_real),
    id_vial: numberOrNull(properties.id_vial),
  };
}

/**
 * Indexa por `refcatparc` solo los portales cuya referencia está en `buildingIds`
 * (comparación exacta) y descarta el resto. Lanza si la estructura general no es
 * una FeatureCollection; los elementos individuales inválidos se ignoran.
 */
export function indexPortals(
  value: unknown,
  buildingIds: ReadonlySet<string>,
): PortalIndexResult {
  if (
    !isRecord(value) ||
    value.type !== "FeatureCollection" ||
    !Array.isArray(value.features)
  ) {
    throw new Error("El GeoJSON de portales no tiene la estructura esperada.");
  }
  const byParcel = new Map<string, PortalRecord[]>();
  let scanned = 0;
  let withoutParcel = 0;
  let linked = 0;
  for (const item of value.features as unknown[]) {
    scanned += 1;
    if (!isRecord(item) || !isRecord(item.properties)) {
      withoutParcel += 1;
      continue;
    }
    const parcel = item.properties.refcatparc;
    if (typeof parcel !== "string" || parcel === "") {
      withoutParcel += 1;
      continue;
    }
    if (!buildingIds.has(parcel)) {
      continue;
    }
    const record: PortalRecord = {
      portal: parsePortal(item.properties),
      point: parsePoint(item.geometry),
    };
    const list = byParcel.get(parcel);
    if (list) {
      list.push(record);
    } else {
      byParcel.set(parcel, [record]);
    }
    linked += 1;
  }
  return { byParcel, scanned, withoutParcel, linked };
}

function parseRing(value: unknown): Ring | null {
  if (!Array.isArray(value) || value.length < 4) {
    return null;
  }
  const ring: Ring = [];
  for (const position of value as unknown[]) {
    if (!Array.isArray(position) || position.length < 2) {
      return null;
    }
    const lon = position[0];
    const lat = position[1];
    if (
      typeof lon !== "number" ||
      typeof lat !== "number" ||
      !Number.isFinite(lon) ||
      !Number.isFinite(lat)
    ) {
      return null;
    }
    ring.push([lon, lat]);
  }
  return ring;
}

function parsePolygonRings(value: unknown): PolygonRings | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }
  const rings: PolygonRings = [];
  for (const raw of value as unknown[]) {
    const ring = parseRing(raw);
    if (!ring) {
      return null;
    }
    rings.push(ring);
  }
  return rings;
}

function parsePolygons(geometry: unknown): PolygonRings[] | null {
  if (!isRecord(geometry)) {
    return null;
  }
  if (geometry.type === "Polygon") {
    const polygon = parsePolygonRings(geometry.coordinates);
    return polygon ? [polygon] : null;
  }
  if (geometry.type === "MultiPolygon") {
    if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length === 0) {
      return null;
    }
    const polygons: PolygonRings[] = [];
    for (const raw of geometry.coordinates as unknown[]) {
      const polygon = parsePolygonRings(raw);
      if (!polygon) {
        return null;
      }
      polygons.push(polygon);
    }
    return polygons;
  }
  return null;
}

function polygonsBbox(polygons: PolygonRings[]): [number, number, number, number] {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const polygon of polygons) {
    const outer = polygon[0];
    for (const [lon, lat] of outer ?? []) {
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
  }
  return [west, south, east, north];
}

/**
 * Valida los barrios DERA. Ignora las entidades inválidas y las devuelve ordenadas
 * por `id` ascendente (orden estable), de modo que, ante un punto sobre un borde
 * compartido, el primer polígono que lo contiene es el de menor `id`.
 */
export function parseBarrios(value: unknown): BarrioArea[] {
  return parseBarriosDetailed(value).areas;
}

/**
 * Como `parseBarrios`, pero informa de cuántos elementos se descartaron (sin nombre,
 * sin propiedades o con alguna geometría o anillo inválido). No cambia qué se descarta.
 */
export function parseBarriosDetailed(value: unknown): {
  areas: BarrioArea[];
  discarded: number;
} {
  if (
    !isRecord(value) ||
    value.type !== "FeatureCollection" ||
    !Array.isArray(value.features)
  ) {
    throw new Error("El GeoJSON de barrios no tiene la estructura esperada.");
  }
  const areas: BarrioArea[] = [];
  let discarded = 0;
  for (const item of value.features as unknown[]) {
    if (!isRecord(item) || !isRecord(item.properties)) {
      discarded += 1;
      continue;
    }
    const nombre = item.properties.nombre;
    if (typeof nombre !== "string" || nombre.trim() === "") {
      discarded += 1;
      continue;
    }
    const polygons = parsePolygons(item.geometry);
    if (!polygons) {
      discarded += 1;
      continue;
    }
    areas.push({
      id: numberOrNull(item.properties.id) ?? Number.POSITIVE_INFINITY,
      nombre,
      distrito: textOrNull(item.properties.distrito),
      bbox: polygonsBbox(polygons),
      polygons,
    });
  }
  if (areas.length === 0) {
    throw new Error("El GeoJSON de barrios no contiene barrios válidos.");
  }
  areas.sort((a, b) => (a.id === b.id ? 0 : a.id < b.id ? -1 : 1));
  return { areas, discarded };
}

type RingPosition = "inside" | "boundary" | "outside";

function ringPosition(x: number, y: number, ring: Ring): RingPosition {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i];
    const b = ring[j];
    if (!a || !b) {
      continue;
    }
    const [ax, ay] = a;
    const [bx, by] = b;
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
    if (
      cross === 0 &&
      x >= Math.min(ax, bx) &&
      x <= Math.max(ax, bx) &&
      y >= Math.min(ay, by) &&
      y <= Math.max(ay, by)
    ) {
      return "boundary";
    }
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  }
  return inside ? "inside" : "outside";
}

/** Punto en polígono con huecos; un punto sobre cualquier anillo cuenta como dentro. */
function polygonContains(x: number, y: number, rings: PolygonRings): boolean {
  const outer = rings[0];
  if (!outer) {
    return false;
  }
  const outerPosition = ringPosition(x, y, outer);
  if (outerPosition === "outside") {
    return false;
  }
  if (outerPosition === "boundary") {
    return true;
  }
  for (let index = 1; index < rings.length; index += 1) {
    const hole = rings[index];
    if (!hole) {
      continue;
    }
    const holePosition = ringPosition(x, y, hole);
    if (holePosition === "boundary") {
      return true;
    }
    if (holePosition === "inside") {
      return false;
    }
  }
  return true;
}

/**
 * Barrio que contiene el punto (lon, lat), con prefiltro por bbox. `barrios` debe
 * venir ordenado por `id` (como lo devuelve `parseBarrios`); un punto sobre el
 * borde se asigna al polígono de menor `id`. Sin barrio: `null`.
 */
export function assignBarrio(
  point: PortalPoint | null,
  barrios: readonly BarrioArea[],
): BarrioArea | null {
  if (!point) {
    return null;
  }
  const [x, y] = point;
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  for (const barrio of barrios) {
    const [west, south, east, north] = barrio.bbox;
    if (x < west || x > east || y < south || y > north) {
      continue;
    }
    if (barrio.polygons.some((polygon) => polygonContains(x, y, polygon))) {
      return barrio;
    }
  }
  return null;
}

function compareText(a: string | null, b: string | null): number {
  if (a === b) {
    return 0;
  }
  if (a === null) {
    return 1;
  }
  if (b === null) {
    return -1;
  }
  return a < b ? -1 : 1;
}

function compareNumber(a: number | null, b: number | null): number {
  if (a === b) {
    return 0;
  }
  if (a === null) {
    return 1;
  }
  if (b === null) {
    return -1;
  }
  return a < b ? -1 : 1;
}

/** Orden estable por `id_vial`, `num_por_de`, `ext_desde`, `portal`, `bloque` (nulos al final). */
export function comparePortals(a: Lod1Portal, b: Lod1Portal): number {
  return (
    compareNumber(a.id_vial, b.id_vial) ||
    compareNumber(a.num_por_de, b.num_por_de) ||
    compareText(a.ext_desde, b.ext_desde) ||
    compareText(a.portal, b.portal) ||
    compareText(a.bloque, b.bloque)
  );
}

function streetLabel(portal: Lod1Portal): string {
  const parts = [portal.nom_tip_vi, portal.nom_via]
    .map((part) => (part ?? "").trim())
    .filter((part) => part !== "");
  return parts.length > 0 ? parts.join(" ") : UNNAMED_STREET_LABEL;
}

/**
 * Resumen de direcciones tal como las publica el CDAU: por vía (tipo + nombre) con el
 * rango de `num_por_de` (mínimo–máximo; `S/N` si ningún portal de la vía tiene número,
 * pues el CDAU publica 0 con etiqueta «S/N»), vías separadas por «; », las tres
 * primeras y «(+N)». Se espera la lista ya ordenada con `comparePortals`.
 */
export function buildAddressSummary(portals: readonly Lod1Portal[]): string | null {
  if (portals.length === 0) {
    return null;
  }
  const streets = new Map<string, number[]>();
  for (const portal of portals) {
    const label = streetLabel(portal);
    let numbers = streets.get(label);
    if (!numbers) {
      numbers = [];
      streets.set(label, numbers);
    }
    if (portal.num_por_de !== null && portal.num_por_de > 0) {
      numbers.push(portal.num_por_de);
    }
  }
  const entries = Array.from(streets, ([label, numbers]) => {
    if (numbers.length === 0) {
      return `${label} ${NO_NUMBER_LABEL}`;
    }
    const low = Math.min(...numbers);
    const high = Math.max(...numbers);
    return `${label} ${low === high ? String(low) : `${low}–${high}`}`;
  });
  const shown = entries.slice(0, MAX_STREETS_IN_SUMMARY).join("; ");
  const extra = entries.length - MAX_STREETS_IN_SUMMARY;
  return extra > 0 ? `${shown} (+${extra})` : shown;
}

/** Valor más frecuente; en empate, el primero por orden alfabético (código Unicode). */
function mostFrequent(counts: ReadonlyMap<string, number>): string | null {
  let best: string | null = null;
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount || (count === bestCount && best !== null && value < best)) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

function addCount(counts: Map<string, number>, value: string | null): void {
  if (value !== null) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
}

function sortedKeys(counts: ReadonlyMap<string, number>): string[] {
  return Array.from(counts.keys()).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export const EMPTY_ENRICHMENT: Readonly<Lod1Enrichment> = Object.freeze({
  portales: [],
  n_portales: 0,
  direccion_resumen: null,
  barrio: null,
  distrito: null,
  barrio_multiple: false,
  barrios: [],
  distritos: [],
});

/** Agrega los portales de un edificio: lista ordenada, resumen y barrio/distrito. */
export function aggregateBuilding(
  records: readonly PortalRecord[],
  barrios: readonly BarrioArea[],
): Lod1Enrichment {
  if (records.length === 0) {
    return { ...EMPTY_ENRICHMENT, portales: [], barrios: [], distritos: [] };
  }
  const barrioCounts = new Map<string, number>();
  const distritoCounts = new Map<string, number>();
  for (const record of records) {
    const area = assignBarrio(record.point, barrios);
    addCount(barrioCounts, area?.nombre ?? null);
    addCount(distritoCounts, area?.distrito ?? null);
  }
  const portales = records.map((record) => ({ ...record.portal })).sort(comparePortals);
  const barriosList = sortedKeys(barrioCounts);
  const distritosList = sortedKeys(distritoCounts);
  return {
    portales,
    n_portales: portales.length,
    direccion_resumen: buildAddressSummary(portales),
    barrio: mostFrequent(barrioCounts),
    distrito: mostFrequent(distritoCounts),
    barrio_multiple: barriosList.length > 1,
    barrios: barriosList,
    distritos: distritosList,
  };
}

/** Une los edificios con sus portales y barrios; devuelve copias nuevas sin mutar la entrada. */
export function enrichCollection<F extends BuildingLike>(
  features: readonly F[],
  index: PortalIndex,
  barrios: readonly BarrioArea[],
): EnrichedFeature<F>[] {
  return features.map((feature) => {
    const records = index.get(feature.properties.building_id) ?? [];
    const enrichment = aggregateBuilding(records, barrios);
    return {
      ...feature,
      properties: { ...feature.properties, ...enrichment },
    };
  });
}

export function summarizeEnrichment(
  features: readonly { properties: Lod1Enrichment }[],
): EnrichmentSummary {
  let enriched = 0;
  let portals = 0;
  let multipleBarrio = 0;
  let multipleDistrito = 0;
  for (const feature of features) {
    const { n_portales, barrio_multiple, distritos } = feature.properties;
    if (n_portales > 0) {
      enriched += 1;
      portals += n_portales;
    }
    if (barrio_multiple) {
      multipleBarrio += 1;
    }
    if (distritos.length > 1) {
      multipleDistrito += 1;
    }
  }
  return {
    buildings: features.length,
    enriched,
    withoutPortal: features.length - enriched,
    portals,
    multipleBarrio,
    multipleDistrito,
  };
}

/** Portales indexados cuya posición no cae en ningún barrio (o no es válida). */
export function countPortalsWithoutBarrio(
  index: PortalIndex,
  barrios: readonly BarrioArea[],
): number {
  let count = 0;
  for (const records of index.values()) {
    for (const record of records) {
      if (!assignBarrio(record.point, barrios)) {
        count += 1;
      }
    }
  }
  return count;
}

const LOWERCASE_PARTICLES = new Set([
  "de",
  "del",
  "la",
  "las",
  "lo",
  "los",
  "el",
  "y",
  "e",
  "en",
  "al",
  "con",
]);

const ROMAN_NUMERAL =
  /^(?=[MDCLXVI])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

function titleWord(word: string): string {
  const lower = word.toLocaleLowerCase("es");
  return lower.charAt(0).toLocaleUpperCase("es") + lower.slice(1);
}

/**
 * Formato de visualización de un texto del CDAU (que lo publica en mayúsculas):
 * «CALLE CRUCERO BALEARES 2–6; PLAZA ABADES (DE) S/N» → «Calle Crucero Baleares
 * 2–6; Plaza Abades (de) S/N». Respeta partículas (de, del, la, los, y…), numerales
 * romanos, «S/N» y los números. Solo se usa al mostrar; el dato guardado no cambia.
 */
export function formatAddressText(text: string): string {
  let segmentStart = true;
  let lastIndex = 0;
  let output = "";
  const pattern = /S\/N|\p{L}+|;/gu;
  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    const at = match.index;
    output += text.slice(lastIndex, at);
    lastIndex = at + token.length;
    if (token === ";") {
      segmentStart = true;
      output += token;
      continue;
    }
    if (token === "S/N") {
      output += token;
    } else if (ROMAN_NUMERAL.test(token)) {
      output += token;
    } else if (
      !segmentStart &&
      LOWERCASE_PARTICLES.has(token.toLocaleLowerCase("es"))
    ) {
      output += token.toLocaleLowerCase("es");
    } else {
      output += titleWord(token);
    }
    segmentStart = false;
  }
  return output + text.slice(lastIndex);
}
