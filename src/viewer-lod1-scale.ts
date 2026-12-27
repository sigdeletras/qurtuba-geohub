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

export type Lod1ConstructionScale = {
  breaks: number[];
  min: number;
  max: number;
  hasMissing: boolean;
};

type ScaleBuildingCollection = {
  features: Array<{
    properties: {
      dwellings: number | null;
      construction_year: number | null;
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
 * Cortes de cuantiles para el año de construcción del edificio.
 *
 * Usa la misma separación en siete clases que la temática de viviendas: seis
 * cortes calculados sobre los años válidos publicados y elevados al entero
 * estrictamente creciente más próximo cuando los cuantiles brutos se repiten.
 * Los edificios sin año no participan en el cálculo (`hasMissing`).
 */
export function lod1ConstructionScale(
  collection: ScaleBuildingCollection,
): Lod1ConstructionScale | null {
  const years: number[] = [];
  let hasMissing = false;
  for (const feature of collection.features) {
    const year = feature.properties.construction_year;
    if (year === null || !Number.isFinite(year)) {
      hasMissing = true;
      continue;
    }
    years.push(year);
  }
  if (years.length === 0) {
    return null;
  }
  years.sort((a, b) => a - b);
  const rawBreaks: number[] = [];
  for (let index = 1; index < CLASS_COUNT; index += 1) {
    const position = Math.floor((index * (years.length - 1)) / CLASS_COUNT);
    rawBreaks.push(years[position] ?? 0);
  }
  return {
    breaks: strictlyIncreasingBreaks(rawBreaks),
    min: years[0] ?? 0,
    max: years[years.length - 1] ?? 0,
    hasMissing,
  };
}

export function lod1ConstructionColor(
  year: number | null,
  scale: Lod1ConstructionScale | null,
): RgbaColor {
  if (year === null || !Number.isFinite(year) || !scale) {
    return CONSTRUCTION_NO_DATA_COLOR;
  }
  for (let index = 0; index < scale.breaks.length; index += 1) {
    const limit = scale.breaks[index];
    if (limit !== undefined && year <= limit) {
      return CONSTRUCTION_COLORS[index] ?? CONSTRUCTION_NO_DATA_COLOR;
    }
  }
  return CONSTRUCTION_COLORS[scale.breaks.length] ?? CONSTRUCTION_NO_DATA_COLOR;
}
