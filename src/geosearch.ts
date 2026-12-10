export type GeoCandidate = {
  id: string;
  type: string;
  label: string;
  detail: string;
  municipality: string;
};

export type SearchCoordinate = {
  longitude: number;
  latitude: number;
};

export type GeoSearchResult = {
  id: string;
  type: string;
  label: string;
  detail: string;
  geometry: GeoJSON.Geometry | null;
  coordinate: SearchCoordinate | null;
  queryCoordinate: SearchCoordinate | null;
  source: "text" | "cadastral" | "reverse";
};

type JsonRecord = Record<string, unknown>;

const GEOCODER_URL = "https://www.cartociudad.es/geocoder/api/geocoder";
const CORDOBA_CODES = new Set(["14021"]);

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function firstString(record: JsonRecord, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function propertiesOf(value: unknown): JsonRecord {
  const record = asRecord(value);
  return asRecord(record?.properties) ?? record ?? {};
}

function municipalityOf(record: JsonRecord): string {
  return firstString(record, [
    "municipio",
    "muni",
    "municipality",
    "municipioName",
    "municipalityName",
  ]);
}

function isCordoba(record: JsonRecord): boolean {
  const municipality = municipalityOf(record)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
  const code = firstString(record, [
    "muniCode",
    "municipioCode",
    "municipalityCode",
    "codigoMunicipio",
  ]);
  return municipality === "cordoba" || CORDOBA_CODES.has(code);
}

function candidatesFrom(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const record = asRecord(payload);
  if (!record) return [];
  for (const key of ["candidates", "results", "features", "items"]) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  return [];
}

function normalizeCandidate(value: unknown): GeoCandidate | null {
  const record = propertiesOf(value);
  if (!isCordoba(record)) return null;
  const id = firstString(record, ["id", "identifier", "refCatastral", "refcatastral"]);
  const rawType = firstString(record, ["type", "tipo", "category"]) || "place";
  const cadastralReference = firstString(record, ["refCatastral", "refcatastral"]);
  const type =
    cadastralReference || rawType.toLowerCase().includes("refcatastral")
      ? "refcatastral"
      : rawType;
  const label = firstString(record, [
    "label",
    "address",
    "name",
    "text",
    "nombre",
    "toponym",
  ]);
  if (!id || !label) return null;
  const municipality = municipalityOf(record) || "Córdoba";
  const detail = [
    firstString(record, [
      "typeName",
      "tipoNombre",
      "categoryName",
      "poblacion",
      "localidad",
    ]),
    municipality,
    firstString(record, ["provincia", "province"]),
  ]
    .filter(Boolean)
    .join(" · ");
  return { id, type, label, detail, municipality };
}

export function parseCoordinates(query: string): SearchCoordinate | null {
  const match = query
    .trim()
    .match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/);
  if (!match) return null;
  const longitude = Number(match[1].replace(",", "."));
  const latitude = Number(match[2].replace(",", "."));
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90)
    return null;
  return { longitude, latitude };
}

export function isCadastralReference(query: string): boolean {
  const normalized = query.trim().replace(/\s+/g, "");

  return (
    /^[0-9A-Z]{14,20}$/i.test(normalized) &&
    /\d/.test(normalized) &&
    /[A-Z]/i.test(normalized)
  );
}

async function requestJson(url: URL, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`CartoCiudad respondió HTTP ${response.status}.`);
  return response.json() as Promise<unknown>;
}

function endpoint(path: string): URL {
  return new URL(`${GEOCODER_URL}/${path}`);
}

export async function searchCartoCiudad(
  query: string,
  signal?: AbortSignal,
): Promise<GeoCandidate[]> {
  const url = endpoint("candidates");
  url.searchParams.set("q", query);
  url.searchParams.set("municipio_filter", "Córdoba");
  url.searchParams.set("limit", "8");
  const payload = await requestJson(url, signal);
  return candidatesFrom(payload)
    .map(normalizeCandidate)
    .filter((candidate): candidate is GeoCandidate => candidate !== null)
    .filter(
      (candidate) => !isCadastralReference(query) || candidate.type === "refcatastral",
    )
    .slice(0, 8);
}

function featureProperties(payload: unknown): JsonRecord {
  const record = asRecord(payload);
  if (record?.type === "Feature") return asRecord(record.properties) ?? {};
  if (record?.type === "FeatureCollection" && Array.isArray(record.features)) {
    const feature = asRecord(record.features[0]);
    return asRecord(feature?.properties) ?? {};
  }
  return propertiesOf(payload);
}

function geometryFrom(payload: unknown): GeoJSON.Geometry | null {
  const record = asRecord(payload);
  if (!record) return null;
  if (record.type === "Feature" && asRecord(record.geometry)) {
    return record.geometry as GeoJSON.Geometry;
  }
  if (record.type === "FeatureCollection" && Array.isArray(record.features)) {
    const feature = asRecord(record.features[0]);
    return asRecord(feature?.geometry) as GeoJSON.Geometry | null;
  }
  if (
    record.type &&
    [
      "Point",
      "MultiPoint",
      "LineString",
      "MultiLineString",
      "Polygon",
      "MultiPolygon",
      "GeometryCollection",
    ].includes(String(record.type))
  ) {
    return record as unknown as GeoJSON.Geometry;
  }
  const nested = record.result ?? record.feature ?? record.data;
  return nested === payload ? null : geometryFrom(nested);
}

function coordinateFrom(record: JsonRecord): SearchCoordinate | null {
  const longitude = Number(record.lon ?? record.lng ?? record.longitude);
  const latitude = Number(record.lat ?? record.latitude ?? record.y);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90)
    return null;
  return { longitude, latitude };
}

export async function resolveCartoCandidate(
  candidate: GeoCandidate,
  source: "text" | "cadastral" = "text",
  signal?: AbortSignal,
): Promise<GeoSearchResult> {
  const url = endpoint("find");
  url.searchParams.set("id", candidate.id);
  url.searchParams.set("type", candidate.type);
  url.searchParams.set("outputformat", "geojson");
  const payload = await requestJson(url, signal);
  const record = featureProperties(payload);
  if (!isCordoba(record)) {
    throw new Error(
      "CartoCiudad no ha permitido verificar que el resultado pertenece al municipio de Córdoba.",
    );
  }
  const geometry = geometryFrom(payload);
  const coordinate = coordinateFrom(record);
  if (!geometry && !coordinate) {
    throw new Error(
      "CartoCiudad no ha devuelto una geometría o coordenadas utilizables.",
    );
  }
  return {
    id: candidate.id,
    type: candidate.type,
    label:
      firstString(record, ["label", "address", "name", "nombre"]) || candidate.label,
    detail: candidate.detail,
    geometry,
    coordinate,
    queryCoordinate: null,
    source,
  };
}

export async function reverseGeocode(
  coordinate: SearchCoordinate,
  signal?: AbortSignal,
): Promise<GeoSearchResult> {
  const url = endpoint("reverseGeocode");
  url.searchParams.set("lon", String(coordinate.longitude));
  url.searchParams.set("lat", String(coordinate.latitude));
  const payload = await requestJson(url, signal);
  const record = propertiesOf(payload);
  if (!isCordoba(record)) {
    throw new Error(
      "No se ha encontrado una dirección verificable dentro del municipio de Córdoba para estas coordenadas.",
    );
  }
  const resultCoordinate = coordinateFrom(record);
  const geometry = geometryFrom(payload);
  const label = firstString(record, ["label", "address", "name", "nombre", "toponym"]);
  if (!label)
    throw new Error(
      "CartoCiudad no ha devuelto una dirección o entidad identificable.",
    );
  return {
    id: firstString(record, ["id", "identifier"]) || label,
    type: firstString(record, ["type", "tipo"]) || "reverse",
    label,
    detail: [
      firstString(record, ["typeName", "tipoNombre"]),
      municipalityOf(record),
      firstString(record, ["provincia"]),
    ]
      .filter(Boolean)
      .join(" · "),
    geometry,
    coordinate: resultCoordinate,
    queryCoordinate: coordinate,
    source: "reverse",
  };
}
