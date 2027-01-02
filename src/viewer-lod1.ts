import { PathLayer, PolygonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";
import {
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
  SELECTED_FILL,
  lod1UseColor,
  lod1UseLabel,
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
  lod1Clase,
  lod1ConstructionColor,
  lod1DwellingScale,
  type Lod1DwellingScale,
} from "./viewer-lod1-scale";

export { lod1ConstructionColor, lod1DwellingScale, type Lod1DwellingScale };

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

export type Lod1Attribute = {
  label: string;
  value: string;
  href?: string;
  /** Texto secundario visible bajo el valor. */
  note?: string;
  /** Ayuda contextual del campo, mostrada bajo demanda. */
  help?: string;
};

/** Ficha del edificio seleccionado, sobre el mapa. */
export type Lod1SelectionPanel = {
  setEnabled: (enabled: boolean) => void;
  isOpen: () => boolean;
  show: (selection: Lod1Selection) => void;
  /** Actualiza las direcciones de la ficha abierta sin rehacer el resto. */
  update: (selection: Lod1Selection) => void;
  setAddressStatus: (status: Lod1AddressStatus | "ready") => void;
  /** Nota del edificio seleccionado que no cumple los filtros activos. */
  setFueraDeFiltros: (fuera: boolean) => void;
  clear: () => void;
};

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
  return DWELLING_COLORS[lod1Clase(dwellings, scale.breaks)] ?? DWELLING_NO_DATA_COLOR;
}

export function lod1FillColor(
  properties: Lod1BuildingProperties,
  selectedId: string | null,
  colorMode: Lod1ColorMode = "use",
  dwellingScale: Lod1DwellingScale | null = null,
): RgbaColor {
  if (properties.building_id === selectedId) {
    return SELECTED_FILL;
  }
  if (colorMode === "dwellings") {
    return lod1DwellingColor(properties.dwellings, dwellingScale);
  }
  if (colorMode === "construction") {
    return lod1ConstructionColor(properties.construction_year);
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

/**
 * Edificios del ámbito que no cumplen los filtros: gris neutro sin color temático. En 3D
 * con menos alfa, por la misma acumulación que en los de otro ámbito.
 */
const LOD1_RELLENO_NO_CUMPLE: Record<"2d" | "3d", RgbaColor> = {
  "2d": [200, 200, 200, 150],
  "3d": [200, 200, 200, 70],
};
const LOD1_LINEA_NO_CUMPLE: RgbaColor = [110, 110, 110, 130];
/** Borde de los que cumplen; en 3D el ancho no se aplica y los distingue el color. */
const LOD1_LINEA_CUMPLE: RgbaColor = [16, 26, 20, 235];
/** En metros, con mínimo fino: de lejos no tapa el color de los edificios pequeños. */
const LOD1_ANCHO_CUMPLE = 2;
const LOD1_ANCHO_MINIMO_PX = 0.4;

type ListaDeDibujo = {
  ambitoId: string | null;
  destacados: ReadonlySet<string> | null;
  data: Lod1PolygonFeature[];
  version: number;
};

/**
 * Lista de dibujo de cada colección. Solo se rehace al cambiar los filtros o el ámbito:
 * con la misma lista, deck.gl no vuelve a teselar al seleccionar o cambiar de temática.
 */
const listasDeDibujo = new WeakMap<Lod1Collection, ListaDeDibujo>();
let versionDeLista = 0;

/** La capa no tiene prueba de profundidad: los que cumplen van al final. */
function listaDeDibujo(
  collection: Lod1Collection,
  ambitoId: string | null,
  destacados: ReadonlySet<string> | null,
): ListaDeDibujo {
  const previa = listasDeDibujo.get(collection);
  // Sin filtros el orden no depende del ámbito.
  if (
    previa &&
    previa.destacados === destacados &&
    (!destacados || previa.ambitoId === ambitoId)
  ) {
    return previa;
  }
  const partes = lod1RenderFeatures(collection);
  const cumple = (feature: Lod1PolygonFeature): boolean =>
    destacados!.has(feature.properties.building_id);
  versionDeLista += 1;
  const lista: ListaDeDibujo = {
    ambitoId,
    destacados,
    data: destacados
      ? [...partes.filter((parte) => !cumple(parte)), ...partes.filter(cumple)]
      : partes,
    version: versionDeLista,
  };
  listasDeDibujo.set(collection, lista);
  return lista;
}

export function createLod1Layer(
  collection: Lod1Collection,
  selectedId: string | null,
  onSelect: (buildingId: string | null) => void,
  options: {
    colorMode?: Lod1ColorMode;
    dwellingScale?: Lod1DwellingScale | null;
    extruded?: boolean;
    pickable?: boolean;
    overTiles?: boolean;
    /** Ámbito activo: los edificios de los demás se atenúan. */
    ambitoId?: string | null;
    /** Con filtros, los edificios del ámbito que los cumplen; sin filtros, `null`. */
    destacados?: ReadonlySet<string> | null;
  } = {},
): PolygonLayer<Lod1PolygonFeature> {
  const colorMode = options.colorMode ?? "use";
  const dwellingScale = options.dwellingScale ?? null;
  const extruded = options.extruded ?? true;
  const pickable = options.pickable ?? true;
  const overTiles = options.overTiles ?? true;
  const ambitoId = options.ambitoId ?? null;
  const destacados = options.destacados ?? null;
  const alfaOtroAmbito = LOD1_ALFA_OTRO_AMBITO[extruded ? "3d" : "2d"];
  const lista = listaDeDibujo(collection, ambitoId, destacados);
  const ambitoTrigger = ambitoId ? `${ambitoId}:${alfaOtroAmbito}` : "";
  const fillTrigger = `${colorMode}|${selectedId ?? ""}|${
    dwellingScale ? dwellingScale.breaks.join(",") : ""
  }|${ambitoTrigger}`;
  const filtrosTrigger = destacados ? `|filtros:${lista.version}` : "";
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
  const cumple = (properties: Lod1BuildingProperties): boolean =>
    Boolean(destacados?.has(properties.building_id));
  /** Del ámbito activo y fuera de los filtros; el seleccionado conserva su aspecto. */
  const descartado = (properties: Lod1BuildingProperties): boolean =>
    destacados !== null &&
    properties.ambito?.id === ambitoId &&
    properties.building_id !== selectedId &&
    !cumple(properties);
  return new PolygonLayer<Lod1PolygonFeature>({
    id: "lod1-noroeste",
    data: lista.data,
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
      descartado(feature.properties)
        ? LOD1_RELLENO_NO_CUMPLE[extruded ? "3d" : "2d"]
        : atenuar(
            lod1FillColor(feature.properties, selectedId, colorMode, dwellingScale),
            feature.properties,
          ),
    getLineColor: (feature) => {
      if (descartado(feature.properties)) return LOD1_LINEA_NO_CUMPLE;
      return cumple(feature.properties)
        ? LOD1_LINEA_CUMPLE
        : atenuar(LOD1_LINE_COLOR, feature.properties);
    },
    // Sin filtros no se tocan los anchos: la capa queda como antes.
    ...(destacados
      ? {
          getLineWidth: (feature: Lod1PolygonFeature) =>
            cumple(feature.properties) ? LOD1_ANCHO_CUMPLE : 1,
          lineWidthMaxPixels: 3,
        }
      : {}),
    lineWidthMinPixels: destacados ? LOD1_ANCHO_MINIMO_PX : 1,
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
      getFillColor: `${fillTrigger}${filtrosTrigger}`,
      getLineColor: `${ambitoTrigger}|${selectedId ?? ""}${filtrosTrigger}`,
      ...(destacados ? { getLineWidth: filtrosTrigger } : {}),
    },
  });
}

const ZONA_LINEA: RgbaColor = [16, 26, 20, 255];
const ZONA_HALO: RgbaColor = [255, 255, 255, 235];
const ZONA_PRIMER_VERTICE: RgbaColor = [255, 196, 0, 255];

type Vertice = [number, number];
type TrazoZona = { path: Vertice[]; color: RgbaColor; ancho: number };

/** Un punto es un trazo de un centímetro con extremos redondos. */
const MINIMO_TRAZO = 1e-7;

const TRAZO_INVISIBLE: TrazoZona = {
  path: [
    [0, 0],
    [MINIMO_TRAZO, 0],
  ],
  color: [0, 0, 0, 0],
  ancho: 1,
};

function trazosDeContorno(vertices: readonly Vertice[]): TrazoZona[] {
  if (vertices.length < 2) return [];
  // Con tres vértices o más, el polígono se ve cerrado.
  const path = vertices.length > 2 ? [...vertices, vertices[0]!] : [...vertices];
  return [
    { path, color: ZONA_HALO, ancho: 7 },
    { path, color: ZONA_LINEA, ancho: 3 },
  ];
}

function trazosDeVertice([lon, lat]: Vertice, indice: number): TrazoZona[] {
  const path: Vertice[] = [
    [lon, lat],
    [lon + MINIMO_TRAZO, lat],
  ];
  const [color, ancho] = indice === 0 ? [ZONA_PRIMER_VERTICE, 16] : [ZONA_HALO, 9];
  return [
    { path, color: ZONA_LINEA, ancho: ancho + 4 },
    { path, color, ancho },
  ];
}

/**
 * Contorno de la zona aplicada y borrador en curso: línea oscura con halo claro, sin
 * prueba de profundidad para verse sobre los edificios en 2D y 3D. Todo va en una capa:
 * su primer dibujo compila shaders y puede parar el mapa cerca de un segundo.
 */
export function createLod1ZonaLayers(
  zona: readonly Vertice[] | null,
  borrador: readonly Vertice[] | null,
): Layer[] {
  const trazos = [
    ...trazosDeContorno(zona ?? []),
    ...trazosDeContorno(borrador ?? []),
    ...(borrador ?? []).flatMap(trazosDeVertice),
  ];
  // Ese primer dibujo se adelanta a la apertura del panel, con un trazo que no se ve.
  if (borrador?.length === 0) trazos.push(TRAZO_INVISIBLE);
  if (trazos.length === 0) return [];
  return [
    new PathLayer<TrazoZona>({
      id: "zona-dibujada",
      data: trazos,
      pickable: false,
      parameters: { depthCompare: "always", depthWriteEnabled: false },
      getPath: (trazo) => trazo.path,
      getColor: (trazo) => trazo.color,
      getWidth: (trazo) => trazo.ancho,
      widthUnits: "pixels",
      billboard: true,
      jointRounded: true,
      capRounded: true,
    }),
  ];
}

/** Duración máxima de una pulsación que selecciona; deck.gl la limita a 250 ms. */
export const PULSACION_MAX_MS = 1000;

export function createLod1Overlay(): MapboxOverlay {
  return new MapboxOverlay({
    interleaved: true,
    layers: [] as Layer[],
    eventRecognizerOptions: { click: { time: PULSACION_MAX_MS } },
  });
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
  id: "building" | "other";
  title: string;
  /** Procedencia de las filas del grupo. */
  source: string;
  rows: Lod1Attribute[];
};

/** Calidad de la altura tal como se muestra, sin explicar su causa. */
function heightQualityNote(quality: string | null): string | null {
  return quality === "baja" || quality === "suficiente" ? `Calidad: ${quality}` : null;
}

/**
 * Filas de la ficha que no dependen de la carga diferida de direcciones: lo esencial
 * («building») y lo que queda dentro de «Más datos» («other»). Las filas del CDAU y de
 * DERA se insertan después (ver `renderAddress`).
 */
export function formatLod1Sections(selection: Lod1Selection): Lod1FichaSection[] {
  const cadastreHref =
    selection.cadastreUrl ?? cadastralParcelUrl(selection.buildingId);
  const facadeImageUrl = selection.facadeImageUrl;
  const quality = heightQualityNote(selection.quality);
  return [
    {
      id: "building",
      title: "Datos del edificio",
      source: "Catastro y altimetría",
      rows: [
        {
          label: "Referencia catastral",
          value: selection.buildingId,
          href: cadastreHref,
        },
        { label: "Uso prioritario", value: selection.useLabel, help: LOD1_USE_HELP },
        {
          label: "Año de construcción",
          value: constructionYearLabel(selection.constructionYear),
        },
        {
          label: "Altura",
          value: `${numberFormat.format(selection.height)} m`,
          help: LOD1_HEIGHT_HELP,
          ...(quality ? { note: quality } : {}),
        },
        { label: "Plantas sobre rasante", value: countLabel(selection.floors) },
        { label: "Inmuebles residenciales", value: countLabel(selection.dwellings) },
      ],
    },
    {
      id: "other",
      title: "Otros datos",
      source: "Catastro y registro de ámbitos",
      rows: [
        {
          label: "Ámbito",
          value: selection.ambito ?? "No disponible",
          ...(selection.ambitoFuente
            ? { note: `Fuente: ${selection.ambitoFuente}` }
            : {}),
        },
        { label: "Inmuebles", value: countLabel(selection.units) },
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

/** Barrio y distrito de los portales, según DERA. */
export function formatLod1AddressDeraRows(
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
  rows.push({
    label: "Distrito (DERA)",
    value: address.distrito ?? "Sin distrito en DERA",
  });
  return rows;
}

/** Código postal y sección censal de los portales, según el CDAU. */
export function formatLod1AddressPostalRows(
  address: Lod1AddressDetails,
): Lod1Attribute[] {
  return [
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
  ];
}

export function formatLod1AddressLocationRows(
  address: Lod1AddressDetails,
): Lod1Attribute[] {
  return [
    ...formatLod1AddressDeraRows(address),
    ...formatLod1AddressPostalRows(address),
  ];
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
 * Pone las direcciones en la ficha: la cabecera, el grupo del CDAU y, en «Más datos»,
 * el código postal, la sección censal, el barrio y el distrito. Solo toca esos nodos,
 * de modo que el foco y el desplegable no se alteran cuando los datos llegan tarde.
 */
function renderAddress(panel: HTMLElement, selection: Lod1Selection): void {
  for (const node of panel.querySelectorAll(`[${ASYNC_ROW_ATTRIBUTE}]`)) {
    node.remove();
  }
  const group = (id: string): HTMLElement =>
    panel.querySelector<HTMLElement>(`[data-lod1-section="${id}"]`)!;
  const append = (id: string, rows: readonly Lod1Attribute[]): void => {
    const list = group(id).querySelector<HTMLElement>("dl")!;
    for (const row of rows) {
      appendAttributeRow(list, row, null, true);
    }
  };
  const address = selection.address;
  const details = address.status === "ready" && address.count > 0 ? address : null;
  const heading = details?.summary ? formatAddressText(details.summary) : null;

  panel.querySelector("#lod1-selection-kicker")!.textContent = heading
    ? details!.count > 1
      ? "Direcciones"
      : "Dirección"
    : "Referencia catastral";
  panel.querySelector("#lod1-selection-heading")!.textContent =
    heading ?? selection.buildingId;

  for (const id of ["postal", "dera"]) {
    group(id).hidden = details === null;
  }
  if (!details) {
    const note = document.createElement("p");
    note.className = "gemelo-ficha-estado";
    note.setAttribute(ASYNC_ROW_ATTRIBUTE, "");
    note.textContent =
      address.status === "pending"
        ? LOD1_ADDRESS_PENDING_MESSAGE
        : address.status === "unavailable"
          ? `${LOD1_ADDRESS_UNAVAILABLE_MESSAGE}.`
          : LOD1_NO_ADDRESS_MESSAGE;
    group("address").querySelector("dl")!.before(note);
    return;
  }
  // La dirección ya encabeza la ficha: no se repite en las filas.
  append("address", formatLod1AddressIdentityRows(details).slice(heading ? 1 : 0));
  append("postal", formatLod1AddressPostalRows(details));
  append("dera", formatLod1AddressDeraRows(details));
}

/** Grupo de la ficha: encabezado, filas y, en texto, su fuente. */
function createFichaGroup(
  id: string,
  title: string,
  source: string,
): { wrapper: HTMLElement; list: HTMLElement } {
  const wrapper = document.createElement("section");
  wrapper.className = "lod1-ficha-section";
  wrapper.dataset.lod1Section = id;
  const heading = document.createElement("h3");
  heading.className = "lod1-address-heading";
  heading.id = `lod1-section-${id}`;
  heading.textContent = title;
  const list = document.createElement("dl");
  list.className = "lod1-attributes";
  list.setAttribute("aria-labelledby", heading.id);
  const footer = document.createElement("p");
  footer.className = "gemelo-fuente";
  footer.textContent = `Fuente: ${source}`;
  wrapper.append(heading, list, footer);
  return { wrapper, list };
}

export function createLod1SelectionPanel(
  root: HTMLElement,
  options: { onClose: () => void },
): Lod1SelectionPanel {
  const panel = root.querySelector<HTMLElement>("#lod1-selection");
  const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
  const closeButton = root.querySelector<HTMLButtonElement>(
    '[data-lod1-action="close"]',
  );
  const addressNotice = root.querySelector<HTMLElement>("#lod1-address-notice");
  // Fuera de los campos de la ficha: sobrevive a la llegada tardía de las direcciones.
  const filterNote = root.querySelector<HTMLElement>("#lod1-selection-filtro");
  const setFueraDeFiltros = (fuera: boolean): void => {
    if (filterNote) filterNote.hidden = !fuera;
  };

  if (!panel || !fields) {
    throw new Error("No se encontró la ficha LOD1 del visor.");
  }

  let enabled = false;
  let shownBuildingId: string | null = null;

  const clear = (): void => {
    fields.replaceChildren();
    setFueraDeFiltros(false);
    shownBuildingId = null;
    panel.hidden = true;
  };

  const renderSelection = (selection: Lod1Selection): void => {
    const [building, other] = formatLod1Sections(selection) as [
      Lod1FichaSection,
      Lod1FichaSection,
    ];
    let helpCount = 0;
    const fill = (section: Lod1FichaSection): HTMLElement => {
      const { wrapper, list } = createFichaGroup(
        section.id,
        section.title,
        section.source,
      );
      for (const row of section.rows) {
        if (row.help) {
          helpCount += 1;
        }
        appendAttributeRow(list, row, row.help ? `lod1-help-${helpCount}` : null);
      }
      return wrapper;
    };
    const address = createFichaGroup("address", "Dirección", "CDAU").wrapper;
    address.querySelector("h3")!.classList.add("visually-hidden");
    const more = document.createElement("details");
    more.className = "gemelo-ficha-mas";
    const summary = document.createElement("summary");
    summary.textContent = "Más datos";
    more.append(
      summary,
      createFichaGroup("postal", "Dirección postal", "CDAU").wrapper,
      createFichaGroup("dera", "Barrio y distrito", "DERA").wrapper,
      fill(other),
    );
    fields.replaceChildren(address, fill(building), more);
    renderAddress(panel, selection);
    shownBuildingId = selection.buildingId;
  };

  closeButton?.addEventListener("click", () => {
    if (shownBuildingId !== null) {
      options.onClose();
    }
  });

  clear();

  return {
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      if (!nextEnabled) {
        clear();
      }
    },
    isOpen: (): boolean => !panel.hidden,
    show: (selection: Lod1Selection): void => {
      if (!enabled) {
        return;
      }
      renderSelection(selection);
      panel.hidden = false;
    },
    update: (selection: Lod1Selection): void => {
      if (enabled && shownBuildingId === selection.buildingId) {
        renderAddress(panel, selection);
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
    setFueraDeFiltros,
    clear,
  };
}
