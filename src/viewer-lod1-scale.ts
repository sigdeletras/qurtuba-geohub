import {
  CONSTRUCTION_COLORS,
  CONSTRUCTION_NO_DATA_COLOR,
  type RgbaColor,
} from "./viewer-lod1-legend";

export type Lod1DwellingScale = {
  breaks: number[];
  min: number;
  max: number;
  hasZero: boolean;
  hasMissing: boolean;
};

type ScaleBuildingCollection = {
  features: Array<{
    properties: {
      dwellings: number | null;
    };
  }>;
};

const CLASS_COUNT = 7;

function strictlyIncreasingBreaks(raw: number[]): number[] {
  const breaks: number[] = [];
  for (const value of raw) {
    let next = Math.trunc(value);
    const previous = breaks[breaks.length - 1];
    if (previous !== undefined && next <= previous) {
      next = previous + 1;
    }
    breaks.push(next);
  }
  return breaks;
}

/**
 * Cortes de cuantiles para el número de viviendas.
 *
 * Los edificios con 0 viviendas se separan en una clase propia y no participan
 * en el cálculo de cuantiles. Sobre los edificios con al menos una vivienda se
 * calculan seis cortes que dividen la distribución en siete clases. Como los
 * valores bajos se repiten, los cortes se elevan al entero estrictamente
 * creciente más próximo para que cada clase tenga un rango visible.
 */
export function lod1DwellingScale(
  collection: ScaleBuildingCollection,
): Lod1DwellingScale | null {
  const positiveValues: number[] = [];
  let hasZero = false;
  let hasMissing = false;
  for (const feature of collection.features) {
    const value = feature.properties.dwellings;
    if (value === null || !Number.isFinite(value)) {
      hasMissing = true;
      continue;
    }
    if (value <= 0) {
      hasZero = true;
      continue;
    }
    positiveValues.push(value);
  }
  if (positiveValues.length === 0) {
    return null;
  }
  positiveValues.sort((a, b) => a - b);
  const rawBreaks: number[] = [];
  for (let index = 1; index < CLASS_COUNT; index += 1) {
    const position = Math.floor((index * (positiveValues.length - 1)) / CLASS_COUNT);
    rawBreaks.push(positiveValues[position] ?? 1);
  }
  return {
    breaks: strictlyIncreasingBreaks(rawBreaks),
    min: positiveValues[0] ?? 1,
    max: positiveValues[positiveValues.length - 1] ?? 1,
    hasZero,
    hasMissing,
  };
}

/**
 * Cortes de año, cada uno el último de su clase: las siete clases se alinean con las
 * décadas del gráfico y son comunes a los tres ámbitos.
 */
export const LOD1_CONSTRUCTION_BREAKS: readonly number[] = [
  1949, 1969, 1979, 1989, 1999, 2009,
];

/** Clase de un valor: el primer corte que no supera o, si supera todos, la última. */
export function lod1Clase(value: number, breaks: readonly number[]): number {
  const index = breaks.findIndex((limit) => value <= limit);
  return index === -1 ? breaks.length : index;
}

export function lod1ConstructionColor(year: number | null): RgbaColor {
  if (year === null || !Number.isFinite(year)) {
    return CONSTRUCTION_NO_DATA_COLOR;
  }
  return (
    CONSTRUCTION_COLORS[lod1Clase(year, LOD1_CONSTRUCTION_BREAKS)] ??
    CONSTRUCTION_NO_DATA_COLOR
  );
}
