/**
 * Filtros del Gemelo urbano (spec `gemelo-filtros`): modelo y reglas. Lógica pura, sin
 * DOM ni mapa; el estado lo guarda `viewer.ts`.
 */
import { LOD1_USE_LEGEND, isLod1Use, type Lod1Use } from "./viewer-lod1-legend";
import { lod1Clase, type Lod1DwellingScale } from "./viewer-lod1-scale";

/** Rango de décadas seguidas, cada una por su primer año (1990 y 2000: 1990–2009). */
export type Lod1Decadas = { desde: number; hasta: number };

export type Lod1Filtros = {
  usos: readonly Lod1Use[];
  /** Tramos de inmuebles residenciales, por su `categoria`. */
  tramos: readonly string[];
  decadas: Lod1Decadas | null;
};

export const LOD1_SIN_FILTROS: Lod1Filtros = { usos: [], tramos: [], decadas: null };

/** Nombres de los parámetros del enlace, en el orden en que se escriben. */
export const LOD1_FILTRO_CLAVES = ["uso", "inmuebles", "construccion"] as const;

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
    filtros.usos.length > 0 || filtros.tramos.length > 0 || filtros.decadas !== null
  );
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
 * fuera el filtro propio de un gráfico.
 */
export function cumpleFiltros(
  properties: Propiedades,
  filtros: Lod1Filtros,
  tramos: readonly Lod1Tramo[],
  excluir?: Lod1FiltroClave,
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
  return true;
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
  return {
    filtros: { usos: usos ?? [], tramos: tramos ?? [], decadas },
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
  return texto;
}
