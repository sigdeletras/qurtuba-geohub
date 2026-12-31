import { PolygonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";
import {
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
  CONSTRUCTION_COLORS,
  CONSTRUCTION_NO_DATA_COLOR,
  SELECTED_FILL,
  lod1UseColor,
  lod1UseLabel,
  lod1UseLegendItems,
  rgbaCss,
  type Lod1LegendItem,
  type RgbaColor,
} from "./viewer-lod1-legend";
import { cadastralParcelUrl } from "./catastro";
import {
  LOD1_AMBITOS_URL,
  LOD1_AMBITO_NOROESTE,
  formatAmbito,
  parseAmbitosRegistry,
  toAmbitoRef,
  type Lod1Ambito,
  type Lod1AmbitoRef,
} from "./lod1-ambitos";
import { LOD1_HEIGHT_HELP, LOD1_USE_HELP } from "./viewer-capabilities";
import { CATALOGO_INDEX_URL, buscarRecurso, type Catalogo } from "./catalogo-data";
import {
  countPortalsWithoutBarrio,
  enrichCollection,
  formatAddressText,
  indexPortals,
  parseBarriosDetailed,
  summarizeEnrichment,
  type EnrichmentSummary,
  type Lod1Enrichment,
  type Lod1Portal,
} from "./lod1-enrichment";
import {
  lod1ConstructionColor,
  lod1ConstructionScale,
  lod1DwellingScale,
  type Lod1ConstructionScale,
  type Lod1DwellingScale,
} from "./viewer-lod1-scale";

export {
  lod1ConstructionColor,
  lod1ConstructionScale,
  lod1DwellingScale,
  type Lod1ConstructionScale,
  type Lod1DwellingScale,
};

/** Año mínimo aceptado de `construction_year` (cuatro dígitos), como en el pipeline. */
export const LOD1_CONSTRUCTION_YEAR_MIN = 1000;

export type Lod1BuildingProperties = Partial<Lod1Enrichment> & {
  building_id: string;
  gml_id: string;
  use: string;
  use_label: string;
  condition: string;
  floors: number | null;
  height_m: number;
  base_z: number;
  top_z: number;
  height_quality: string | null;
  footprint_m2: number;
  gross_area_m2: number | null;
  dwellings: number | null;
  units: number | null;
  parts: number;
  volume_m3: number;
  /** Año de construcción (`beginning` de Catastro INSPIRE); solo año, `null` si no hay dato. */
  construction_year: number | null;
  cadastre_url: string | null;
  facade_image_url: string | null;
  /** Ámbito del fichero que aporta el edificio; se asigna al cargar, no viene del GeoJSON. */
  ambito?: Lod1AmbitoRef;
};

export type Lod1PolygonCoordinates = [number, number][][];
export type Lod1MultiPolygonCoordinates = [number, number][][][];

export type Lod1Geometry =
  | { type: "Polygon"; coordinates: Lod1PolygonCoordinates }
  | { type: "MultiPolygon"; coordinates: Lod1MultiPolygonCoordinates };

export type Lod1BuildingFeature = {
  type: "Feature";
  geometry: Lod1Geometry;
  properties: Lod1BuildingProperties;
};

export type Lod1PolygonFeature = Lod1BuildingFeature & {
  geometry: { type: "Polygon"; coordinates: Lod1PolygonCoordinates };
};

export type Lod1Collection = {
  type: "FeatureCollection";
  features: Lod1BuildingFeature[];
};

/** Estado de los datos de dirección: llegan después de dibujar la capa. */
export type Lod1AddressStatus = "pending" | "unavailable";

export type Lod1AddressDetails = {
  status: "ready";
  count: number;
  summary: string | null;
  barrio: string | null;
  distrito: string | null;
  barrioMultiple: boolean;
  barrios: string[];
  postalCodes: string[];
  sections: string[];
  portals: Lod1Portal[];
};

export type Lod1AddressInfo = { status: Lod1AddressStatus } | Lod1AddressDetails;

export type Lod1Selection = {
  buildingId: string;
  gmlId: string;
  use: string;
  useLabel: string;
  condition: string;
  floors: number | null;
  height: number;
  baseZ: number;
  topZ: number;
  quality: string | null;
  footprint: number;
  grossArea: number | null;
  dwellings: number | null;
  units: number | null;
  parts: number;
  volume: number;
  constructionYear: number | null;
  cadastreUrl: string | null;
  facadeImageUrl: string | null;
  ambito: string | null;
  /** Procedencia de la delimitación del ámbito, tal como consta en el registro. */
  ambitoFuente: string | null;
  address: Lod1AddressInfo;
};

export type Lod1ColorMode = "use" | "dwellings" | "construction";

export type Lod1Legend = {
  title: string;
  items: Lod1LegendItem[];
};

export type Lod1Attribute = {
  label: string;
  value: string;
  href?: string;
  /** Texto secundario visible bajo el valor. */
  note?: string;
  /** Ayuda contextual del campo, mostrada bajo demanda. */
  help?: string;
};

export type Lod1SelectionPanel = {
  setEnabled: (enabled: boolean) => void;
  setOpen: (open: boolean) => void;
  isOpen: () => boolean;
  show: (selection: Lod1Selection) => void;
  /** Actualiza la ficha abierta sin cambiar el estado del panel ni el mensaje. */
  update: (selection: Lod1Selection) => void;
  setAddressStatus: (status: Lod1AddressStatus | "ready") => void;
  clear: (message?: string) => void;
  setLegend: (legend: Lod1Legend) => void;
  setTheme: (mode: Lod1ColorMode) => void;
  /** Muestra en el selector el ámbito activo; no emite el cambio. */
  setAmbito: (id: string) => void;
  /** Rellena el selector de ámbito y el aviso de ámbitos no disponibles. */
  setAmbitos: (
    loaded: readonly Lod1Ambito[],
    unavailable: readonly Lod1Ambito[],
  ) => void;
};

const DEFAULT_MESSAGE = "Selecciona un edificio en el mapa para ver su ficha.";

const numberFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
const areaFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function integerOrNull(value: unknown): number | null {
  const number = finiteNumber(value);
  return number === null ? null : Math.trunc(number);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** Año de construcción: entero de cuatro dígitos entre 1000 y el año actual, o null. */
function constructionYearOrNull(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < LOD1_CONSTRUCTION_YEAR_MIN ||
    value > new Date().getFullYear()
  ) {
    return null;
  }
  return value;
}

function httpUrlOrNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

function parseProperties(value: unknown): Lod1BuildingProperties | null {
  if (!isRecord(value)) {
    return null;
  }
  const buildingId = value.building_id;
  const gmlId = value.gml_id;
  const use = value.use;
  const height = finiteNumber(value.height_m);
  const baseZ = finiteNumber(value.base_z);
  const topZ = finiteNumber(value.top_z);
  const footprint = finiteNumber(value.footprint_m2);
  const volume = finiteNumber(value.volume_m3);
  const parts = finiteNumber(value.parts);
  if (
    typeof buildingId !== "string" ||
    typeof gmlId !== "string" ||
    typeof use !== "string" ||
    height === null ||
    baseZ === null ||
    topZ === null ||
    footprint === null ||
    volume === null ||
    parts === null
  ) {
    return null;
  }
  return {
    building_id: buildingId,
    gml_id: gmlId,
    use,
    use_label: stringOrNull(value.use_label) ?? lod1UseLabel(use),
    condition: stringOrNull(value.condition) ?? "unknown",
    floors: integerOrNull(value.floors),
    height_m: height,
    base_z: baseZ,
    top_z: topZ,
    height_quality: stringOrNull(value.height_quality),
    footprint_m2: footprint,
    gross_area_m2: finiteNumber(value.gross_area_m2),
    dwellings: integerOrNull(value.dwellings),
    units: integerOrNull(value.units),
    parts: Math.trunc(parts),
    volume_m3: volume,
    construction_year: constructionYearOrNull(value.construction_year),
    cadastre_url: httpUrlOrNull(value.cadastre_url),
    facade_image_url: httpUrlOrNull(value.facade_image_url),
  };
}

function parseRing(value: unknown): [number, number][] | null {
  if (!Array.isArray(value) || value.length < 3) {
    return null;
  }
  const positions: [number, number][] = [];
  for (const position of value) {
    if (!Array.isArray(position) || position.length < 2) {
      return null;
    }
    const longitude = position[0];
    const latitude = position[1];
    if (
      typeof longitude !== "number" ||
      typeof latitude !== "number" ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude)
    ) {
      return null;
    }
    positions.push([longitude, latitude]);
  }
  return positions;
}

function parsePolygonCoordinates(value: unknown): Lod1PolygonCoordinates | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }
  const rings: Lod1PolygonCoordinates = [];
  for (const ring of value) {
    const parsed = parseRing(ring);
    if (!parsed) {
      return null;
    }
    rings.push(parsed);
  }
  return rings;
}

function parseMultiPolygonCoordinates(
  value: unknown,
): Lod1MultiPolygonCoordinates | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }
  const polygons: Lod1MultiPolygonCoordinates = [];
  for (const polygon of value) {
    const parsed = parsePolygonCoordinates(polygon);
    if (!parsed) {
      return null;
    }
    polygons.push(parsed);
  }
  return polygons;
}

function parseGeometry(value: unknown): Lod1Geometry | null {
  if (!isRecord(value)) {
    return null;
  }
  if (value.type === "Polygon") {
    const coordinates = parsePolygonCoordinates(value.coordinates);
    return coordinates ? { type: "Polygon", coordinates } : null;
  }
  if (value.type === "MultiPolygon") {
    const coordinates = parseMultiPolygonCoordinates(value.coordinates);
    return coordinates ? { type: "MultiPolygon", coordinates } : null;
  }
  return null;
}

export function parseLod1Collection(value: unknown): Lod1Collection | null {
  if (
    !isRecord(value) ||
    value.type !== "FeatureCollection" ||
    !Array.isArray(value.features)
  ) {
    return null;
  }
  const features: Lod1BuildingFeature[] = [];
  for (const item of value.features) {
    if (!isRecord(item) || item.type !== "Feature") {
      return null;
    }
    const geometry = parseGeometry(item.geometry);
    const properties = parseProperties(item.properties);
    if (!geometry || !properties) {
      return null;
    }
    features.push({ type: "Feature", geometry, properties });
  }
  return { type: "FeatureCollection", features };
}

export async function loadLod1Collection(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Lod1Collection> {
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${url} (${response.status}).`);
  }
  const payload: unknown = await response.json();
  const collection = parseLod1Collection(payload);
  if (!collection) {
    throw new Error("El GeoJSON LOD1 no tiene la estructura esperada.");
  }
  return collection;
}

export type Lod1AmbitosLoad = {
  collection: Lod1Collection;
  /** Ámbitos cuyo fichero se cargó. */
  ambitos: Lod1Ambito[];
  /** Identificador del primer ámbito del registro, se haya cargado o no. */
  primero: string;
  /** Ámbitos cuyo fichero no se pudo cargar. */
  unavailable: Lod1Ambito[];
  /** Edificios descartados por repetir `building_id` de un ámbito anterior. */
  duplicates: number;
};

/**
 * Carga la capa LOD1 como unión de los ficheros del registro de ámbitos. Si el
 * registro falla o es inválido, cae al piloto Noroeste. Un fichero que falla no
 * impide dibujar los demás; si fallan todos, lanza el error.
 */
export async function loadLod1Ambitos(
  registryUrl: string = LOD1_AMBITOS_URL,
  fetchImpl: typeof fetch = fetch,
): Promise<Lod1AmbitosLoad> {
  let registry: Lod1Ambito[] = [LOD1_AMBITO_NOROESTE];
  try {
    const response = await fetchImpl(registryUrl);
    if (response.ok) {
      registry = parseAmbitosRegistry(await response.json(), registryUrl) ?? registry;
    }
  } catch {
    registry = [LOD1_AMBITO_NOROESTE];
  }

  const results = await Promise.allSettled(
    registry.map((ambito) => loadLod1Collection(ambito.geojson, fetchImpl)),
  );
  const ambitos: Lod1Ambito[] = [];
  const unavailable: Lod1Ambito[] = [];
  const features: Lod1BuildingFeature[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  let firstError: unknown = null;
  results.forEach((result, index) => {
    const ambito = registry[index];
    if (!ambito) {
      return;
    }
    if (result.status === "rejected") {
      firstError ??= result.reason;
      unavailable.push(ambito);
      return;
    }
    ambitos.push(ambito);
    const ref = toAmbitoRef(ambito);
    for (const feature of result.value.features) {
      if (seen.has(feature.properties.building_id)) {
        duplicates += 1;
        continue;
      }
      seen.add(feature.properties.building_id);
      features.push({
        ...feature,
        properties: { ...feature.properties, ambito: ref },
      });
    }
  });
  if (ambitos.length === 0) {
    throw firstError instanceof Error
      ? firstError
      : new Error("No se pudo cargar ningún ámbito del LOD1.");
  }
  return {
    collection: { type: "FeatureCollection", features },
    ambitos,
    primero: (registry[0] ?? LOD1_AMBITO_NOROESTE).id,
    unavailable,
    duplicates,
  };
}

/** Fuentes del catálogo (identificador `dataset/recurso`) que alimentan el enriquecimiento. */
export const LOD1_PORTALES_REF = "cdau-callejero/portalpk";
export const LOD1_BARRIOS_REF = "dera-limites-administrativos/t13-24-barriourbano";

export type Lod1EnrichmentSources = { portalsUrl: string; barriosUrl: string };

export type Lod1EnrichmentTimings = {
  /** Descarga (red) de portales y barrios, en paralelo. */
  downloadMs: number;
  /** `JSON.parse` de portales y barrios. */
  parseMs: number;
  /** Índice de portales, parseo de barrios y unión. */
  joinMs: number;
  totalMs: number;
};

export type Lod1EnrichmentResult = {
  collection: Lod1Collection;
  summary: EnrichmentSummary;
  /** Portales enlazados cuya posición no cae en ningún barrio DERA. */
  portalsWithoutBarrio: number;
  /** Elementos del GeoJSON de barrios descartados por inválidos (nombre o geometría). */
  barriosDiscarded: number;
  /** Atribuciones (con licencia) del CDAU y DERA, leídas del índice del catálogo. */
  attributions: string[];
  timings: Lod1EnrichmentTimings;
};

function catalogResourceUrl(catalogo: unknown, ref: string): string {
  if (!isRecord(catalogo) || !Array.isArray(catalogo.datasets)) {
    throw new Error("El índice del catálogo no tiene la estructura esperada.");
  }
  const found = buscarRecurso(catalogo as unknown as Catalogo, ref);
  if (!found) {
    throw new Error(`El recurso ${ref} no figura en el catálogo.`);
  }
  const { archivo, sha256 } = found.recurso;
  if (
    typeof archivo !== "string" ||
    !/^[A-Za-z0-9_./-]+$/.test(archivo) ||
    archivo.startsWith("/") ||
    archivo.includes("..")
  ) {
    throw new Error(`La ruta del recurso ${ref} no es válida.`);
  }
  const version =
    typeof sha256 === "string" && /^[0-9a-f]{64}$/i.test(sha256) ? `?v=${sha256}` : "";
  return `./${archivo}${version}`;
}

/** Resuelve las rutas por identificador desde `index.json` (sin rutas fijas) y versiona con `sha256`. */
export function resolveLod1EnrichmentSources(catalogo: unknown): Lod1EnrichmentSources {
  return {
    portalsUrl: catalogResourceUrl(catalogo, LOD1_PORTALES_REF),
    barriosUrl: catalogResourceUrl(catalogo, LOD1_BARRIOS_REF),
  };
}

/** Atribuciones de las fuentes del enriquecimiento, con el mismo formato que `atribucionesCatalogo`. */
export function resolveLod1EnrichmentAttributions(catalogo: unknown): string[] {
  const result = new Set<string>();
  for (const ref of [LOD1_PORTALES_REF, LOD1_BARRIOS_REF]) {
    const found = buscarRecurso(catalogo as Catalogo, ref);
    if (found) {
      result.add(`${found.dataset.atribucion} (${found.dataset.licencia.id})`);
    }
  }
  return [...result];
}

function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function fetchText(url: string, fetchImpl: typeof fetch): Promise<string> {
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${url} (${response.status}).`);
  }
  return response.text();
}

function parseJson(text: string, label: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`${label} no es un JSON válido.`);
  }
}

/**
 * Enriquece el LOD1 con portales y barrios del catálogo. Descarga en paralelo,
 * cede el hilo entre fases (el único bloque largo es el `JSON.parse` de `portalpk`) y
 * devuelve una colección nueva; la entrada no se modifica. Lanza si falla la red o
 * algún fichero es inválido: el llamador decide cómo degradar.
 */
export async function loadLod1Enrichment(
  collection: Lod1Collection,
  options: { fetchImpl?: typeof fetch; indexUrl?: string } = {},
): Promise<Lod1EnrichmentResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const start = performance.now();
  const catalogo = parseJson(
    await fetchText(options.indexUrl ?? CATALOGO_INDEX_URL, fetchImpl),
    "El índice del catálogo",
  );
  const sources = resolveLod1EnrichmentSources(catalogo);

  const [portalsText, barriosText] = await Promise.all([
    fetchText(sources.portalsUrl, fetchImpl),
    fetchText(sources.barriosUrl, fetchImpl),
  ]);
  const downloaded = performance.now();

  await nextTask();
  const portalsJson = parseJson(portalsText, "El GeoJSON de portales");
  const barriosJson = parseJson(barriosText, "El GeoJSON de barrios");
  const parsed = performance.now();

  await nextTask();
  const buildingIds = new Set(
    collection.features.map((feature) => feature.properties.building_id),
  );
  const index = indexPortals(portalsJson, buildingIds);
  const { areas, discarded: barriosDiscarded } = parseBarriosDetailed(barriosJson);
  if (barriosDiscarded > 0) {
    console.warn(
      `LOD1: ${barriosDiscarded} elemento(s) del GeoJSON de barrios se descartaron por inválidos.`,
    );
  }
  const enriched = enrichCollection(collection.features, index.byParcel, areas);
  const features: Lod1BuildingFeature[] = enriched;
  const portalsWithoutBarrio = countPortalsWithoutBarrio(index.byParcel, areas);
  const end = performance.now();

  const timings: Lod1EnrichmentTimings = {
    downloadMs: downloaded - start,
    parseMs: parsed - downloaded,
    joinMs: end - parsed,
    totalMs: end - start,
  };
  try {
    performance.measure("lod1-enrichment", { start, end, detail: timings });
  } catch {
    // La instrumentación es opcional.
  }
  return {
    collection: { ...collection, features },
    summary: summarizeEnrichment(enriched),
    portalsWithoutBarrio,
    barriosDiscarded,
    attributions: resolveLod1EnrichmentAttributions(catalogo),
    timings,
  };
}

export type Lod1EnrichmentState = "idle" | "pending" | "ready" | "unavailable";

export type Lod1EnrichmentController = {
  /** Inicia el enriquecimiento si no está en curso ni terminado (reintenta tras un fallo). */
  start: () => void;
  state: () => Lod1EnrichmentState;
};

/**
 * Orquesta el enriquecimiento diferido: la capa no espera; si la carga falla el estado
 * pasa a `unavailable` sin propagar el error y la colección base queda como estaba.
 */
export function createLod1EnrichmentController(hooks: {
  getCollection: () => Lod1Collection | undefined;
  onResult: (result: Lod1EnrichmentResult) => void;
  onStateChange: (state: Lod1EnrichmentState) => void;
  load?: (collection: Lod1Collection) => Promise<Lod1EnrichmentResult>;
  onError?: (error: unknown) => void;
}): Lod1EnrichmentController {
  const load = hooks.load ?? ((collection) => loadLod1Enrichment(collection));
  let state: Lod1EnrichmentState = "idle";
  let running = false;
  const change = (next: Lod1EnrichmentState): void => {
    state = next;
    hooks.onStateChange(next);
  };
  return {
    state: () => state,
    start: (): void => {
      const base = hooks.getCollection();
      if (!base || running || state === "ready") {
        return;
      }
      running = true;
      const fail = (error: unknown): void => {
        try {
          hooks.onError?.(error);
        } catch {
          // Un fallo al informar del error no debe propagarse.
        }
        try {
          change("unavailable");
        } catch {
          state = "unavailable";
        }
      };
      try {
        change("pending");
      } catch (error) {
        fail(error);
        running = false;
        return;
      }
      void load(base)
        .then(
          (result) => {
            try {
              if (hooks.getCollection() !== base) {
                change("idle");
                return;
              }
              hooks.onResult(result);
              change("ready");
            } catch (error) {
              fail(error);
            }
          },
          (error: unknown) => {
            fail(error);
          },
        )
        .finally(() => {
          running = false;
        });
    },
  };
}

export function lod1DwellingColor(
  dwellings: number | null,
  scale: Lod1DwellingScale | null,
): RgbaColor {
  if (dwellings === 0) {
    return DWELLING_ZERO_COLOR;
  }
  if (dwellings === null || !scale || dwellings < 0) {
    return DWELLING_NO_DATA_COLOR;
  }
  for (let index = 0; index < scale.breaks.length; index += 1) {
    const limit = scale.breaks[index];
    if (limit !== undefined && dwellings <= limit) {
      return DWELLING_COLORS[index] ?? DWELLING_NO_DATA_COLOR;
    }
  }
  return DWELLING_COLORS[scale.breaks.length] ?? DWELLING_NO_DATA_COLOR;
}

function dwellingRangeLabel(low: number, high: number): string {
  return low === high ? String(low) : `${low}–${high}`;
}

export function lod1DwellingLegendItems(
  scale: Lod1DwellingScale | null,
): Lod1LegendItem[] {
  if (!scale) {
    return [];
  }
  const items: Lod1LegendItem[] = [];
  if (scale.hasZero) {
    items.push({
      label: "0 inmuebles residenciales",
      color: rgbaCss(DWELLING_ZERO_COLOR),
    });
  }
  for (let index = 0; index < DWELLING_COLORS.length; index += 1) {
    const previousLimit = scale.breaks[index - 1];
    const low = previousLimit === undefined ? scale.min : previousLimit + 1;
    const high = scale.breaks[index] ?? scale.max;
    const color = DWELLING_COLORS[index] ?? DWELLING_NO_DATA_COLOR;
    items.push({ label: dwellingRangeLabel(low, high), color: rgbaCss(color) });
  }
  if (scale.hasMissing) {
    items.push({ label: "Sin dato", color: rgbaCss(DWELLING_NO_DATA_COLOR) });
  }
  return items;
}

export function lod1ConstructionLegendItems(
  scale: Lod1ConstructionScale | null,
): Lod1LegendItem[] {
  if (!scale) {
    return [];
  }
  const items: Lod1LegendItem[] = [];
  for (let index = 0; index < CONSTRUCTION_COLORS.length; index += 1) {
    const previousLimit = scale.breaks[index - 1];
    const low = previousLimit === undefined ? scale.min : previousLimit + 1;
    const high = scale.breaks[index] ?? scale.max;
    const color = CONSTRUCTION_COLORS[index] ?? CONSTRUCTION_NO_DATA_COLOR;
    items.push({ label: dwellingRangeLabel(low, high), color: rgbaCss(color) });
  }
  if (scale.hasMissing) {
    items.push({ label: "Sin dato", color: rgbaCss(CONSTRUCTION_NO_DATA_COLOR) });
  }
  return items;
}

export function lod1Legend(
  mode: Lod1ColorMode,
  dwellingScale: Lod1DwellingScale | null = null,
  constructionScale: Lod1ConstructionScale | null = null,
): Lod1Legend {
  if (mode === "dwellings") {
    return {
      title: "Nº de inmuebles residenciales",
      items: lod1DwellingLegendItems(dwellingScale),
    };
  }
  if (mode === "construction") {
    return {
      title: "Fecha de construcción",
      items: lod1ConstructionLegendItems(constructionScale),
    };
  }
  return { title: "Uso prioritario", items: lod1UseLegendItems() };
}

export function lod1FillColor(
  properties: Lod1BuildingProperties,
  selectedId: string | null,
  colorMode: Lod1ColorMode = "use",
  dwellingScale: Lod1DwellingScale | null = null,
  constructionScale: Lod1ConstructionScale | null = null,
): RgbaColor {
  if (properties.building_id === selectedId) {
    return SELECTED_FILL;
  }
  if (colorMode === "dwellings") {
    return lod1DwellingColor(properties.dwellings, dwellingScale);
  }
  if (colorMode === "construction") {
    return lod1ConstructionColor(properties.construction_year, constructionScale);
  }
  return lod1UseColor(properties.use);
}

export function lod1RenderFeatures(collection: Lod1Collection): Lod1PolygonFeature[] {
  const renderFeatures: Lod1PolygonFeature[] = [];
  for (const feature of collection.features) {
    if (feature.geometry.type === "Polygon") {
      renderFeatures.push({
        type: "Feature",
        geometry: feature.geometry,
        properties: feature.properties,
      });
      continue;
    }
    for (const polygon of feature.geometry.coordinates) {
      renderFeatures.push({
        type: "Feature",
        geometry: { type: "Polygon", coordinates: polygon },
        properties: feature.properties,
      });
    }
  }
  return renderFeatures;
}

/**
 * Fracción del alfa que conservan los edificios fuera del ámbito activo. En 3D es
 * menor porque las caras de cada volumen se dibujan superpuestas y su alfa se acumula.
 */
export const LOD1_ALFA_OTRO_AMBITO = { "2d": 0.5, "3d": 0.25 } as const;

const LOD1_LINE_COLOR: RgbaColor = [46, 62, 52, 90];

export function createLod1Layer(
  collection: Lod1Collection,
  selectedId: string | null,
  onSelect: (buildingId: string | null) => void,
  options: {
    colorMode?: Lod1ColorMode;
    dwellingScale?: Lod1DwellingScale | null;
    constructionScale?: Lod1ConstructionScale | null;
    extruded?: boolean;
    pickable?: boolean;
    overTiles?: boolean;
    /** Ámbito activo: los edificios de los demás se atenúan. */
    ambitoId?: string | null;
  } = {},
): PolygonLayer<Lod1PolygonFeature> {
  const colorMode = options.colorMode ?? "use";
  const dwellingScale = options.dwellingScale ?? null;
  const constructionScale = options.constructionScale ?? null;
  const extruded = options.extruded ?? true;
  const pickable = options.pickable ?? true;
  const overTiles = options.overTiles ?? true;
  const ambitoId = options.ambitoId ?? null;
  const alfaOtroAmbito = LOD1_ALFA_OTRO_AMBITO[extruded ? "3d" : "2d"];
  const ambitoTrigger = ambitoId ? `${ambitoId}:${alfaOtroAmbito}` : "";
  const fillTrigger = `${colorMode}|${selectedId ?? ""}|${
    dwellingScale ? dwellingScale.breaks.join(",") : ""
  }|${constructionScale ? constructionScale.breaks.join(",") : ""}|${ambitoTrigger}`;
  const atenuar = (color: RgbaColor, properties: Lod1BuildingProperties): RgbaColor => {
    if (
      !ambitoId ||
      properties.ambito?.id === ambitoId ||
      properties.building_id === selectedId
    ) {
      return color;
    }
    const [red, green, blue, alpha] = color;
    return [red, green, blue, Math.round(alpha * alfaOtroAmbito)];
  };
  return new PolygonLayer<Lod1PolygonFeature>({
    id: "lod1-noroeste",
    data: lod1RenderFeatures(collection),
    pickable,
    extruded,
    ...(overTiles
      ? {
          parameters: {
            depthCompare: "always",
            depthWriteEnabled: false,
          },
        }
      : {}),
    filled: true,
    stroked: true,
    wireframe: true,
    getPolygon: (feature) => feature.geometry.coordinates as unknown as number[][][],
    getElevation: (feature) => feature.properties.height_m,
    getFillColor: (feature) =>
      atenuar(
        lod1FillColor(
          feature.properties,
          selectedId,
          colorMode,
          dwellingScale,
          constructionScale,
        ),
        feature.properties,
      ),
    getLineColor: (feature) => atenuar(LOD1_LINE_COLOR, feature.properties),
    lineWidthMinPixels: 1,
    elevationScale: 1,
    material: {
      ambient: 0.55,
      diffuse: 0.65,
      shininess: 32,
      specularColor: [60, 64, 70],
    },
    onClick: (info: PickingInfo<Lod1PolygonFeature>) => {
      onSelect(info.object?.properties.building_id ?? null);
      return true;
    },
    updateTriggers: {
      getFillColor: fillTrigger,
      getLineColor: `${ambitoTrigger}|${selectedId ?? ""}`,
    },
  });
}

export function createLod1Overlay(): MapboxOverlay {
  return new MapboxOverlay({ interleaved: true, layers: [] as Layer[] });
}

function uniqueSorted(values: readonly (string | null)[]): string[] {
  return Array.from(
    new Set(values.filter((value): value is string => value !== null && value !== "")),
  ).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * Datos de dirección del edificio. Un edificio con `n_portales` definido está
 * enriquecido (con 0 portales: sin dirección en el CDAU); si no, depende del estado
 * global de la carga diferida (`pending` o `unavailable`).
 */
export function describeLod1Address(
  properties: Lod1BuildingProperties,
  status: Lod1AddressStatus = "pending",
): Lod1AddressInfo {
  if (typeof properties.n_portales !== "number") {
    return { status };
  }
  const portals = Array.isArray(properties.portales) ? properties.portales : [];
  return {
    status: "ready",
    count: properties.n_portales,
    summary: properties.direccion_resumen ?? null,
    barrio: properties.barrio ?? null,
    distrito: properties.distrito ?? null,
    barrioMultiple: properties.barrio_multiple === true,
    barrios: properties.barrios ?? [],
    postalCodes: uniqueSorted(portals.map((portal) => portal.cod_postal)),
    sections: uniqueSorted(portals.map((portal) => portal.seccion_ce)),
    portals,
  };
}

export function describeLod1Building(
  feature: Lod1BuildingFeature,
  addressStatus: Lod1AddressStatus = "pending",
): Lod1Selection {
  const properties = feature.properties;
  return {
    address: describeLod1Address(properties, addressStatus),
    buildingId: properties.building_id,
    gmlId: properties.gml_id,
    use: properties.use,
    useLabel: properties.use_label,
    condition: properties.condition,
    floors: properties.floors,
    height: properties.height_m,
    baseZ: properties.base_z,
    topZ: properties.top_z,
    quality: properties.height_quality,
    footprint: properties.footprint_m2,
    grossArea: properties.gross_area_m2,
    dwellings: properties.dwellings,
    units: properties.units,
    parts: properties.parts,
    volume: properties.volume_m3,
    constructionYear: properties.construction_year,
    cadastreUrl: properties.cadastre_url,
    facadeImageUrl: properties.facade_image_url,
    ambito: properties.ambito ? formatAmbito(properties.ambito) : null,
    ambitoFuente: properties.ambito?.fuente ?? null,
  };
}

function countLabel(value: number | null): string {
  return value === null ? "No disponible" : String(value);
}

/** Catastro informa solo el año de construcción; no se muestra como fecha completa. */
function constructionYearLabel(value: number | null): string {
  return value === null ? "Sin dato" : String(value);
}

export type Lod1FichaSection = {
  id: "identity" | "location" | "use" | "volume" | "source";
  title: string;
  rows: Lod1Attribute[];
};

/**
 * Filas de la ficha que no dependen de la carga diferida de direcciones, agrupadas por
 * tema. El orden va de lo que identifica al edificio a lo que lo describe y, al final,
 * lo que permite comprobarlo. Las filas de dirección, barrio y distrito se insertan
 * después en «Identificación» y «Localización» (ver `renderAddress`).
 */
export function formatLod1Sections(selection: Lod1Selection): Lod1FichaSection[] {
  const cadastreHref =
    selection.cadastreUrl ?? cadastralParcelUrl(selection.buildingId);
  const facadeImageUrl = selection.facadeImageUrl;
  return [
    {
      id: "identity",
      title: "Identificación",
      rows: [
        {
          label: "Referencia catastral",
          value: selection.buildingId,
          href: cadastreHref,
        },
      ],
    },
    {
      id: "location",
      title: "Localización",
      rows: [
        {
          label: "Ámbito",
          value: selection.ambito ?? "No disponible",
          ...(selection.ambitoFuente
            ? { note: `Fuente: ${selection.ambitoFuente}` }
            : {}),
        },
      ],
    },
    {
      id: "use",
      title: "Uso y construcción",
      rows: [
        { label: "Uso prioritario", value: selection.useLabel, help: LOD1_USE_HELP },
        {
          label: "Fecha de construcción",
          value: constructionYearLabel(selection.constructionYear),
        },
        { label: "Inmuebles", value: countLabel(selection.units) },
        { label: "Inmuebles residenciales", value: countLabel(selection.dwellings) },
      ],
    },
    {
      id: "volume",
      title: "Volumen",
      rows: [
        { label: "Plantas sobre rasante", value: countLabel(selection.floors) },
        {
          label: "Altura",
          value: `${numberFormat.format(selection.height)} m`,
          help: LOD1_HEIGHT_HELP,
        },
        {
          label: "Superficie de huella",
          value: `${areaFormat.format(selection.footprint)} m²`,
        },
        {
          label: "Superficie construida",
          value:
            selection.grossArea === null
              ? "No disponible"
              : `${areaFormat.format(selection.grossArea)} m²`,
        },
      ],
    },
    {
      id: "source",
      title: "Fuente y comprobación",
      rows: [
        {
          label: "Imagen de fachada",
          value: facadeImageUrl ? "Ver imagen en el Catastro" : "No disponible",
          ...(facadeImageUrl ? { href: facadeImageUrl } : {}),
        },
        { label: "Partes agregadas", value: String(selection.parts) },
      ],
    },
  ];
}

export function formatLod1Attributes(selection: Lod1Selection): Lod1Attribute[] {
  return formatLod1Sections(selection).flatMap((section) => section.rows);
}

export const LOD1_NO_ADDRESS_MESSAGE = "Sin dirección en el CDAU";
export const LOD1_ADDRESS_PENDING_MESSAGE = "Cargando direcciones del CDAU…";
export const LOD1_ADDRESS_UNAVAILABLE_MESSAGE = "Datos de dirección no disponibles";

/**
 * Texto adicional de los portales (`txt_app`, a veces el nombre del edificio): valores
 * no vacíos tras `trim`, sin duplicados exactos y en el orden de `portales[]`. Se
 * muestra tal como viene del dato.
 */
export function lod1AdditionalInfo(portals: readonly Lod1Portal[]): string | null {
  const values: string[] = [];
  for (const portal of portals) {
    const text = portal.txt_app?.trim() ?? "";
    if (text !== "" && !values.includes(text)) {
      values.push(text);
    }
  }
  return values.length > 0 ? values.join(" · ") : null;
}

/**
 * Filas de dirección y ámbito de un edificio con portales. La «Información adicional»
 * (solo si existe) va justo tras la dirección y antes del barrio, para que el nombre
 * del edificio se lea junto a ella. El barrio y el distrito proceden de DERA; el
 * distrito DERA no equivale al distrito municipal del piloto.
 */
export function formatLod1AddressIdentityRows(
  address: Lod1AddressDetails,
): Lod1Attribute[] {
  const rows: Lod1Attribute[] = [
    {
      label: address.count > 1 ? "Direcciones" : "Dirección",
      value: address.summary ? formatAddressText(address.summary) : "No disponible",
    },
  ];
  const additional = lod1AdditionalInfo(address.portals);
  if (additional !== null) {
    rows.push({ label: "Información adicional", value: additional });
  }
  return rows;
}

export function formatLod1AddressLocationRows(
  address: Lod1AddressDetails,
): Lod1Attribute[] {
  const rows: Lod1Attribute[] = [
    { label: "Barrio (DERA)", value: address.barrio ?? "Sin barrio en DERA" },
  ];
  if (address.barrioMultiple) {
    rows.push({
      label: "Barrios de sus portales (DERA)",
      value: address.barrios.join(", "),
    });
  }
  rows.push(
    { label: "Distrito (DERA)", value: address.distrito ?? "Sin distrito en DERA" },
    {
      label: "Código postal",
      value:
        address.postalCodes.length > 0
          ? address.postalCodes.join(", ")
          : "No disponible",
    },
    {
      label: "Sección censal",
      value:
        address.sections.length > 0 ? address.sections.join(", ") : "No disponible",
    },
  );
  return rows;
}

export function formatLod1AddressRows(address: Lod1AddressDetails): Lod1Attribute[] {
  return [
    ...formatLod1AddressIdentityRows(address),
    ...formatLod1AddressLocationRows(address),
  ];
}

/**
 * Convierte el rótulo en un disparador de ayuda con burbuja (tooltip): hover,
 * foco de teclado y toque/pulsación; se cierra con Escape, al salir o al perder el foco.
 */
function attachHelpTooltip(
  term: HTMLElement,
  label: string,
  help: string,
  tooltipId: string,
): void {
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "lod1-help-trigger";
  trigger.textContent = label;
  trigger.setAttribute("aria-describedby", tooltipId);
  const tooltip = document.createElement("span");
  tooltip.id = tooltipId;
  tooltip.className = "lod1-help-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;
  tooltip.textContent = help;
  term.append(trigger, tooltip);

  let touchInput = false;
  const onDocumentKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      const hadFocus = term.contains(document.activeElement);
      close();
      if (hadFocus) {
        trigger.focus();
      }
    }
  };
  function open(): void {
    tooltip.hidden = false;
    document.addEventListener("keydown", onDocumentKey);
  }
  function close(): void {
    tooltip.hidden = true;
    document.removeEventListener("keydown", onDocumentKey);
  }
  const keyboardFocus = (): boolean => {
    try {
      return trigger.matches(":focus-visible");
    } catch {
      return true;
    }
  };

  trigger.addEventListener("pointerenter", (event) => {
    touchInput = event.pointerType === "touch";
  });
  trigger.addEventListener("mouseenter", () => {
    if (!touchInput) {
      open();
    }
  });
  trigger.addEventListener("mouseleave", () => {
    if (!touchInput) {
      close();
    }
  });
  // Solo el foco de teclado abre la burbuja: el foco por toque o ratón lo gestiona el clic.
  trigger.addEventListener("focus", () => {
    if (keyboardFocus()) {
      open();
    }
  });
  trigger.addEventListener("blur", close);
  trigger.addEventListener("click", () => {
    if (tooltip.hidden) {
      open();
    } else {
      close();
    }
  });
  // Si el elemento se desmonta (nueva selección) con la burbuja abierta, el
  // listener de documento se retira al cerrarla; se cierra también al perder el foco.
}

const ASYNC_ROW_ATTRIBUTE = "data-lod1-async";

function appendAttributeRow(
  list: HTMLElement,
  { label, value, href, help, note }: Lod1Attribute,
  helpId: string | null,
  isAsync = false,
): void {
  const term = document.createElement("dt");
  term.textContent = label;
  if (help && helpId) {
    term.textContent = "";
    term.classList.add("lod1-help-term");
    attachHelpTooltip(term, label, help, helpId);
  }
  const definition = document.createElement("dd");
  if (href) {
    const anchor = document.createElement("a");
    anchor.className = "lod1-attribute-link";
    anchor.href = href;
    anchor.textContent = value;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    if (label === "Referencia catastral") {
      anchor.setAttribute(
        "aria-label",
        `Abrir la referencia catastral ${value} en la Sede Electrónica del Catastro`,
      );
    }
    definition.append(anchor);
  } else {
    definition.textContent = value;
  }
  if (note) {
    const detail = document.createElement("span");
    detail.className = "lod1-attribute-note";
    detail.textContent = note;
    definition.append(" ", detail);
  }
  if (isAsync) {
    term.setAttribute(ASYNC_ROW_ATTRIBUTE, "");
    definition.setAttribute(ASYNC_ROW_ATTRIBUTE, "");
  }
  list.append(term, definition);
}

/**
 * Inserta las filas que dependen de la carga diferida de direcciones: «Dirección» (y la
 * información adicional) al principio de «Identificación», y barrio, distrito, código
 * postal y sección censal al final de «Localización». Solo toca esos nodos (marcados con
 * `data-lod1-async`), de modo que el resto de la ficha y el foco no se alteran.
 */
function renderAddress(container: HTMLElement, selection: Lod1Selection): void {
  for (const node of container.querySelectorAll(`[${ASYNC_ROW_ATTRIBUTE}]`)) {
    node.remove();
  }
  const identity = container.querySelector<HTMLElement>(
    '[data-lod1-section="identity"] dl',
  );
  const location = container.querySelector<HTMLElement>(
    '[data-lod1-section="location"] dl',
  );
  if (!identity || !location) {
    return;
  }
  const address = selection.address;
  const holder = document.createElement("dl");

  if (address.status !== "ready" || address.count === 0) {
    const note =
      address.status === "pending"
        ? LOD1_ADDRESS_PENDING_MESSAGE
        : address.status === "unavailable"
          ? `${LOD1_ADDRESS_UNAVAILABLE_MESSAGE}.`
          : LOD1_NO_ADDRESS_MESSAGE;
    appendAttributeRow(holder, { label: "Dirección", value: note }, null, true);
    identity.prepend(...Array.from(holder.children));
    return;
  }

  for (const row of formatLod1AddressIdentityRows(address)) {
    appendAttributeRow(holder, row, null, true);
  }
  identity.prepend(...Array.from(holder.children));
  const tail = document.createElement("dl");
  for (const row of formatLod1AddressLocationRows(address)) {
    appendAttributeRow(tail, row, null, true);
  }
  location.append(...Array.from(tail.children));
}

export function createLod1SelectionPanel(
  root: HTMLElement,
  options: {
    onClear: () => void;
    onThemeChange?: (mode: Lod1ColorMode) => void;
    onCenter?: () => void;
    onAmbitoChange?: (ambitoId: string) => void;
  },
): Lod1SelectionPanel {
  const panel = root.querySelector<HTMLElement>("#lod1-selection");
  const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
  const message = root.querySelector<HTMLElement>("#lod1-selection-status");
  const announcement = root.querySelector<HTMLElement>("#lod1-selection-announcement");
  const centerButton = root.querySelector<HTMLButtonElement>(
    '[data-lod1-action="center"]',
  );
  const closeButton = root.querySelector<HTMLButtonElement>(
    '[data-lod1-action="close"]',
  );
  const ambitoSelect = root.querySelector<HTMLSelectElement>("#lod1-ambito-select");
  const ambitosNotice = root.querySelector<HTMLElement>("#lod1-ambitos-notice");
  const panelToggle = root.querySelector<HTMLButtonElement>("#lod1-panel-toggle");
  const themeButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-lod1-theme]"),
  );
  const legendContainer = root.querySelector<HTMLDetailsElement>(".lod1-legend");
  const legendTitle = root.querySelector<HTMLElement>("#lod1-legend-title");
  const legendList = root.querySelector<HTMLElement>("#lod1-legend-list");
  const addressNotice = root.querySelector<HTMLElement>("#lod1-address-notice");

  if (!panel || !fields || !message) {
    throw new Error("No se encontró el panel LOD1 del visor.");
  }

  // En pantallas pequeñas la leyenda empieza plegada para dejar espacio al mapa.
  if (
    legendContainer &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(min-width: 741px)").matches
  ) {
    legendContainer.open = true;
  }

  let enabled = false;
  let openState = true;
  let shownBuildingId: string | null = null;

  const syncVisibility = (): void => {
    panel.hidden = !(enabled && openState);
    panelToggle?.setAttribute("aria-expanded", String(enabled && openState));
  };

  const clear = (nextMessage: string = DEFAULT_MESSAGE): void => {
    fields.replaceChildren();
    shownBuildingId = null;
    message.textContent = nextMessage;
    message.hidden = false;
    if (announcement) {
      announcement.textContent = "";
    }
  };

  const renderSelection = (selection: Lod1Selection): void => {
    fields.replaceChildren();
    let helpCount = 0;
    for (const section of formatLod1Sections(selection)) {
      const wrapper = document.createElement("section");
      wrapper.className = "lod1-ficha-section";
      wrapper.dataset.lod1Section = section.id;
      const heading = document.createElement("h3");
      heading.className = "lod1-address-heading";
      heading.id = `lod1-section-${section.id}`;
      heading.textContent = section.title;
      const list = document.createElement("dl");
      list.className = "lod1-attributes";
      list.setAttribute("aria-labelledby", heading.id);
      for (const row of section.rows) {
        if (row.help) {
          helpCount += 1;
        }
        appendAttributeRow(list, row, row.help ? `lod1-help-${helpCount}` : null);
      }
      wrapper.append(heading, list);
      fields.append(wrapper);
    }
    renderAddress(fields, selection);
    shownBuildingId = selection.buildingId;
  };

  const setLegend = (legend: Lod1Legend): void => {
    if (legendTitle) {
      legendTitle.textContent = legend.title;
    }
    if (!legendList) {
      return;
    }
    legendList.replaceChildren();
    for (const item of legend.items) {
      const entry = document.createElement("li");
      const swatch = document.createElement("span");
      swatch.className = "lod1-legend-swatch";
      swatch.style.background = item.color;
      entry.append(swatch, item.label);
      legendList.append(entry);
    }
  };

  const setTheme = (mode: Lod1ColorMode): void => {
    for (const button of themeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.lod1Theme === mode));
    }
  };

  const setAmbitos = (
    loaded: readonly Lod1Ambito[],
    unavailable: readonly Lod1Ambito[],
  ): void => {
    if (ambitoSelect) {
      const previous = ambitoSelect.value;
      ambitoSelect.replaceChildren();
      for (const ambito of loaded) {
        const option = document.createElement("option");
        option.value = ambito.id;
        option.textContent = formatAmbito(ambito);
        ambitoSelect.append(option);
      }
      if (loaded.some((ambito) => ambito.id === previous)) {
        ambitoSelect.value = previous;
      }
    }
    if (ambitosNotice) {
      ambitosNotice.hidden = unavailable.length === 0;
      ambitosNotice.textContent =
        unavailable.length === 0
          ? ""
          : `Ámbitos no disponibles: ${unavailable.map((ambito) => ambito.nombre).join(", ")}.`;
    }
  };

  for (const button of themeButtons) {
    button.addEventListener("click", () => {
      const mode = button.dataset.lod1Theme;
      if (mode !== "use" && mode !== "dwellings" && mode !== "construction") {
        return;
      }
      setTheme(mode);
      options.onThemeChange?.(mode);
    });
  }

  /** Deselecciona (si hay selección) y avisa al visor para repintar la capa. */
  const deselect = (): boolean => {
    if (shownBuildingId === null) {
      return false;
    }
    clear();
    options.onClear();
    return true;
  };
  panel.addEventListener("keydown", (event: KeyboardEvent) => {
    // Escape dentro de una ayuda solo cierra la burbuja.
    if (
      event.key !== "Escape" ||
      (event.target instanceof Element && event.target.closest(".lod1-help-term"))
    ) {
      return;
    }
    if (deselect()) {
      event.preventDefault();
      const active = document.activeElement;
      if (!active || active === document.body || !panel.contains(active)) {
        panelToggle?.focus();
      }
    }
  });
  centerButton?.addEventListener("click", () => {
    options.onCenter?.();
  });
  ambitoSelect?.addEventListener("change", () => {
    options.onAmbitoChange?.(ambitoSelect.value);
  });
  panelToggle?.addEventListener("click", () => {
    if (!enabled) {
      return;
    }
    openState = !openState;
    if (!openState) {
      deselect();
    }
    syncVisibility();
  });
  closeButton?.addEventListener("click", () => {
    if (!enabled) {
      return;
    }
    openState = false;
    deselect();
    syncVisibility();
    panelToggle?.focus();
  });

  clear();
  syncVisibility();

  return {
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      if (!nextEnabled) {
        clear();
      }
      syncVisibility();
    },
    setOpen: (nextOpen: boolean): void => {
      openState = nextOpen;
      syncVisibility();
    },
    isOpen: (): boolean => enabled && openState,
    show: (selection: Lod1Selection): void => {
      if (!enabled) {
        return;
      }
      renderSelection(selection);
      message.hidden = true;
      if (announcement) {
        announcement.textContent = `Edificio ${selection.buildingId} seleccionado.`;
      }
      openState = true;
      syncVisibility();
    },
    update: (selection: Lod1Selection): void => {
      if (enabled && shownBuildingId === selection.buildingId) {
        // Solo las filas de dirección: el resto de la ficha (y el foco) no se toca.
        renderAddress(fields, selection);
      }
    },
    setAddressStatus: (status: Lod1AddressStatus | "ready"): void => {
      if (!addressNotice) {
        return;
      }
      addressNotice.hidden = status !== "unavailable";
      addressNotice.textContent =
        status === "unavailable" ? `${LOD1_ADDRESS_UNAVAILABLE_MESSAGE}.` : "";
    },
    clear,
    setLegend,
    setTheme,
    setAmbitos,
    setAmbito: (id: string): void => {
      if (ambitoSelect) {
        ambitoSelect.value = id;
      }
    },
  };
}
