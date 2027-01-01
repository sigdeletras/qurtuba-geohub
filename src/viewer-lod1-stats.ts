import {
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
  CONSTRUCTION_NO_DATA_COLOR,
  isLod1Use,
  lod1UseColor,
  lod1UseLabel,
  rgbaCss,
} from "./viewer-lod1-legend";
import {
  lod1ConstructionColor,
  lod1ConstructionScale,
  lod1DwellingScale,
  type Lod1ConstructionScale,
  type Lod1DwellingScale,
} from "./viewer-lod1-scale";
import type { Lod1Ambito } from "./lod1-ambitos";
import type {
  Lod1BuildingFeature,
  Lod1Collection,
  Lod1ColorMode,
  Lod1Legend,
} from "./viewer-lod1";

export type Lod1StatsBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

export type Lod1StatsPoint = {
  feature: Lod1BuildingFeature;
  lon: number;
  lat: number;
};

/** Tramo de inmuebles residenciales. */
export type Lod1StatsBar = {
  /** Identificador estable del tramo: «0», «1», «5-7»… */
  categoria: string;
  label: string;
  shortLabel?: string;
  /** Edificios del tramo. */
  count: number;
  /** Suma de inmuebles residenciales de esos edificios. */
  inmuebles: number;
  color: string;
};

/** Peso de los edificios con más inmuebles, solo cuando es significativo. */
export type Lod1Concentracion = {
  edificios: number;
  inmuebles: number;
  porcentaje: number;
};

export type Lod1StatsUseBar = {
  use: string;
  label: string;
  count: number;
  color: string;
};

/** Barra del histograma de fecha de construcción: una década completa. */
export type Lod1StatsConstructionBar = {
  /** Primer año de la década (1960 para 1960–1969). */
  decade: number;
  /** Rango de la década, p. ej. «1960–1969». */
  label: string;
  count: number;
  color: string;
};

export type Lod1StatsSummary = {
  /** Edificios publicados del ámbito. */
  edificios: number;
  /** Edificios del ámbito con al menos un inmueble residencial. */
  residentialBuildings: number;
  /** Edificios del ámbito cuya altura tiene calidad «baja». */
  lowHeightQuality: number;
  dwellingsTotal: number;
  dwellingsMedian: number | null;
  dwellingsMissing: number;
  heightMedian: number | null;
  heightMax: number | null;
  uses: Lod1StatsUseBar[];
  dwellings: Lod1StatsBar[];
  concentracion: Lod1Concentracion | null;
  constructions: {
    bars: Lod1StatsConstructionBar[];
    /** Rango de años de toda la capa (dominio de las décadas). */
    minYear: number | null;
    maxYear: number | null;
    /** Rango real de años de los edificios del ámbito. */
    ambitoMinYear: number | null;
    ambitoMaxYear: number | null;
    medianYear: number | null;
    /** Edificios del ámbito sin año de construcción. */
    missing: number;
  };
};

/** Cifras de «Calidad y cobertura», siempre sobre el ámbito completo. */
export type Lod1Calidad = {
  publicados: number;
  calidadBaja: number;
  sinAnio: number;
  sinUso: number;
};

/** Indicadores, gráficos y calidad del Gemelo urbano. */
export type Lod1Dashboard = {
  setLoading: () => void;
  setError: (message: string, onRetry: () => void) => void;
  update: (summary: Lod1StatsSummary, ambito: Lod1Ambito, calidad: Lod1Calidad) => void;
  /** Marca el gráfico que colorea el mapa. */
  setTheme: (mode: Lod1ColorMode) => void;
  /** Leyenda del mapa para la temática de construcción. */
  setLegend: (legend: Lod1Legend) => void;
};

/** Con separador también en los millares de cuatro cifras, como en la especificación. */
const NUMBER_FORMAT = new Intl.NumberFormat("es-ES", { useGrouping: true });
const DECIMAL_FORMAT = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 1,
});
const PERCENT_FORMAT = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 0,
});

const NO_DATA_MESSAGE = "Sin edificios en el ámbito.";
const LOADING_MESSAGE = "Cargando datos de la capa LOD1…";
const UNAVAILABLE_MESSAGE = "Datos no disponibles.";

/** Edificios con inmuebles a partir de los cuales se describe la concentración. */
const CONCENTRACION_MINIMO = 100;

function median(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle] ?? null;
  }
  const low = sorted[middle - 1];
  const high = sorted[middle];
  return low === undefined || high === undefined ? null : (low + high) / 2;
}

function visitRing(
  ring: [number, number][],
  box: { minLon: number; maxLon: number; minLat: number; maxLat: number },
): void {
  for (const position of ring) {
    const [lon, lat] = position;
    if (lon < box.minLon) {
      box.minLon = lon;
    }
    if (lon > box.maxLon) {
      box.maxLon = lon;
    }
    if (lat < box.minLat) {
      box.minLat = lat;
    }
    if (lat > box.maxLat) {
      box.maxLat = lat;
    }
  }
}

/** Centro del rectángulo envolvente de la huella, en longitud y latitud. */
export function lod1FeatureCenter(feature: Lod1BuildingFeature): [number, number] {
  const box = {
    minLon: Infinity,
    maxLon: -Infinity,
    minLat: Infinity,
    maxLat: -Infinity,
  };
  if (feature.geometry.type === "Polygon") {
    for (const ring of feature.geometry.coordinates) {
      visitRing(ring, box);
    }
  } else {
    for (const polygon of feature.geometry.coordinates) {
      for (const ring of polygon) {
        visitRing(ring, box);
      }
    }
  }
  return [(box.minLon + box.maxLon) / 2, (box.minLat + box.maxLat) / 2];
}

export function buildLod1StatsPoints(collection: Lod1Collection): Lod1StatsPoint[] {
  return collection.features.map((feature) => {
    const [lon, lat] = lod1FeatureCenter(feature);
    return { feature, lon, lat };
  });
}

export function lod1PointInBounds(
  lon: number,
  lat: number,
  bounds: Lod1StatsBounds,
): boolean {
  const inLongitude =
    bounds.west <= bounds.east
      ? lon >= bounds.west && lon <= bounds.east
      : lon >= bounds.west || lon <= bounds.east;
  return inLongitude && lat >= bounds.south && lat <= bounds.north;
}

function dwellingRangeLabel(low: number, high: number): string {
  return low === high ? String(low) : `${low}–${high}`;
}

function buildDwellingBins(
  features: Lod1BuildingFeature[],
  scale: Lod1DwellingScale | null,
): { bins: Lod1StatsBar[]; missing: number } {
  const bins: Lod1StatsBar[] = [];
  const counts: number[] = [];
  const sums: number[] = [];
  let missing = 0;
  const hasZeroBin =
    Boolean(scale?.hasZero) ||
    features.some((feature) => feature.properties.dwellings === 0);
  const positiveStart = hasZeroBin ? 1 : 0;
  if (hasZeroBin) {
    bins.push({
      categoria: "0",
      label: "0 inmuebles residenciales",
      shortLabel: "0",
      count: 0,
      inmuebles: 0,
      color: rgbaCss(DWELLING_ZERO_COLOR),
    });
    counts.push(0);
    sums.push(0);
  }
  if (scale) {
    for (let index = 0; index < 7; index += 1) {
      const previousLimit = scale.breaks[index - 1];
      const low = previousLimit === undefined ? scale.min : previousLimit + 1;
      const high = scale.breaks[index] ?? scale.max;
      const range = dwellingRangeLabel(low, high);
      bins.push({
        categoria: low === high ? String(low) : `${low}-${high}`,
        label:
          range === "1" ? "1 inmueble residencial" : `${range} inmuebles residenciales`,
        shortLabel: range,
        count: 0,
        inmuebles: 0,
        color: rgbaCss(DWELLING_COLORS[index] ?? DWELLING_NO_DATA_COLOR),
      });
      counts.push(0);
      sums.push(0);
    }
  }

  for (const feature of features) {
    const value = feature.properties.dwellings;
    if (value === null || !Number.isFinite(value) || value < 0) {
      missing += 1;
      continue;
    }
    if (value === 0) {
      if (hasZeroBin) {
        counts[0] = (counts[0] ?? 0) + 1;
      }
      continue;
    }
    if (!scale) {
      continue;
    }
    let classIndex = scale.breaks.length;
    for (let index = 0; index < scale.breaks.length; index += 1) {
      const limit = scale.breaks[index];
      if (limit !== undefined && value <= limit) {
        classIndex = index;
        break;
      }
    }
    const target = positiveStart + classIndex;
    counts[target] = (counts[target] ?? 0) + 1;
    sums[target] = (sums[target] ?? 0) + value;
  }

  for (let index = 0; index < bins.length; index += 1) {
    const bin = bins[index];
    if (bin) {
      bin.count = counts[index] ?? 0;
      bin.inmuebles = sums[index] ?? 0;
    }
  }
  return { bins, missing };
}

/** Primer año de la década de un año (1969 → 1960). */
export function lod1Decade(year: number): number {
  return Math.floor(year / 10) * 10;
}

/**
 * El 10 % de los edificios de la lista con más inmuebles. Se describe si hay edificios
 * con inmuebles suficientes y ese grupo reúne al menos el 30 % del total.
 */
function concentracion(
  edificios: number,
  inmuebles: number[],
  total: number,
): Lod1Concentracion | null {
  const conInmuebles = inmuebles.filter((value) => value >= 1).length;
  if (conInmuebles < CONCENTRACION_MINIMO) {
    return null;
  }
  const grupo = Math.round(edificios * 0.1);
  const suma = [...inmuebles]
    .sort((a, b) => b - a)
    .slice(0, grupo)
    .reduce((acumulado, value) => acumulado + value, 0);
  return suma >= total * 0.3
    ? {
        edificios: grupo,
        inmuebles: suma,
        porcentaje: Math.round((suma / total) * 100),
      }
    : null;
}

/** Escalas y dominio de años de la colección completa, comunes a todo lo que se resume. */
export type Lod1ResumenContexto = {
  dwellingScale: Lod1DwellingScale | null;
  constructionScale: Lod1ConstructionScale | null;
  minYear: number | null;
  maxYear: number | null;
};

/** Indicadores de los edificios de un ámbito, sin depender del encuadre. */
export function summarizeLod1Ambito(
  collection: Lod1Collection,
  ambitoId: string,
  scales: {
    dwellingScale?: Lod1DwellingScale | null;
    constructionScale?: Lod1ConstructionScale | null;
  } = {},
): Lod1StatsSummary {
  const years = collection.features
    .map((feature) => feature.properties.construction_year)
    .filter((year): year is number => year !== null);
  return summarizeLod1Edificios(
    collection.features.filter((feature) => feature.properties.ambito?.id === ambitoId),
    {
      dwellingScale:
        scales.dwellingScale === undefined
          ? lod1DwellingScale(collection)
          : scales.dwellingScale,
      constructionScale:
        scales.constructionScale === undefined
          ? lod1ConstructionScale(collection)
          : scales.constructionScale,
      minYear: years.length > 0 ? Math.min(...years) : null,
      maxYear: years.length > 0 ? Math.max(...years) : null,
    },
  );
}

/** Resume la lista de edificios que recibe; no decide cuáles entran. */
export function summarizeLod1Edificios(
  features: Lod1BuildingFeature[],
  contexto: Lod1ResumenContexto,
): Lod1StatsSummary {
  const { dwellingScale, constructionScale, minYear, maxYear } = contexto;

  const useCounts = new Map<string, { count: number; label: string }>();
  const dwellingValues: number[] = [];
  const heights: number[] = [];
  const years: number[] = [];
  let dwellingsTotal = 0;
  let residentialBuildings = 0;
  let lowHeightQuality = 0;
  let constructionMissing = 0;

  for (const feature of features) {
    const properties = feature.properties;
    const use = isLod1Use(properties.use) ? properties.use : "unknown";
    const current = useCounts.get(use);
    if (current) {
      current.count += 1;
    } else {
      useCounts.set(use, {
        count: 1,
        label: properties.use_label || lod1UseLabel(use),
      });
    }
    if (properties.dwellings !== null && properties.dwellings >= 0) {
      dwellingsTotal += properties.dwellings;
      dwellingValues.push(properties.dwellings);
      if (properties.dwellings >= 1) {
        residentialBuildings += 1;
      }
    }
    if (properties.height_quality === "baja") {
      lowHeightQuality += 1;
    }
    heights.push(properties.height_m);
    const year = properties.construction_year;
    if (year === null) {
      constructionMissing += 1;
    } else {
      years.push(year);
    }
  }

  const uses: Lod1StatsUseBar[] = Array.from(useCounts.entries())
    .map(([use, data]) => ({
      use,
      label: data.label,
      count: data.count,
      color: rgbaCss(lod1UseColor(use)),
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.label.localeCompare(b.label, "es") ||
        a.use.localeCompare(b.use, "es"),
    );

  const dwellingData = buildDwellingBins(features, dwellingScale);

  const decadeCounts = new Map<number, number>();
  for (const year of years) {
    const decade = lod1Decade(year);
    decadeCounts.set(decade, (decadeCounts.get(decade) ?? 0) + 1);
  }
  const constructionBars: Lod1StatsConstructionBar[] = [];
  if (minYear !== null && maxYear !== null) {
    for (let decade = lod1Decade(minYear); decade <= maxYear; decade += 10) {
      // El color de la década es el de su año central dentro del rango de la capa.
      const colorYear = Math.min(Math.max(decade + 5, minYear), maxYear);
      constructionBars.push({
        decade,
        label: `${decade}–${decade + 9}`,
        count: decadeCounts.get(decade) ?? 0,
        color: rgbaCss(lod1ConstructionColor(colorYear, constructionScale)),
      });
    }
  }

  return {
    edificios: features.length,
    residentialBuildings,
    lowHeightQuality,
    dwellingsTotal,
    dwellingsMedian: median(dwellingValues),
    dwellingsMissing: features.length - dwellingValues.length,
    heightMedian: median(heights),
    heightMax: heights.length > 0 ? Math.max(...heights) : null,
    uses,
    dwellings: dwellingData.bins,
    concentracion: concentracion(features.length, dwellingValues, dwellingsTotal),
    constructions: {
      bars: constructionBars,
      minYear,
      maxYear,
      ambitoMinYear: years.length > 0 ? Math.min(...years) : null,
      ambitoMaxYear: years.length > 0 ? Math.max(...years) : null,
      medianYear: median(years),
      missing: constructionMissing,
    },
  };
}

export function resumirCalidadLod1Ambito(
  collection: Lod1Collection,
  ambitoId: string,
): Lod1Calidad {
  const features = collection.features.filter(
    (feature) => feature.properties.ambito?.id === ambitoId,
  );
  const contar = (
    cumple: (properties: Lod1BuildingFeature["properties"]) => boolean,
  ): number => features.filter((feature) => cumple(feature.properties)).length;
  return {
    publicados: features.length,
    calidadBaja: contar((properties) => properties.height_quality === "baja"),
    sinAnio: contar((properties) => properties.construction_year === null),
    sinUso: contar(
      (properties) => !isLod1Use(properties.use) || properties.use === "unknown",
    ),
  };
}

function formatHeight(value: number | null): string {
  return value === null ? "—" : `${DECIMAL_FORMAT.format(value)} m`;
}

function formatShare(count: number, total: number): string {
  const share = total > 0 ? (count / total) * 100 : 0;
  // Un recuento distinto de cero no se presenta como 0 %.
  return count > 0 && share < 0.5 ? "<1 %" : `${PERCENT_FORMAT.format(share)} %`;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createKpi(
  id: string,
  label: string,
  value: string,
  detail: string,
): HTMLElement {
  const wrapper = element("div", "gemelo-kpi");
  wrapper.dataset.kpi = id;
  const definition = element("dd", "");
  definition.append(element("strong", "", value), element("span", "", detail));
  wrapper.append(element("dt", "", label), definition);
  return wrapper;
}

function createKpis(summary: Lod1StatsSummary): HTMLDListElement {
  const { edificios, residentialBuildings } = summary;
  const { medianYear, missing } = summary.constructions;
  const sinDatos = summary.dwellingsMedian === null;
  const list = element("dl", "gemelo-kpis-list");
  list.append(
    createKpi(
      "edificios",
      "Edificios",
      NUMBER_FORMAT.format(edificios),
      "Publicados en el ámbito",
    ),
    createKpi(
      "inmuebles",
      "Inmuebles residenciales",
      sinDatos ? "—" : NUMBER_FORMAT.format(summary.dwellingsTotal),
      sinDatos
        ? "Sin datos"
        : `${NUMBER_FORMAT.format(residentialBuildings)} de ${NUMBER_FORMAT.format(edificios)} edificios ${residentialBuildings === 1 ? "tiene" : "tienen"} inmuebles residenciales`,
    ),
    createKpi(
      "altura",
      "Altura mediana",
      formatHeight(summary.heightMedian),
      summary.heightMax === null
        ? "Sin datos"
        : `Máxima: ${formatHeight(summary.heightMax)}`,
    ),
    createKpi(
      "anio",
      "Año mediano de construcción",
      medianYear === null ? "—" : String(Math.round(medianYear)),
      `${NUMBER_FORMAT.format(missing)} ${missing === 1 ? "edificio" : "edificios"} sin año`,
    ),
  );
  return list;
}

type BarraGrafico = {
  categoria: string;
  label: string;
  /** Rótulo visible si el completo no cabe bajo la columna. */
  corto?: string;
  count: number;
  color: string;
  /** Solo en los tramos de inmuebles. */
  inmuebles?: number;
};

type Unidad = "edificios" | "inmuebles";

function createBar(bar: BarraGrafico): HTMLLIElement {
  const item = element("li", "gemelo-bar");
  item.dataset.categoria = bar.categoria;
  item.dataset.edificios = String(bar.count);
  if (bar.inmuebles !== undefined) item.dataset.inmuebles = String(bar.inmuebles);
  const track = element("span", "gemelo-bar-track");
  track.setAttribute("aria-hidden", "true");
  const fill = element("span", "gemelo-bar-fill");
  fill.style.setProperty("--bar-color", bar.color);
  track.append(fill);
  const label = element("span", "gemelo-bar-label", bar.label);
  if (bar.corto !== undefined) {
    const corto = element("span", "gemelo-bar-corto", bar.corto);
    corto.setAttribute("aria-hidden", "true");
    label.replaceChildren(element("span", "visually-hidden", bar.label), corto);
  }
  item.append(label, track, element("span", "gemelo-bar-value"));
  return item;
}

/** Valor y longitud de cada barra en la unidad pedida, sin volver a crearlas. */
function pintarBarras(list: HTMLElement, unidad: Unidad): void {
  const items = Array.from(list.querySelectorAll<HTMLElement>(".gemelo-bar"));
  const valor = (item: HTMLElement): number | null => {
    const dato =
      unidad === "inmuebles" ? item.dataset.inmuebles : item.dataset.edificios;
    return dato === undefined ? null : Number(dato);
  };
  const maximo = Math.max(1, ...items.map((item) => valor(item) ?? 0));
  for (const item of items) {
    const actual = valor(item);
    item.querySelector<HTMLElement>(".gemelo-bar-value")!.textContent =
      actual === null ? "—" : NUMBER_FORMAT.format(actual);
    const fill = item.querySelector<HTMLElement>(".gemelo-bar-fill")!;
    const proporcion = (actual ?? 0) / maximo;
    item.style.setProperty("--bar-size", `${proporcion * 100}%`);
    item.style.setProperty("--bar-ratio", String(proporcion));
    fill.hidden = !actual;
  }
}

function createDataTable(
  captionText: string,
  headers: string[],
  rows: string[][],
): HTMLTableElement {
  const table = element("table", "");
  table.append(element("caption", "", captionText));
  const thead = element("thead", "");
  const headRow = element("tr", "");
  for (const header of headers) {
    const th = element("th", "", header);
    th.scope = "col";
    headRow.append(th);
  }
  thead.append(headRow);
  const tbody = element("tbody", "");
  for (const [label = "", ...values] of rows) {
    const row = element("tr", "");
    const th = element("th", "", label);
    th.scope = "row";
    row.append(th, ...values.map((value) => element("td", "", value)));
    tbody.append(row);
  }
  table.append(thead, tbody);
  return table;
}

const TEMAS: readonly Lod1ColorMode[] = ["use", "dwellings", "construction"];

export function createLod1Dashboard(
  root: HTMLElement,
  options: { onThemeChange: (mode: Lod1ColorMode) => void },
): Lod1Dashboard {
  const consulta = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const node = root.querySelector<T>(selector);
    if (!node) {
      throw new Error("No se encontraron los indicadores del Gemelo urbano.");
    }
    return node;
  };
  const indicadores = consulta("#gemelo-indicadores");
  const kpis = consulta("#gemelo-kpis");
  const calidadLista = consulta("#gemelo-calidad-lista");
  const concentracionTexto = consulta("#gemelo-concentracion");
  const leyenda = consulta("#gemelo-leyenda");
  const leyendaTitulo = consulta("#gemelo-leyenda-titulo");
  const leyendaLista = consulta("#gemelo-leyenda-lista");
  const unidades = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-unidad]"),
  );
  const graficos = TEMAS.map((tema) => {
    const seccion = consulta(`.gemelo-chart[data-tema="${tema}"]`);
    const parte = <T extends HTMLElement = HTMLElement>(selector: string): T =>
      seccion.querySelector<T>(selector)!;
    return {
      tema,
      seccion,
      boton: parte<HTMLButtonElement>("[data-lod1-theme]"),
      titulo: parte("h3").textContent ?? "",
      meta: parte("[data-chart-meta]"),
      barras: parte("[data-chart-bars]"),
      detalles: parte("[data-chart-details]"),
      tabla: parte("[data-chart-table]"),
    };
  });
  const [usos, tramos, decadas] = graficos as [
    (typeof graficos)[number],
    (typeof graficos)[number],
    (typeof graficos)[number],
  ];
  let unidad: Unidad = "edificios";
  /** Selector de la composición estrecha, equivalente a «Ver en el mapa». */
  const selector = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-tematica]"),
  );

  /** Sustituye gráficos y calidad por un mensaje: nunca ceros sin datos. */
  const vaciar = (mensaje: string): void => {
    for (const grafico of graficos) {
      grafico.meta.textContent = "";
      grafico.barras.replaceChildren(element("li", "gemelo-vacio", mensaje));
      grafico.tabla.replaceChildren();
      grafico.detalles.hidden = true;
    }
    concentracionTexto.hidden = true;
    calidadLista.replaceChildren(element("li", "gemelo-vacio", mensaje));
  };

  const setTheme = (mode: Lod1ColorMode): void => {
    for (const { tema, seccion, boton, titulo } of graficos) {
      const activo = tema === mode;
      const texto = activo ? "En el mapa" : "Ver en el mapa";
      seccion.classList.toggle("is-active", activo);
      boton.setAttribute("aria-pressed", String(activo));
      boton.setAttribute("aria-label", `${texto}: ${titulo}`);
      boton.textContent = texto;
    }
    leyenda.hidden = mode !== "construction";
    for (const boton of selector) {
      boton.setAttribute("aria-pressed", String(boton.dataset.tematica === mode));
    }
  };

  for (const { tema, boton } of [
    ...graficos,
    ...selector.map((boton) => ({
      tema: boton.dataset.tematica as Lod1ColorMode,
      boton,
    })),
  ]) {
    boton.addEventListener("click", () => {
      setTheme(tema);
      options.onThemeChange(tema);
    });
  }

  for (const boton of unidades) {
    boton.addEventListener("click", () => {
      unidad = boton.dataset.unidad === "inmuebles" ? "inmuebles" : "edificios";
      for (const otro of unidades) {
        otro.setAttribute("aria-pressed", String(otro.dataset.unidad === unidad));
      }
      pintarBarras(tramos.barras, unidad);
    });
  }

  const setLoading = (): void => {
    // El botón «Reintentar» desaparece: el foco se queda en los indicadores.
    if (kpis.contains(document.activeElement)) indicadores.focus();
    kpis.replaceChildren(element("p", "gemelo-vacio", LOADING_MESSAGE));
    vaciar(LOADING_MESSAGE);
  };

  const setError = (message: string, onRetry: () => void): void => {
    const conFoco = indicadores.contains(document.activeElement);
    const retry = element("button", "gemelo-boton", "Reintentar");
    retry.type = "button";
    retry.addEventListener("click", () => {
      indicadores.focus();
      onRetry();
    });
    const aviso = element("div", "gemelo-error");
    aviso.append(element("p", "", message), retry);
    kpis.replaceChildren(aviso);
    vaciar(UNAVAILABLE_MESSAGE);
    if (conFoco) retry.focus();
  };

  const pintarGrafico = (
    grafico: (typeof graficos)[number],
    barras: BarraGrafico[],
    tabla: HTMLTableElement,
  ): void => {
    grafico.barras.replaceChildren(...barras.map(createBar));
    pintarBarras(grafico.barras, grafico === tramos ? unidad : "edificios");
    grafico.tabla.replaceChildren(tabla);
    grafico.detalles.hidden = false;
  };

  const pintarCalidad = (calidad: Lod1Calidad, ambito: Lod1Ambito): void => {
    const lineas = [
      `Edificios publicados: ${NUMBER_FORMAT.format(calidad.publicados)}.`,
      // Sin el dato en el registro se omite la cifra: no es un cero.
      ...(ambito.excluidos === undefined
        ? []
        : [
            `Excluidos por falta de altimetría: ${NUMBER_FORMAT.format(ambito.excluidos)}.`,
          ]),
      `Con altura de calidad «baja»: ${NUMBER_FORMAT.format(calidad.calidadBaja)} (${formatShare(calidad.calidadBaja, calidad.publicados)}).`,
      `Sin año de construcción: ${NUMBER_FORMAT.format(calidad.sinAnio)}.`,
      `Sin uso declarado: ${NUMBER_FORMAT.format(calidad.sinUso)}.`,
      `Delimitación del ámbito: ${ambito.fuente}.`,
    ];
    calidadLista.replaceChildren(...lineas.map((linea) => element("li", "", linea)));
  };

  const update = (
    summary: Lod1StatsSummary,
    ambito: Lod1Ambito,
    calidad: Lod1Calidad,
  ): void => {
    kpis.replaceChildren(createKpis(summary));
    if (summary.edificios === 0) {
      vaciar(NO_DATA_MESSAGE);
      pintarCalidad(calidad, ambito);
      return;
    }
    pintarCalidad(calidad, ambito);
    const total = summary.edificios;
    const edificios = (count: number): string[] => [
      NUMBER_FORMAT.format(count),
      formatShare(count, total),
    ];

    usos.meta.textContent = `${NUMBER_FORMAT.format(total)} edificios`;
    pintarGrafico(
      usos,
      summary.uses.map((item) => ({ categoria: item.use, ...item })),
      createDataTable(
        "Edificios por uso prioritario",
        ["Uso prioritario", "Edificios", "Porcentaje"],
        summary.uses.map((item) => [item.label, ...edificios(item.count)]),
      ),
    );

    tramos.meta.textContent = `${NUMBER_FORMAT.format(summary.dwellingsTotal)} inmuebles residenciales${
      summary.dwellingsMedian === null
        ? ""
        : ` · mediana ${DECIMAL_FORMAT.format(summary.dwellingsMedian)} por edificio`
    }`;
    const barrasTramos: BarraGrafico[] = summary.dwellings.map((bin) => ({
      categoria: bin.categoria,
      label: bin.shortLabel ?? bin.label,
      count: bin.count,
      inmuebles: bin.inmuebles,
      color: bin.color,
    }));
    const filasTramos = summary.dwellings.map((bin) => [
      bin.label,
      ...edificios(bin.count),
      NUMBER_FORMAT.format(bin.inmuebles),
    ]);
    if (summary.dwellingsMissing > 0) {
      barrasTramos.push({
        categoria: "sin-dato",
        label: "Sin dato",
        count: summary.dwellingsMissing,
        color: rgbaCss(DWELLING_NO_DATA_COLOR),
      });
      filasTramos.push(["Sin dato", ...edificios(summary.dwellingsMissing), "—"]);
    }
    pintarGrafico(
      tramos,
      barrasTramos,
      createDataTable(
        "Edificios e inmuebles por tramo de inmuebles residenciales",
        ["Tramo", "Edificios", "Porcentaje", "Inmuebles"],
        filasTramos,
      ),
    );
    concentracionTexto.hidden = !summary.concentracion;
    concentracionTexto.textContent = summary.concentracion
      ? `El 10 % de los edificios con más inmuebles reúne el ${summary.concentracion.porcentaje} % del total.`
      : "";

    const { bars, missing, ambitoMinYear, ambitoMaxYear, medianYear } =
      summary.constructions;
    decadas.meta.textContent =
      ambitoMinYear === null || ambitoMaxYear === null
        ? "Sin datos"
        : `Fecha de construcción entre ${ambitoMinYear} y ${ambitoMaxYear}${
            medianYear === null ? "" : ` · mediana ${Math.round(medianYear)}`
          }`;
    const barrasDecadas: BarraGrafico[] = bars.map((bar) => ({
      categoria: String(bar.decade),
      label: bar.label,
      corto: String(bar.decade),
      count: bar.count,
      color: bar.color,
    }));
    const filasDecadas = bars.map((bar) => [bar.label, ...edificios(bar.count)]);
    if (missing > 0) {
      barrasDecadas.push({
        categoria: "sin-dato",
        label: "Sin dato",
        count: missing,
        color: rgbaCss(CONSTRUCTION_NO_DATA_COLOR),
      });
      filasDecadas.push(["Sin dato", ...edificios(missing)]);
    }
    pintarGrafico(
      decadas,
      barrasDecadas,
      createDataTable(
        "Edificios por década de construcción",
        ["Década", "Edificios", "Porcentaje"],
        filasDecadas,
      ),
    );
  };

  const setLegend = (legend: Lod1Legend): void => {
    leyendaTitulo.textContent = legend.title;
    leyendaLista.replaceChildren(
      ...legend.items.map((item) => {
        const entry = element("li", "");
        const swatch = element("span", "lod1-legend-swatch");
        swatch.style.background = item.color;
        swatch.setAttribute("aria-hidden", "true");
        entry.append(swatch, item.label);
        return entry;
      }),
    );
  };

  setTheme("use");
  setLoading();

  return { setLoading, setError, update, setTheme, setLegend };
}
