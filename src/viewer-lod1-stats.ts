import {
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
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
import type { Lod1BuildingFeature, Lod1Collection } from "./viewer-lod1";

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

export type Lod1StatsBar = {
  label: string;
  shortLabel?: string;
  count: number;
  color: string;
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

export type Lod1StatsPanel = {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  setLoading: () => void;
  setError: (message: string) => void;
  /** Abre el panel sin avisar a `onOpen`: no cierra otros paneles ni mueve el foco. */
  show: () => void;
  update: (summary: Lod1StatsSummary, ambito: Lod1Ambito) => void;
};

export type Lod1StatsPanelOptions = {
  onOpen?: () => void;
};

const SVG_NS = "http://www.w3.org/2000/svg";
const NUMBER_FORMAT = new Intl.NumberFormat("es-ES");
const DECIMAL_FORMAT = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 1,
});
const PERCENT_FORMAT = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 0,
});

const NO_DATA_MESSAGE = "Sin edificios en el ámbito.";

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
  let missing = 0;
  const hasZeroBin =
    Boolean(scale?.hasZero) ||
    features.some((feature) => feature.properties.dwellings === 0);
  const positiveStart = hasZeroBin ? 1 : 0;
  if (hasZeroBin) {
    bins.push({
      label: "0 inmuebles residenciales",
      shortLabel: "0",
      count: 0,
      color: rgbaCss(DWELLING_ZERO_COLOR),
    });
    counts.push(0);
  }
  if (scale) {
    for (let index = 0; index < 7; index += 1) {
      const previousLimit = scale.breaks[index - 1];
      const low = previousLimit === undefined ? scale.min : previousLimit + 1;
      const high = scale.breaks[index] ?? scale.max;
      const range = dwellingRangeLabel(low, high);
      bins.push({
        label:
          range === "1" ? "1 inmueble residencial" : `${range} inmuebles residenciales`,
        shortLabel: range,
        count: 0,
        color: rgbaCss(DWELLING_COLORS[index] ?? DWELLING_NO_DATA_COLOR),
      });
      counts.push(0);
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
  }

  for (let index = 0; index < bins.length; index += 1) {
    const bin = bins[index];
    if (bin) {
      bin.count = counts[index] ?? 0;
    }
  }
  return { bins, missing };
}

/** Primer año de la década de un año (1969 → 1960). */
export function lod1Decade(year: number): number {
  return Math.floor(year / 10) * 10;
}

/**
 * Indicadores de los edificios de un ámbito, sin depender del encuadre. Las escalas y
 * las décadas salen de la colección completa, comunes a todos los ámbitos.
 */
export function summarizeLod1Ambito(
  collection: Lod1Collection,
  ambitoId: string,
  scales: {
    dwellingScale?: Lod1DwellingScale | null;
    constructionScale?: Lod1ConstructionScale | null;
  } = {},
): Lod1StatsSummary {
  const dwellingScale =
    scales.dwellingScale === undefined
      ? lod1DwellingScale(collection)
      : scales.dwellingScale;
  const constructionScale =
    scales.constructionScale === undefined
      ? lod1ConstructionScale(collection)
      : scales.constructionScale;

  const globalYears = collection.features
    .map((feature) => feature.properties.construction_year)
    .filter((year): year is number => year !== null);
  const minYear = globalYears.length > 0 ? Math.min(...globalYears) : null;
  const maxYear = globalYears.length > 0 ? Math.max(...globalYears) : null;

  const features = collection.features.filter(
    (feature) => feature.properties.ambito?.id === ambitoId,
  );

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

function formatHeight(value: number | null): string {
  return value === null ? "—" : `${DECIMAL_FORMAT.format(value)} m`;
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

type VerticalBar = {
  label: string;
  value: number;
  color: string;
  title: string;
  showValue?: boolean;
  showLabel?: boolean;
};

function createVerticalBarChart(options: {
  ariaLabel: string;
  bars: VerticalBar[];
  axisLabels: Array<{ position: number; label: string; anchor: string }>;
}): SVGSVGElement {
  const width = 320;
  const height = 112;
  const left = 8;
  const right = 312;
  const top = 16;
  const baseline = 86;
  const plotHeight = baseline - top;
  const svg = createSvgElement("svg", {
    viewBox: `0 0 ${width} ${height}`,
    class: "lod1-stats-svg",
    role: "img",
    "aria-label": options.ariaLabel,
    preserveAspectRatio: "xMidYMid meet",
  });
  const maxValue = Math.max(1, ...options.bars.map((bar) => bar.value));
  const slot = options.bars.length > 0 ? (right - left) / options.bars.length : 1;
  const barWidth = Math.max(3, Math.min(22, slot * 0.62));

  for (const fraction of [0.5, 1]) {
    const y = baseline - plotHeight * fraction;
    svg.append(
      createSvgElement("line", {
        x1: left,
        x2: right,
        y1: y,
        y2: y,
        class: "lod1-stats-svg-grid",
      }),
    );
  }
  svg.append(
    createSvgElement("line", {
      x1: left,
      x2: right,
      y1: baseline,
      y2: baseline,
      class: "lod1-stats-svg-axis",
    }),
  );

  options.bars.forEach((bar, index) => {
    const centerX = left + slot * index + slot / 2;
    const barHeight = (bar.value / maxValue) * plotHeight;
    const x = centerX - barWidth / 2;
    const y = baseline - barHeight;
    if (bar.value > 0) {
      const rect = createSvgElement("rect", {
        x: x.toFixed(2),
        y: y.toFixed(2),
        width: barWidth.toFixed(2),
        height: Math.max(1, barHeight).toFixed(2),
        rx: 2,
        fill: bar.color,
        class: "lod1-stats-svg-bar",
        "data-label": bar.label,
        "data-value": bar.value,
      });
      const title = createSvgElement("title", {});
      title.textContent = bar.title;
      rect.append(title);
      svg.append(rect);
    } else {
      const empty = createSvgElement("circle", {
        cx: centerX.toFixed(2),
        cy: baseline - 1,
        r: 1,
        class: "lod1-stats-svg-empty-bar",
        "data-label": bar.label,
        "data-value": 0,
      });
      const title = createSvgElement("title", {});
      title.textContent = bar.title;
      empty.append(title);
      svg.append(empty);
    }
    if (bar.showValue && bar.value > 0) {
      const valueText = createSvgElement("text", {
        x: centerX.toFixed(2),
        y: Math.max(9, y - 3).toFixed(2),
        "text-anchor": "middle",
        class: "lod1-stats-svg-value",
      });
      valueText.textContent = NUMBER_FORMAT.format(bar.value);
      svg.append(valueText);
    }
    if (bar.showLabel !== false) {
      const label = createSvgElement("text", {
        x: centerX.toFixed(2),
        y: baseline + 14,
        "text-anchor": "middle",
        class: "lod1-stats-svg-label",
      });
      label.textContent = bar.label;
      svg.append(label);
    }
  });

  for (const tick of options.axisLabels) {
    const x = left + (right - left) * tick.position;
    const label = createSvgElement("text", {
      x: x.toFixed(2),
      y: baseline + 14,
      "text-anchor": tick.anchor,
      class: "lod1-stats-svg-tick",
    });
    label.textContent = tick.label;
    svg.append(label);
  }

  return svg;
}

function createChartSection(
  titleId: string,
  title: string,
  meta: string,
  chart: Node,
  note?: string,
): HTMLElement {
  const section = document.createElement("section");
  section.className = "lod1-stats-chart";
  const headingId = `lod1-stats-${titleId}`;
  section.setAttribute("aria-labelledby", headingId);
  const header = document.createElement("div");
  header.className = "lod1-stats-chart-head";
  const heading = document.createElement("h3");
  heading.id = headingId;
  heading.textContent = title;
  const metaSpan = document.createElement("span");
  metaSpan.className = "lod1-stats-chart-meta";
  metaSpan.textContent = meta;
  header.append(heading, metaSpan);
  section.append(header, chart);
  if (note) {
    const noteElement = document.createElement("p");
    noteElement.className = "lod1-stats-chart-note";
    noteElement.textContent = note;
    section.append(noteElement);
  }
  return section;
}

function renderUseChart(summary: Lod1StatsSummary): HTMLElement {
  const total = summary.uses.reduce((sum, item) => sum + item.count, 0);
  const maxCount = Math.max(1, ...summary.uses.map((item) => item.count));
  const container = document.createElement("div");
  container.className = "lod1-stats-bars";
  container.setAttribute("role", "group");
  container.setAttribute("aria-label", "Distribución por uso del edificio");
  for (const item of summary.uses) {
    const row = document.createElement("div");
    row.className = "lod1-stats-bar-row";
    const label = document.createElement("span");
    label.className = "lod1-stats-bar-label";
    label.textContent = item.label;
    const track = document.createElement("span");
    track.className = "lod1-stats-bar-track";
    const fill = document.createElement("span");
    fill.className = "lod1-stats-bar-fill";
    fill.style.width = `${Math.max(2, (item.count / maxCount) * 100)}%`;
    fill.style.background = item.color;
    track.append(fill);
    const value = document.createElement("span");
    value.className = "lod1-stats-bar-value";
    value.textContent = NUMBER_FORMAT.format(item.count);
    const share = total > 0 ? (item.count / total) * 100 : 0;
    row.title = `${item.label}: ${NUMBER_FORMAT.format(item.count)} edificios (${PERCENT_FORMAT.format(share)} %)`;
    row.setAttribute(
      "aria-label",
      `${item.label}: ${NUMBER_FORMAT.format(item.count)} edificios, ${PERCENT_FORMAT.format(share)} %`,
    );
    row.append(label, track, value);
    container.append(row);
  }
  const meta = `${NUMBER_FORMAT.format(total)} edificios`;
  return createChartSection("use-title", "Uso prioritario", meta, container);
}

function renderDwellingChart(summary: Lod1StatsSummary): HTMLElement {
  const bars: VerticalBar[] = summary.dwellings.map((bin) => ({
    label: bin.shortLabel ?? bin.label,
    value: bin.count,
    color: bin.color,
    title: `${bin.label}: ${NUMBER_FORMAT.format(bin.count)} edificios`,
    showValue: true,
  }));
  if (summary.dwellingsMissing > 0) {
    bars.push({
      label: "Sin dato",
      value: summary.dwellingsMissing,
      color: rgbaCss(DWELLING_NO_DATA_COLOR),
      title: `Sin dato: ${NUMBER_FORMAT.format(summary.dwellingsMissing)} edificios`,
      showValue: true,
    });
  }
  const ariaLabel = `Inmuebles residenciales por tramos: ${bars
    .map((bar) => `${bar.title.replace(" edificios", "")}`)
    .join("; ")}`;
  const chart = createVerticalBarChart({
    ariaLabel,
    bars,
    axisLabels: [],
  });
  const meta = `${NUMBER_FORMAT.format(summary.dwellingsTotal)} inmuebles residenciales${
    summary.dwellingsMedian === null
      ? ""
      : ` · mediana ${DECIMAL_FORMAT.format(summary.dwellingsMedian)}`
  }`;
  const { residentialBuildings, edificios } = summary;
  const note = `${NUMBER_FORMAT.format(residentialBuildings)} de ${NUMBER_FORMAT.format(edificios)} edificios ${residentialBuildings === 1 ? "tiene" : "tienen"} inmuebles residenciales.`;
  return createChartSection(
    "dwellings-title",
    "Inmuebles residenciales por tramos",
    meta,
    chart,
    note,
  );
}

function renderConstructionChart(summary: Lod1StatsSummary): HTMLElement {
  const {
    bars: constructionBars,
    ambitoMinYear,
    ambitoMaxYear,
    medianYear,
    missing,
  } = summary.constructions;
  const showDecadeLabels = constructionBars.length <= 12;
  const bars: VerticalBar[] = constructionBars.map((bar) => ({
    label: String(bar.decade),
    value: bar.count,
    color: bar.color,
    title: `${bar.label}: ${NUMBER_FORMAT.format(bar.count)} edificios`,
    showLabel: showDecadeLabels,
  }));
  const axisLabels: Array<{ position: number; label: string; anchor: string }> = [];
  if (!showDecadeLabels && constructionBars.length > 0) {
    const lastIndex = Math.max(1, constructionBars.length - 1);
    const tickIndexes = Array.from(
      new Set([0, Math.round((constructionBars.length - 1) / 2), lastIndex]),
    ).filter((index) => index < constructionBars.length);
    for (const index of tickIndexes) {
      const position = index / lastIndex;
      axisLabels.push({
        position,
        label: String(constructionBars[index]?.decade ?? ""),
        anchor: position === 0 ? "start" : position === 1 ? "end" : "middle",
      });
    }
  }
  const decadeWithMax = constructionBars.reduce<Lod1StatsConstructionBar | null>(
    (best, bar) => (best === null || bar.count > best.count ? bar : best),
    null,
  );
  const range =
    ambitoMinYear === null || ambitoMaxYear === null
      ? null
      : `Fecha de construcción entre ${ambitoMinYear} y ${ambitoMaxYear}`;
  const ariaLabel =
    range === null
      ? "Fecha de construcción sin datos"
      : `${range} por décadas${
          medianYear === null ? "" : `, mediana ${Math.round(medianYear)}`
        }${
          decadeWithMax && decadeWithMax.count > 0
            ? `; década con más edificios: ${decadeWithMax.label} (${NUMBER_FORMAT.format(decadeWithMax.count)})`
            : ""
        }`;
  const chart = createVerticalBarChart({
    ariaLabel,
    bars,
    axisLabels,
  });
  const meta =
    range === null
      ? "Sin datos"
      : `${range}${medianYear === null ? "" : ` · mediana ${Math.round(medianYear)}`}`;
  const note = `Catastro informa solo el año de construcción. Sin dato: ${NUMBER_FORMAT.format(missing)} edificios.`;
  return createChartSection(
    "construction-title",
    "Fecha de construcción",
    meta,
    chart,
    note,
  );
}

function createKpi(label: string, value: string, detail: string): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "lod1-stats-kpi";
  const term = document.createElement("dt");
  term.textContent = label;
  const definition = document.createElement("dd");
  const strong = document.createElement("strong");
  strong.textContent = value;
  const span = document.createElement("span");
  span.textContent = detail;
  definition.append(strong, span);
  wrapper.append(term, definition);
  return wrapper;
}

function createDataTable(
  captionText: string,
  headers: [string, string],
  rows: Array<[string, string]>,
): HTMLTableElement {
  const table = document.createElement("table");
  const caption = document.createElement("caption");
  caption.textContent = captionText;
  table.append(caption);
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const header of headers) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = header;
    headRow.append(th);
  }
  thead.append(headRow);
  const tbody = document.createElement("tbody");
  for (const [label, value] of rows) {
    const row = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    const td = document.createElement("td");
    td.textContent = value;
    row.append(th, td);
    tbody.append(row);
  }
  table.append(thead, tbody);
  return table;
}

function renderTables(summary: Lod1StatsSummary): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const total = Math.max(1, summary.edificios);
  const useRows: Array<[string, string]> = summary.uses.map((item) => [
    item.label,
    `${NUMBER_FORMAT.format(item.count)} (${PERCENT_FORMAT.format(
      (item.count / total) * 100,
    )} %)`,
  ]);
  const dwellingRows: Array<[string, string]> = summary.dwellings.map((item) => [
    item.label,
    NUMBER_FORMAT.format(item.count),
  ]);
  if (summary.dwellingsMissing > 0) {
    dwellingRows.push(["Sin dato", NUMBER_FORMAT.format(summary.dwellingsMissing)]);
  }
  fragment.append(
    createDataTable("Uso prioritario", ["Uso prioritario", "Edificios"], useRows),
    createDataTable(
      "Inmuebles residenciales por tramos",
      ["Tramo", "Edificios"],
      dwellingRows,
    ),
  );
  const constructionRows: Array<[string, string]> = summary.constructions.bars.map(
    (bar) => [bar.label, NUMBER_FORMAT.format(bar.count)],
  );
  if (summary.constructions.missing > 0) {
    constructionRows.push([
      "Sin dato",
      NUMBER_FORMAT.format(summary.constructions.missing),
    ]);
  }
  fragment.append(
    createDataTable("Fecha de construcción", ["Década", "Edificios"], constructionRows),
  );
  return fragment;
}

export function createLod1StatsPanel(
  root: HTMLElement,
  options: Lod1StatsPanelOptions = {},
): Lod1StatsPanel {
  const panel = root.querySelector<HTMLElement>("#lod1-stats-panel");
  const toggle = root.querySelector<HTMLButtonElement>("#lod1-stats-toggle");
  const closeButton = root.querySelector<HTMLButtonElement>("#lod1-stats-close");
  const scope = root.querySelector<HTMLElement>("#lod1-stats-scope");
  const universe = root.querySelector<HTMLElement>("#lod1-stats-universe");
  const kpis = root.querySelector<HTMLElement>("#lod1-stats-kpis");
  const charts = root.querySelector<HTMLElement>("#lod1-stats-charts");
  const table = root.querySelector<HTMLElement>("#lod1-stats-table");
  const tableDetails = root.querySelector<HTMLElement>("#lod1-stats-table-details");

  if (
    !panel ||
    !toggle ||
    !scope ||
    !universe ||
    !kpis ||
    !charts ||
    !table ||
    !tableDetails
  ) {
    throw new Error("No se encontró el panel de resumen LOD1 del visor.");
  }

  let openState = false;

  const setOpen = (open: boolean, focusToggle = false): void => {
    openState = open;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (!open && focusToggle) {
      toggle.focus();
    }
  };

  const open = (): void => {
    setOpen(true);
    options.onOpen?.();
  };

  const close = (focusToggle = false): void => {
    setOpen(false, focusToggle);
  };

  toggle.addEventListener("click", () => {
    if (openState) {
      close();
    } else {
      open();
    }
  });
  closeButton?.addEventListener("click", () => close(true));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close(true);
    }
  });
  const showMessage = (message: string): void => {
    kpis.replaceChildren();
    charts.replaceChildren();
    const empty = document.createElement("p");
    empty.className = "lod1-stats-empty";
    empty.textContent = message;
    charts.append(empty);
    table.replaceChildren();
    tableDetails.hidden = true;
  };

  const setLoading = (): void => {
    scope.textContent = "Cargando datos de la capa LOD1…";
    universe.replaceChildren();
    showMessage("Cargando datos de la capa LOD1…");
  };

  const setError = (message: string): void => {
    scope.textContent = "Resumen no disponible";
    universe.replaceChildren();
    showMessage(message);
  };

  /** Universo y calidad de las cifras, siempre a la vista. */
  const renderUniverse = (summary: Lod1StatsSummary, ambito: Lod1Ambito): void => {
    const lines: string[] = [];
    // Sin el dato en el registro se omite la cifra: no es un cero.
    if (ambito.excluidos !== undefined) {
      lines.push(
        `Excluidos por falta de altimetría: ${NUMBER_FORMAT.format(ambito.excluidos)}.`,
      );
    }
    lines.push(
      `Con altura de calidad «baja»: ${NUMBER_FORMAT.format(summary.lowHeightQuality)}.`,
    );
    if (ambito.id === "noroeste") {
      lines.push(
        "Delimitación manual del piloto, no es el límite oficial del distrito.",
      );
    }
    universe.replaceChildren(
      ...lines.map((line) => {
        const item = document.createElement("span");
        item.textContent = line;
        return item;
      }),
    );
  };

  const update = (summary: Lod1StatsSummary, ambito: Lod1Ambito): void => {
    scope.textContent = `${ambito.nombre}: ${NUMBER_FORMAT.format(summary.edificios)} edificios`;
    renderUniverse(summary, ambito);

    kpis.replaceChildren(
      createKpi("Edificios", NUMBER_FORMAT.format(summary.edificios), "En el ámbito"),
      createKpi(
        "Inmuebles residenciales",
        summary.dwellingsMedian === null
          ? "—"
          : NUMBER_FORMAT.format(summary.dwellingsTotal),
        summary.dwellingsMedian === null
          ? "Sin datos"
          : `Mediana ${DECIMAL_FORMAT.format(summary.dwellingsMedian)}`,
      ),
      createKpi(
        "Altura",
        formatHeight(summary.heightMedian),
        summary.heightMax === null
          ? "Sin datos"
          : `Máx. ${formatHeight(summary.heightMax)}`,
      ),
    );

    if (summary.edificios === 0) {
      charts.replaceChildren();
      const empty = document.createElement("p");
      empty.className = "lod1-stats-empty";
      empty.textContent = NO_DATA_MESSAGE;
      charts.append(empty);
      table.replaceChildren();
      tableDetails.hidden = true;
      return;
    }

    charts.replaceChildren(
      renderUseChart(summary),
      renderDwellingChart(summary),
      renderConstructionChart(summary),
    );
    table.replaceChildren(renderTables(summary));
    tableDetails.hidden = false;
  };

  setOpen(false);
  showMessage(NO_DATA_MESSAGE);

  return {
    open: () => open(),
    show: () => setOpen(true),
    close: () => close(),
    isOpen: () => openState,
    setLoading,
    setError,
    update,
  };
}
