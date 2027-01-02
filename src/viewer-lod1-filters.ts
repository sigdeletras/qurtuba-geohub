/**
 * Filtros del Gemelo urbano (spec `gemelo-filtros`): modelo y reglas. Lógica pura, sin
 * DOM ni mapa; el estado lo guarda `viewer.ts`.
 */
import {
  centroideUtm30,
  isValidSimplePolygon,
  projectCoordinates,
  projectToUtm30,
  puntoEnPoligono,
  type GeometriaPoligonal,
  type MeasurementCoordinate,
  type ProjectedCoordinate,
} from "./viewer-geometry";
import { LOD1_USE_LEGEND, isLod1Use, type Lod1Use } from "./viewer-lod1-legend";
import { lod1Clase, type Lod1DwellingScale } from "./viewer-lod1-scale";

/** Rango de décadas seguidas, cada una por su primer año (1990 y 2000: 1990–2009). */
export type Lod1Decadas = { desde: number; hasta: number };

/** Vértices `[lon, lat]` de la zona dibujada, con 6 decimales y sin repetir el primero. */
export type Lod1Zona = readonly MeasurementCoordinate[];

export const LOD1_ZONA_MINIMO = 3;
export const LOD1_ZONA_MAXIMO = 20;

export type Lod1Filtros = {
  usos: readonly Lod1Use[];
  /** Tramos de inmuebles residenciales, por su `categoria`. */
  tramos: readonly string[];
  decadas: Lod1Decadas | null;
  zona: Lod1Zona | null;
};

export const LOD1_SIN_FILTROS: Lod1Filtros = {
  usos: [],
  tramos: [],
  decadas: null,
  zona: null,
};

/** Nombres de los parámetros del enlace, en el orden en que se escriben. */
export const LOD1_FILTRO_CLAVES = ["uso", "inmuebles", "construccion", "zona"] as const;

export type Lod1FiltroClave = (typeof LOD1_FILTRO_CLAVES)[number];

/** Filtros tal como viajan en el enlace, sin validar al leerlos. */
export type Lod1FiltrosTexto = Partial<Record<Lod1FiltroClave, string>>;

type Propiedades = {
  use: string;
  dwellings: number | null;
  construction_year: number | null;
};

export function hayFiltros(filtros: Lod1Filtros): boolean {
  return (
    filtros.usos.length > 0 ||
    filtros.tramos.length > 0 ||
    filtros.decadas !== null ||
    filtros.zona !== null
  );
}

/** El enlace lleva 6 decimales: los vértices se redondean así al ponerlos. */
export function redondearVertice([
  lon,
  lat,
]: MeasurementCoordinate): MeasurementCoordinate {
  return [Number(lon.toFixed(6)), Number(lat.toFixed(6))];
}

/** Por qué no vale una zona, para el dibujo y el enlace; `null` si vale. */
export function motivoZonaNoValida(vertices: Lod1Zona): string | null {
  if (vertices.length < LOD1_ZONA_MINIMO) {
    return `La zona necesita al menos ${LOD1_ZONA_MINIMO} vértices.`;
  }
  if (vertices.length > LOD1_ZONA_MAXIMO) {
    return `La zona admite como máximo ${LOD1_ZONA_MAXIMO} vértices.`;
  }
  try {
    vertices.forEach(projectToUtm30);
  } catch {
    return "Hay vértices fuera de la zona de trabajo (UTM 30N).";
  }
  if (new Set(vertices.map((vertice) => vertice.join())).size < vertices.length) {
    return "Hay vértices repetidos.";
  }
  return isValidSimplePolygon([...vertices])
    ? null
    : "Los lados se cruzan o la zona no tiene superficie.";
}

/** Centroide de cada huella, calculado una sola vez, al aplicar la primera zona. */
const centroides = new WeakMap<GeometriaPoligonal, ProjectedCoordinate>();
const zonasProyectadas = new WeakMap<Lod1Zona, ProjectedCoordinate[]>();

/** Regla 7: dentro de la zona si lo está el centroide de la huella. */
function dentroDeZona(geometry: GeometriaPoligonal, zona: Lod1Zona): boolean {
  let centroide = centroides.get(geometry);
  if (!centroide) {
    centroide = centroideUtm30(geometry);
    centroides.set(geometry, centroide);
  }
  let vertices = zonasProyectadas.get(zona);
  if (!vertices) {
    vertices = projectCoordinates([...zona]);
    zonasProyectadas.set(zona, vertices);
  }
  return puntoEnPoligono(centroide, vertices);
}

/** Los usos no reconocidos cuentan como «sin uso declarado», como en el gráfico. */
export function lod1UsoDe(use: string): Lod1Use {
  return isLod1Use(use) ? use : "unknown";
}

/** Primer año de la década de un año (1969 → 1960). */
export function lod1Decade(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** Décadas del gráfico: todas las del rango de años de la capa. */
export function lod1Decadas(minYear: number | null, maxYear: number | null): number[] {
  const decadas: number[] = [];
  if (minYear === null || maxYear === null) return decadas;
  for (let decada = lod1Decade(minYear); decada <= maxYear; decada += 10) {
    decadas.push(decada);
  }
  return decadas;
}

export type Lod1Tramo = {
  /** Identificador estable: «0», «1», «8-20»… */
  categoria: string;
  min: number;
  max: number;
};

/** Tramos del gráfico de inmuebles: el de cero y las siete clases del mapa. */
export function lod1Tramos(
  scale: Lod1DwellingScale | null,
  hayCeros: boolean = scale?.hasZero ?? true,
): Lod1Tramo[] {
  const tramos: Lod1Tramo[] = hayCeros ? [{ categoria: "0", min: 0, max: 0 }] : [];
  if (!scale) return tramos;
  for (let index = 0; index <= scale.breaks.length; index += 1) {
    const anterior = scale.breaks[index - 1];
    const min = anterior === undefined ? scale.min : anterior + 1;
    const max = scale.breaks[index] ?? scale.max;
    tramos.push({
      categoria: min === max ? String(min) : `${min}-${max}`,
      min,
      max,
    });
  }
  return tramos;
}

/** Tramo de un edificio; `null` sin dato. Usa los mismos cortes que el color del mapa. */
export function lod1TramoDe(
  dwellings: number | null,
  tramos: readonly Lod1Tramo[],
): string | null {
  if (dwellings === null || !Number.isFinite(dwellings) || dwellings < 0) return null;
  if (dwellings === 0) {
    return tramos.find((tramo) => tramo.max === 0)?.categoria ?? null;
  }
  const positivos = tramos.filter((tramo) => tramo.max > 0);
  const cortes = positivos.slice(0, -1).map((tramo) => tramo.max);
  return positivos[lod1Clase(dwellings, cortes)]?.categoria ?? null;
}

/**
 * Dentro de un filtro las categorías se suman; entre filtros se cruzan. `excluir` deja
 * fuera el filtro propio de un gráfico. La zona no es de ningún gráfico: se aplica siempre.
 */
export function cumpleFiltros(
  { geometry, properties }: { geometry: GeometriaPoligonal; properties: Propiedades },
  filtros: Lod1Filtros,
  tramos: readonly Lod1Tramo[],
  excluir?: Exclude<Lod1FiltroClave, "zona">,
): boolean {
  if (
    excluir !== "uso" &&
    filtros.usos.length > 0 &&
    !filtros.usos.includes(lod1UsoDe(properties.use))
  ) {
    return false;
  }
  if (excluir !== "inmuebles" && filtros.tramos.length > 0) {
    const tramo = lod1TramoDe(properties.dwellings, tramos);
    if (tramo === null || !filtros.tramos.includes(tramo)) return false;
  }
  if (excluir !== "construccion" && filtros.decadas) {
    const year = properties.construction_year;
    const { desde, hasta } = filtros.decadas;
    if (year === null || year < desde || year > hasta + 9) return false;
  }
  // Al final: es la comprobación más cara.
  return !filtros.zona || dentroDeZona(geometry, filtros.zona);
}

/** Añade la categoría o, si ya estaba, la quita. */
export function alternar<T>(lista: readonly T[], valor: T): T[] {
  return lista.includes(valor)
    ? lista.filter((item) => item !== valor)
    : [...lista, valor];
}

/** Pulsación sobre la barra de una década (criterio 3). */
export function pulsarDecada(
  actual: Lod1Decadas | null,
  decada: number,
): Lod1Decadas | null {
  if (!actual) return { desde: decada, hasta: decada };
  if (decada < actual.desde) return { desde: decada, hasta: actual.hasta };
  if (decada > actual.hasta) return { desde: actual.desde, hasta: decada };
  return actual.desde === actual.hasta ? null : { desde: decada, hasta: decada };
}

/** Elección en «Desde» o «Hasta»; `null` es «Todas». `decadas` son las del gráfico. */
export function elegirDecada(
  actual: Lod1Decadas | null,
  lado: "desde" | "hasta",
  valor: number | null,
  decadas: readonly number[],
): Lod1Decadas | null {
  if (valor === null) return null;
  if (lado === "desde") {
    const hasta = actual?.hasta ?? decadas[decadas.length - 1] ?? valor;
    return { desde: valor, hasta: Math.max(valor, hasta) };
  }
  const desde = actual?.desde ?? decadas[0] ?? valor;
  return { desde: Math.min(desde, valor), hasta: valor };
}

/** Lo que en los datos cargados se puede pedir. */
export type Lod1Opciones = {
  tramos: readonly Lod1Tramo[];
  decadas: readonly number[];
};

/** Lista separada por comas; `null` si algún valor no vale. */
function leerLista<T extends string>(
  texto: string,
  valido: (valor: string) => valor is T,
): T[] | null {
  const partes = texto.split(",");
  return partes.every(valido) ? [...new Set(partes)] : null;
}

function leerDecadas(texto: string, decadas: readonly number[]): Lod1Decadas | null {
  const partes = /^(\d{4})-(\d{4})$/.exec(texto);
  if (!partes) return null;
  const desde = Number(partes[1]);
  const hasta = Number(partes[2]) - 9;
  return desde <= hasta && decadas.includes(desde) && decadas.includes(hasta)
    ? { desde, hasta }
    : null;
}

/** Número decimal sin exponente ni huecos. */
const DECIMAL = /^-?\d+(\.\d+)?$/;

function leerZona(texto: string): Lod1Zona | null {
  const partes = texto.split(",");
  if (partes.length % 2 !== 0 || !partes.every((parte) => DECIMAL.test(parte))) {
    return null;
  }
  const vertices: MeasurementCoordinate[] = [];
  for (let i = 0; i < partes.length; i += 2) {
    vertices.push(redondearVertice([Number(partes[i]), Number(partes[i + 1])]));
  }
  return motivoZonaNoValida(vertices) === null ? vertices : null;
}

/** Valida cada parámetro por separado: uno con algo no válido se ignora entero. */
export function leerLod1Filtros(
  texto: Lod1FiltrosTexto,
  opciones: Lod1Opciones,
): { filtros: Lod1Filtros; invalidos: Lod1FiltroClave[] } {
  const invalidos: Lod1FiltroClave[] = [];
  const leer = <T>(clave: Lod1FiltroClave, lectura: (valor: string) => T | null) => {
    const valor = texto[clave];
    if (valor === undefined) return null;
    const leido = lectura(valor);
    if (leido === null) invalidos.push(clave);
    return leido;
  };
  const usos = leer("uso", (valor) =>
    leerLista(valor, (parte): parte is Lod1Use =>
      LOD1_USE_LEGEND.some((item) => item.use === parte),
    ),
  );
  const tramos = leer("inmuebles", (valor) =>
    leerLista(valor, (parte): parte is string =>
      opciones.tramos.some((tramo) => tramo.categoria === parte),
    ),
  );
  const decadas = leer("construccion", (valor) => leerDecadas(valor, opciones.decadas));
  const zona = leer("zona", leerZona);
  return {
    filtros: { usos: usos ?? [], tramos: tramos ?? [], decadas, zona },
    invalidos,
  };
}

/** Valores del enlace, en orden estable sea cual sea el de marcado. */
export function serializarLod1Filtros(
  filtros: Lod1Filtros,
  tramos: readonly Lod1Tramo[],
): Lod1FiltrosTexto {
  const texto: Lod1FiltrosTexto = {};
  const usos = LOD1_USE_LEGEND.map((item) => item.use).filter((use) =>
    filtros.usos.includes(use),
  );
  if (usos.length > 0) texto.uso = usos.join(",");
  const marcados = tramos
    .map((tramo) => tramo.categoria)
    .filter((categoria) => filtros.tramos.includes(categoria));
  if (marcados.length > 0) texto.inmuebles = marcados.join(",");
  if (filtros.decadas) {
    texto.construccion = `${filtros.decadas.desde}-${filtros.decadas.hasta + 9}`;
  }
  if (filtros.zona) {
    texto.zona = filtros.zona
      .flatMap((vertice) => vertice.map((valor) => valor.toFixed(6)))
      .join(",");
  }
  return texto;
}
