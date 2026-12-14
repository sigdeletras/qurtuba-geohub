export type GeoCandidate = {
  id: string;
  type: string;
  label: string;
  detail: string;
  municipality: string;
  countryCode?: string;
  portalNumber?: string;
  cadastralReference?: string;
  cadastralAddress?: string;
  postalCode?: string;
  province?: string;
  population?: string;
  roadType?: string;
  extension?: string;
  address?: string;
  meta?: string;
  properties?: Record<string, string>;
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
  meta?: string;
  geometry: GeoJSON.Geometry | null;
  coordinate: SearchCoordinate | null;
  queryCoordinate: SearchCoordinate | null;
  source: "text" | "cadastral" | "reverse";
  countryCode?: string;
  cadastralReference?: string;
  properties?: Record<string, string>;
};

export type CandidateMetaInput = {
  type: string;
  label?: string;
  postalCode?: string;
  population?: string;
  province?: string;
  municipality?: string;
  cadastralReference?: string;
  cadastralAddress?: string;
};

type JsonRecord = Record<string, unknown>;

const GEOCODER_URL = "https://www.cartociudad.es/geocoder/api/geocoder";
const CORDOBA_CODES = new Set(["14021"]);

// BBOX calculada sobre el MultiPolygon municipal IGN, colección administrativeunit,
// entidad 1174700 (nationalcode 34011414021), en OGC:CRS84 (longitud, latitud).
// Fuente: OGC API Features del IGN, entidad municipal 1174700.
export const CORDOBA_BBOX = [
  -4.99859939, 37.66562577, -4.351428328, 38.031517133,
] as const;

export function isWithinCordobaBbox(longitude: number, latitude: number): boolean {
  const [west, south, east, north] = CORDOBA_BBOX;
  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= west &&
    longitude <= east &&
    latitude >= south &&
    latitude <= north
  );
}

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

const CARTO_TYPE_LABELS: Record<string, string> = {
  portal: "Portal",
  callejero: "Calle",
  codpost: "Código postal",
  toponimo: "Topónimo",
  refcatastral: "Referencia catastral",
  carreteras: "Carretera",
  municipio: "Municipio",
  provincia: "Provincia",
  "comunidad autonoma": "Comunidad autónoma",
  poblacion: "Población",
  expendeduria: "Expendeduría",
  punto_recarga_electrica: "Punto de recarga eléctrica",
  ngbe: "NGBE",
};

function normalizeTypeKey(type: string): string {
  return type
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

/** Etiqueta legible de una tipología de CartoCiudad sin alterar el tipo original. */
export function cartoTypeLabel(type: string): string {
  const key = normalizeTypeKey(type);
  if (!key) return "";
  return CARTO_TYPE_LABELS[key] ?? type.trim();
}

function uniqueValues(values: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase("es");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/** Construye la segunda línea discreta de un candidato evitando duplicados. */
export function formatCandidateMeta(input: CandidateMetaInput): string {
  const normalizedType = normalizeTypeKey(input.type);
  const isRefCatastral = normalizedType === "refcatastral";
  const parts: string[] = [];
  const typeLabel = cartoTypeLabel(input.type);
  if (typeLabel) parts.push(typeLabel);
  if (input.postalCode) parts.push(`CP ${input.postalCode}`);
  parts.push(...uniqueValues([input.population, input.municipality, input.province]));

  if (input.cadastralReference) {
    const reference = input.cadastralReference.toUpperCase();
    parts.push(isRefCatastral ? reference : `Ref. catastral ${reference}`);
  }
  if (isRefCatastral) {
    const associated = input.cadastralAddress?.trim();
    const label = input.label?.trim();
    if (
      associated &&
      associated.toLocaleLowerCase("es") !== label?.toLocaleLowerCase("es")
    ) {
      parts.push(`Dirección asociada: ${associated}`);
    }
  }
  return parts.filter(Boolean).join(" · ");
}

function sanitizeProperties(record: JsonRecord): Record<string, string> {
  const properties: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    if (key === "geom" || key === "geometry") continue;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) properties[key] = trimmed;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      properties[key] = String(value);
    } else if (typeof value === "boolean") {
      properties[key] = String(value);
    }
  }
  return properties;
}

function propertiesOf(value: unknown): JsonRecord {
  const record = asRecord(value);
  return asRecord(record?.properties) ?? record ?? {};
}

function countryCodeOf(record: JsonRecord): string {
  return firstString(record, ["countryCode", "countrycode"]);
}

function cadastralReferenceOf(record: JsonRecord): string {
  return firstString(record, ["refCatastral", "refcatastral"]);
}

function municipalityOf(record: JsonRecord): string {
  return firstString(record, [
    "municipio",
    "muni",
    "municipality",
    "municipioName",
    "municipalityName",
    "municipio_nombre",
    "municipality_name",
    "muniName",
    "muni_name",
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
    "codigo_municipio",
    "municipio_codigo",
    "municipality_code",
    "muni_code",
  ]);

  if (code) {
    return CORDOBA_CODES.has(code) && (!municipality || municipality === "cordoba");
  }
  return municipality === "cordoba";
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
  const id = firstString(record, ["id", "identifier"]);
  const rawType = firstString(record, ["type", "tipo", "category"]);
  const rawReference = cadastralReferenceOf(record);
  // CartoCiudad puede adjuntar refCatastral a un portal sin que deje de ser
  // un candidato de tipo portal. El tipo explícito del servicio prevalece.
  const type = rawType || (rawReference ? "refcatastral" : "place");
  const isRefCatastral = type.toLowerCase() === "refcatastral";
  const label = firstString(record, [
    "label",
    "address",
    "name",
    "text",
    "nombre",
    "toponym",
  ]);
  if (!id || !label) return null;

  // En los candidatos de tipo refcatastral el identificador es la referencia
  // catastral y refCatastral contiene una etiqueta de dirección. En el resto
  // de tipologías refCatastral sí es la referencia asociada a la entidad.
  let cadastralReference = rawReference;
  let cadastralAddress: string | undefined;
  if (isRefCatastral) {
    cadastralReference = isCadastralReference(id)
      ? id
      : isCadastralReference(rawReference)
        ? rawReference
        : "";
    cadastralAddress =
      rawReference && rawReference !== cadastralReference ? rawReference : undefined;
  }

  const municipality = municipalityOf(record) || "Córdoba";
  const portalNumber = firstString(record, ["portalNumber", "portal", "numeroPortal"]);
  const postalCode = firstString(record, [
    "postalCode",
    "codigoPostal",
    "postal_code",
    "cp",
  ]);
  const province = firstString(record, ["province", "provincia"]);
  const population = firstString(record, ["poblacion", "population", "localidad"]);
  const roadType = firstString(record, ["tip_via", "tipoVia", "roadType"]);
  const extension = firstString(record, ["extension"]);
  const address = firstString(record, ["address", "label"]) || label;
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
  const resolvedReference = cadastralReference
    ? cadastralReference.toUpperCase()
    : undefined;
  const meta = formatCandidateMeta({
    type,
    label,
    postalCode: postalCode || undefined,
    population: population || undefined,
    province: province || undefined,
    municipality,
    cadastralReference: resolvedReference,
    cadastralAddress,
  });
  return {
    id,
    type,
    label,
    detail,
    municipality,
    countryCode: countryCodeOf(record) || undefined,
    portalNumber: portalNumber || undefined,
    cadastralReference: resolvedReference,
    cadastralAddress,
    postalCode: postalCode || undefined,
    province: province || undefined,
    population: population || undefined,
    roadType: roadType || undefined,
    extension: extension || undefined,
    address,
    meta: meta || detail,
    properties: sanitizeProperties(record),
  };
}

const UTM30_LIMITS = {
  minEasting: 200_000,
  maxEasting: 800_000,
  minNorthing: 3_500_000,
  maxNorthing: 4_800_000,
};

function utm30ToWgs84(easting: number, northing: number): SearchCoordinate {
  const a = 6_378_137;
  const inverseFlattening = 298.257222101;
  const flattening = 1 / inverseFlattening;
  const eccentricitySquared = 2 * flattening - flattening ** 2;
  const secondEccentricitySquared = eccentricitySquared / (1 - eccentricitySquared);
  const k0 = 0.9996;
  const x = easting - 500_000;
  const meridionalArc = northing / k0;
  const meridionalTerm2 = (3 * eccentricitySquared ** 2) / 64;
  const meridionalTerm3 = (5 * eccentricitySquared ** 3) / 256;
  const meridionalScaleBase = 1 - eccentricitySquared / 4;
  const meridionalScale = meridionalScaleBase - meridionalTerm2 - meridionalTerm3;
  const mu = meridionalArc / (a * meridionalScale);
  const e1Numerator = 1 - Math.sqrt(1 - eccentricitySquared);
  const e1Denominator = 1 + Math.sqrt(1 - eccentricitySquared);
  const e1 = e1Numerator / e1Denominator;
  const j1 = (3 * e1) / 2 - (27 * e1 ** 3) / 32;
  const j2 = (21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32;
  const j3 = (151 * e1 ** 3) / 96;
  const j4 = (1097 * e1 ** 4) / 512;
  const footprintTerm1 = j1 * Math.sin(2 * mu);
  const footprintTerm2 = j2 * Math.sin(4 * mu);
  const footprintTerm3 = j3 * Math.sin(6 * mu);
  const footprintTerm4 = j4 * Math.sin(8 * mu);
  const footprintLatitude =
    mu + footprintTerm1 + footprintTerm2 + footprintTerm3 + footprintTerm4;
  const sinLatitude = Math.sin(footprintLatitude);
  const cosLatitude = Math.cos(footprintLatitude);
  const tanLatitude = Math.tan(footprintLatitude);
  const curvatureDenominator = 1 - eccentricitySquared * sinLatitude ** 2;
  const n1 = a / Math.sqrt(curvatureDenominator);
  const r1 = (a * (1 - eccentricitySquared)) / curvatureDenominator ** 1.5;
  const t1 = tanLatitude ** 2;
  const c1 = secondEccentricitySquared * cosLatitude ** 2;
  const d = x / (n1 * k0);
  const latitudeCoefficient4a = 5 + 3 * t1 + 10 * c1;
  const latitudeCoefficient4b = 4 * c1 ** 2 + 9 * secondEccentricitySquared;
  const latitudeCoefficient4 = latitudeCoefficient4a - latitudeCoefficient4b;
  const latitudeCoefficient6a = 61 + 90 * t1 + 298 * c1;
  const latitudeCoefficient6b = 45 * t1 ** 2;
  const latitudeCoefficient6c = 252 * secondEccentricitySquared + 3 * c1 ** 2;
  const latitudeCoefficient6 =
    latitudeCoefficient6a + latitudeCoefficient6b - latitudeCoefficient6c;
  const latitudeTerm1 = d ** 2 / 2;
  const latitudeTerm2 = (latitudeCoefficient4 * d ** 4) / 24;
  const latitudeTerm3 = (latitudeCoefficient6 * d ** 6) / 720;
  const latitudeCorrection = latitudeTerm1 - latitudeTerm2 + latitudeTerm3;
  const latitude = footprintLatitude - (n1 * tanLatitude * latitudeCorrection) / r1;
  const longitudeCoefficient3 = 1 + 2 * t1 + c1;
  const longitudeCoefficient5a = 5 - 2 * c1 + 28 * t1;
  const longitudeCoefficient5b = 3 * c1 ** 2;
  const longitudeCoefficient5c = 8 * secondEccentricitySquared + 24 * t1 ** 2;
  const longitudeCoefficient5 =
    longitudeCoefficient5a - longitudeCoefficient5b + longitudeCoefficient5c;
  const longitudeTerm2 = (longitudeCoefficient3 * d ** 3) / 6;
  const longitudeTerm3 = (longitudeCoefficient5 * d ** 5) / 120;
  const longitudeOffset = d - longitudeTerm2 + longitudeTerm3;
  const longitude = (-3 * Math.PI) / 180 + longitudeOffset / cosLatitude;

  return {
    longitude: (longitude * 180) / Math.PI,
    latitude: (latitude * 180) / Math.PI,
  };
}

/**
 * Identifica entradas compuestas únicamente por caracteres numéricos y
 * separadores, aunque no formen una coordenada válida. Evita enviarlas como
 * consultas textuales a CartoCiudad.
 */
export function isCoordinateInput(query: string): boolean {
  const value = query.trim();
  return (
    value.length > 0 &&
    /^[+\-\d.,;\s]+$/.test(value) &&
    /[,;\s]/.test(value) &&
    /\d/.test(value)
  );
}

export function parseCoordinates(query: string): SearchCoordinate | null {
  const match = query
    .trim()
    .match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/);
  if (!match) return null;
  const first = Number(match[1].replace(",", "."));
  const second = Number(match[2].replace(",", "."));
  if (!Number.isFinite(first) || !Number.isFinite(second)) return null;

  if (first >= -180 && first <= 180 && second >= -90 && second <= 90) {
    return { longitude: first, latitude: second };
  }

  if (
    first < UTM30_LIMITS.minEasting ||
    first > UTM30_LIMITS.maxEasting ||
    second < UTM30_LIMITS.minNorthing ||
    second > UTM30_LIMITS.maxNorthing
  ) {
    return null;
  }

  const coordinate = utm30ToWgs84(first, second);
  if (
    !Number.isFinite(coordinate.longitude) ||
    !Number.isFinite(coordinate.latitude) ||
    coordinate.longitude < -180 ||
    coordinate.longitude > 180 ||
    coordinate.latitude < -90 ||
    coordinate.latitude > 90
  ) {
    return null;
  }
  return coordinate;
}

export function isCadastralReference(query: string): boolean {
  const normalized = query.trim().replace(/\s+/g, "");

  return (
    /^[0-9A-Z]{14,20}$/i.test(normalized) &&
    /\d/.test(normalized) &&
    /[A-Z]/i.test(normalized)
  );
}

function cadastralKey(query: string): string {
  return query.trim().replace(/\s+/g, "").slice(0, 14).toUpperCase();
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
  const cadastralQuery = isCadastralReference(query) ? cadastralKey(query) : null;
  const requestCandidates = async (value: string): Promise<unknown[]> => {
    const url = endpoint("candidates");
    url.searchParams.set("q", value);
    url.searchParams.set("municipio_filter", "Córdoba");
    url.searchParams.set("limit", "8");
    return candidatesFrom(await requestJson(url, signal));
  };
  const normalize = (value: unknown): GeoCandidate | null => {
    const record = propertiesOf(value);
    const candidate = normalizeCandidate(value);
    if (!candidate) return null;
    if (cadastralQuery) {
      if (!candidate.cadastralReference) return null;
      if (cadastralKey(candidate.cadastralReference) !== cadastralQuery) return null;
      // El candidato refcatastral puede no incluir atributos municipales. En
      // ese caso se acepta solo si aporta una coordenada dentro de la BBOX.
      return isCordoba(record) || cadastralCoordinateInBbox(record) ? candidate : null;
    }
    return isCordoba(record) ? candidate : null;
  };

  const candidates = (await requestCandidates(cadastralQuery ?? query))
    .map(normalize)
    .filter((candidate): candidate is GeoCandidate => candidate !== null);

  if (!cadastralQuery) return candidates.slice(0, 8);

  const isPortal = (candidate: GeoCandidate): boolean =>
    candidate.type.toLowerCase() === "portal";
  const portals = candidates.filter(isPortal);
  if (portals.length > 0) return portals.slice(0, 8);

  // candidates devuelve el refcatastral con una etiqueta de dirección, no el
  // portal. Se usa esa etiqueta para localizar el portal exacto y se conserva
  // el refcatastral como alternativa si el proveedor no devuelve ninguno.
  const cadastralAddress = candidates.find(
    (candidate) =>
      candidate.type.toLowerCase() === "refcatastral" && candidate.cadastralAddress,
  )?.cadastralAddress;
  if (!cadastralAddress) return candidates.slice(0, 8);

  try {
    const addressPortals = (await requestCandidates(cadastralAddress))
      .map(normalize)
      .filter((candidate): candidate is GeoCandidate => candidate !== null)
      .filter(isPortal);
    return addressPortals.length > 0
      ? addressPortals.slice(0, 8)
      : candidates.slice(0, 8);
  } catch (error) {
    if (signal?.aborted) throw error;
    return candidates.slice(0, 8);
  }
}

function featureProperties(payload: unknown): JsonRecord {
  if (Array.isArray(payload)) {
    return payload.length > 0 ? featureProperties(payload[0]) : {};
  }
  const record = asRecord(payload);
  if (!record) return {};
  if (record.type === "Feature") return asRecord(record.properties) ?? {};
  if (record.type === "FeatureCollection" && Array.isArray(record.features)) {
    return record.features.length > 0 ? featureProperties(record.features[0]) : {};
  }
  const directProperties = asRecord(record.properties);
  if (directProperties) return directProperties;
  for (const key of ["feature", "result", "data"]) {
    if (record[key] !== undefined && record[key] !== payload) {
      const nested = featureProperties(record[key]);
      if (Object.keys(nested).length > 0) return nested;
    }
  }
  return record;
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

function pointCoordinateFromGeometry(
  geometry: GeoJSON.Geometry | null,
): SearchCoordinate | null {
  if (!geometry || geometry.type !== "Point") return null;
  const [longitude, latitude] = geometry.coordinates;
  if (!isWithinCordobaBbox(longitude, latitude)) return null;
  return { longitude, latitude };
}

function coordinateFrom(record: JsonRecord): SearchCoordinate | null {
  const longitudeValue = record.lon ?? record.lng ?? record.longitude;
  const latitudeValue = record.lat ?? record.latitude ?? record.y;
  if (
    (typeof longitudeValue !== "number" &&
      (typeof longitudeValue !== "string" || !longitudeValue.trim())) ||
    (typeof latitudeValue !== "number" &&
      (typeof latitudeValue !== "string" || !latitudeValue.trim()))
  ) {
    return null;
  }
  const longitude = Number(longitudeValue);
  const latitude = Number(latitudeValue);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90)
    return null;
  return { longitude, latitude };
}

function cadastralCoordinateInBbox(record: JsonRecord): boolean {
  const direct = coordinateFrom(record);
  if (direct && isWithinCordobaBbox(direct.longitude, direct.latitude)) {
    return true;
  }
  const geometry = pointGeometryFromWkt(record.geom);
  return pointCoordinateFromGeometry(geometry) !== null;
}

export async function resolveCartoCandidate(
  candidate: GeoCandidate,
  source: "text" | "cadastral" = "text",
  signal?: AbortSignal,
  query?: string,
): Promise<GeoSearchResult> {
  const url = endpoint("find");
  if (source === "cadastral") {
    const cadastralQuery = query ?? candidate.cadastralReference ?? "";
    if (!isCadastralReference(cadastralQuery)) {
      throw new Error(
        "La consulta no tiene un formato de referencia catastral válido.",
      );
    }
    url.searchParams.set("q", cadastralKey(cadastralQuery));
  }
  url.searchParams.set("id", candidate.id);
  url.searchParams.set("type", candidate.type);
  if (candidate.type.toLowerCase() === "callejero" && candidate.portalNumber) {
    url.searchParams.set("portal", candidate.portalNumber);
  }
  url.searchParams.set("outputformat", "geojson");
  const payload = await requestJson(url, signal);
  const record = featureProperties(payload);
  const resolvedId = firstString(record, ["id", "identifier"]);
  const resolvedType = firstString(record, ["type", "tipo"]);
  if (
    (resolvedId && resolvedId !== candidate.id) ||
    (resolvedType && resolvedType.toLowerCase() !== candidate.type.toLowerCase())
  ) {
    throw new Error(
      "CartoCiudad ha devuelto una entidad distinta del candidato seleccionado.",
    );
  }
  const geometry = geometryFrom(payload);
  const geometryCoordinate = pointCoordinateFromGeometry(geometry);
  if (geometry?.type === "Point" && !geometryCoordinate) {
    throw new Error(
      "La geometría devuelta por CartoCiudad está fuera del bounding box de Córdoba.",
    );
  }
  // Las coordenadas de propiedad solo se usan si son verificables. Una
  // coordenada ausente, inválida o exterior no debe ocultar una geometría
  // Point válida devuelta por find.
  const propertyCoordinate = coordinateFrom(record);
  const usablePropertyCoordinate =
    propertyCoordinate &&
    isWithinCordobaBbox(propertyCoordinate.longitude, propertyCoordinate.latitude)
      ? propertyCoordinate
      : null;
  const coordinate = usablePropertyCoordinate ?? geometryCoordinate;
  if (!coordinate) {
    throw new Error(
      "La ubicación devuelta por CartoCiudad está fuera del bounding box de Córdoba o no puede verificarse.",
    );
  }
  const resolvedLabel = firstString(record, ["label", "address", "name", "nombre"]);
  const label =
    resolvedLabel.length > candidate.label.length
      ? resolvedLabel
      : candidate.label || resolvedLabel;
  const propertyReference =
    candidate.properties?.refCatastral ?? candidate.properties?.refcatastral;
  const resolvedReference = candidate.cadastralReference
    ? candidate.cadastralReference
    : isCadastralReference(cadastralReferenceOf(record))
      ? cadastralReferenceOf(record).toUpperCase()
      : propertyReference && isCadastralReference(propertyReference)
        ? propertyReference.toUpperCase()
        : undefined;
  const properties = {
    ...sanitizeProperties(record),
    ...(candidate.properties ?? {}),
  };
  const meta =
    formatCandidateMeta({
      type: candidate.type,
      label,
      postalCode:
        candidate.postalCode ?? properties.postalCode ?? properties.codigoPostal,
      population: candidate.population ?? properties.poblacion ?? properties.population,
      province: candidate.province ?? properties.province ?? properties.provincia,
      municipality: candidate.municipality || properties.muni,
      cadastralReference: resolvedReference,
      cadastralAddress: candidate.cadastralAddress,
    }) ||
    candidate.meta ||
    candidate.detail;
  return {
    id: candidate.id,
    type: candidate.type,
    label,
    detail: candidate.detail,
    meta,
    geometry,
    coordinate,
    queryCoordinate: null,
    source,
    countryCode: countryCodeOf(record) || candidate.countryCode,
    cadastralReference: resolvedReference,
    properties,
  };
}

function pointGeometryFromWkt(value: unknown): GeoJSON.Point | null {
  if (typeof value !== "string") return null;
  const match = value.match(
    /^\s*POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)\s*$/i,
  );
  if (!match) return null;
  const longitude = Number(match[1]);
  const latitude = Number(match[2]);
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }
  return { type: "Point", coordinates: [longitude, latitude] };
}

export async function reverseGeocode(
  coordinate: SearchCoordinate,
  signal?: AbortSignal,
): Promise<GeoSearchResult> {
  if (!isWithinCordobaBbox(coordinate.longitude, coordinate.latitude)) {
    throw new Error("Las coordenadas están fuera del bounding box de Córdoba.");
  }
  const url = endpoint("reverseGeocode");
  url.searchParams.set("lon", String(coordinate.longitude));
  url.searchParams.set("lat", String(coordinate.latitude));
  const payload = await requestJson(url, signal);
  const record = propertiesOf(payload);
  const geometry = geometryFrom(payload) ?? pointGeometryFromWkt(record.geom);
  const resultCoordinate =
    coordinateFrom(record) ?? pointCoordinateFromGeometry(geometry);
  if (
    !resultCoordinate ||
    !isWithinCordobaBbox(resultCoordinate.longitude, resultCoordinate.latitude)
  ) {
    throw new Error(
      "La ubicación devuelta por CartoCiudad está fuera del bounding box de Córdoba o no puede verificarse.",
    );
  }
  const label = firstString(record, ["label", "address", "name", "nombre", "toponym"]);
  if (!label)
    throw new Error(
      "CartoCiudad no ha devuelto una dirección o entidad identificable.",
    );
  const type = firstString(record, ["type", "tipo"]) || "reverse";
  const detail = [
    firstString(record, ["typeName", "tipoNombre"]),
    municipalityOf(record),
    firstString(record, ["provincia"]),
  ]
    .filter(Boolean)
    .join(" · ");
  const properties = sanitizeProperties(record);
  const meta =
    formatCandidateMeta({
      type,
      label,
      postalCode: properties.postalCode ?? properties.codigoPostal,
      population: properties.poblacion ?? properties.population,
      province: properties.province ?? properties.provincia,
      municipality: municipalityOf(record),
      cadastralReference: cadastralReferenceOf(record) || undefined,
    }) || detail;
  return {
    id: firstString(record, ["id", "identifier"]) || label,
    type,
    label,
    detail,
    meta,
    geometry,
    coordinate: resultCoordinate,
    queryCoordinate: coordinate,
    source: "reverse",
    countryCode: countryCodeOf(record) || undefined,
    cadastralReference: cadastralReferenceOf(record) || undefined,
    properties,
  };
}
