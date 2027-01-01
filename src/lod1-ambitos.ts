/**
 * Registro de ámbitos del LOD1 (`public/data/lod1/ambitos.json`): lista curada de los
 * ficheros GeoJSON que forman la capa y del ámbito territorial que cubre cada uno.
 * Módulo puro (sin DOM ni red); la carga está en `viewer-lod1.ts`.
 */

export const LOD1_AMBITOS_URL = "./data/lod1/ambitos.json";

export const LOD1_AMBITO_TIPOS = [
  "cabecera-distrito",
  "nucleo-secundario",
  "poligono-industrial",
] as const;

export type Lod1AmbitoTipo = (typeof LOD1_AMBITO_TIPOS)[number];

export const LOD1_AMBITO_TIPO_LABEL: Record<Lod1AmbitoTipo, string> = {
  "cabecera-distrito": "distrito de la cabecera",
  "nucleo-secundario": "núcleo secundario",
  "poligono-industrial": "polígono industrial",
};

/** Referencia que se guarda en cada edificio: qué ámbito lo aporta y de dónde sale. */
export type Lod1AmbitoRef = {
  id: string;
  nombre: string;
  tipo: Lod1AmbitoTipo;
  fuente: string;
};

export type Lod1Ambito = Lod1AmbitoRef & {
  /** Ruta del GeoJSON, resuelta respecto al registro. */
  geojson: string;
  manifest: string;
  /** Caja `[oeste, sur, este, norte]` en EPSG:4326. */
  bbox: [number, number, number, number];
  edificios: number;
  /** Edificios que el pipeline excluyó por falta de altimetría; sin dato, ausente. */
  excluidos?: number;
};

/** Registro por defecto si `ambitos.json` falla: solo el piloto original. */
export const LOD1_AMBITO_NOROESTE: Lod1Ambito = {
  id: "noroeste",
  nombre: "Noroeste (zona piloto)",
  tipo: "cabecera-distrito",
  fuente: "Delimitación manual del piloto (no es el límite oficial del distrito)",
  geojson: "./data/lod1/noroeste.geojson",
  manifest: "./data/lod1/noroeste.manifest.json",
  bbox: [-4.807073, 37.882373, -4.783499, 37.898174],
  edificios: 1370,
  excluidos: 7,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function parseBbox(value: unknown): Lod1Ambito["bbox"] | null {
  if (
    !Array.isArray(value) ||
    value.length !== 4 ||
    !value.every((item) => typeof item === "number" && Number.isFinite(item))
  ) {
    return null;
  }
  const [west, south, east, north] = value as number[];
  if (
    west === undefined ||
    south === undefined ||
    east === undefined ||
    north === undefined ||
    west >= east ||
    south >= north ||
    west < -180 ||
    east > 180 ||
    south < -90 ||
    north > 90
  ) {
    return null;
  }
  return [west, south, east, north];
}

function isTipo(value: unknown): value is Lod1AmbitoTipo {
  return LOD1_AMBITO_TIPOS.some((tipo) => tipo === value);
}

/** Resuelve una ruta del registro respecto a la URL del propio registro. */
function resolveAgainst(registryUrl: string, path: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("/")) {
    return path;
  }
  const base = registryUrl.includes("/")
    ? registryUrl.slice(0, registryUrl.lastIndexOf("/") + 1)
    : "";
  return `${base}${path.replace(/^\.\//, "")}`;
}

/**
 * Valida el registro. Devuelve `null` si no es utilizable (sin ámbitos, identificadores
 * repetidos, tipo o caja inválidos): el visor cae entonces al piloto Noroeste.
 */
export function parseAmbitosRegistry(
  value: unknown,
  registryUrl: string = LOD1_AMBITOS_URL,
): Lod1Ambito[] | null {
  if (!isRecord(value) || !Array.isArray(value.ambitos) || value.ambitos.length === 0) {
    return null;
  }
  const ambitos: Lod1Ambito[] = [];
  const seen = new Set<string>();
  for (const item of value.ambitos) {
    if (!isRecord(item)) {
      return null;
    }
    const id = text(item.id);
    const nombre = text(item.nombre);
    const fuente = text(item.fuente);
    const geojson = text(item.geojson);
    const manifest = text(item.manifest);
    const bbox = parseBbox(item.bbox);
    if (
      !id ||
      !nombre ||
      !fuente ||
      !geojson ||
      !manifest ||
      !bbox ||
      !isTipo(item.tipo) ||
      seen.has(id)
    ) {
      return null;
    }
    const edificios =
      typeof item.edificios === "number" && Number.isInteger(item.edificios)
        ? item.edificios
        : 0;
    const excluidos =
      typeof item.excluidos === "number" &&
      Number.isInteger(item.excluidos) &&
      item.excluidos >= 0
        ? item.excluidos
        : undefined;
    seen.add(id);
    ambitos.push({
      id,
      nombre,
      tipo: item.tipo,
      fuente,
      geojson: resolveAgainst(registryUrl, geojson),
      manifest: resolveAgainst(registryUrl, manifest),
      bbox,
      edificios,
      ...(excluidos === undefined ? {} : { excluidos }),
    });
  }
  return ambitos;
}

export function toAmbitoRef(ambito: Lod1AmbitoRef): Lod1AmbitoRef {
  return {
    id: ambito.id,
    nombre: ambito.nombre,
    tipo: ambito.tipo,
    fuente: ambito.fuente,
  };
}

/** Texto de la fila «Ámbito» de la ficha, por ejemplo «Santa Cruz · núcleo secundario». */
export function formatAmbito(ambito: Pick<Lod1AmbitoRef, "nombre" | "tipo">): string {
  return `${ambito.nombre} · ${LOD1_AMBITO_TIPO_LABEL[ambito.tipo]}`;
}
