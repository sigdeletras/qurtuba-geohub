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
  lod1DwellingScale,
  type Lod1DwellingScale,
} from "./viewer-lod1-scale";
import {
  LOD1_SIN_FILTROS,
  alternar,
  cumpleFiltros,
  elegirDecada,
  hayFiltros,
  lod1Decade,
  lod1Decadas,
  lod1TramoDe,
  lod1Tramos,
  lod1UsoDe,
  pulsarDecada,
  type Lod1FiltroClave,
  type Lod1Filtros,
} from "./viewer-lod1-filters";
import { PANTALLA_ESTRECHA } from "./viewer-gemelo-dashboard";
import { icono } from "./viewer-icons";
import type { Lod1Ambito } from "./lod1-ambitos";
import type { Lod1BuildingFeature, Lod1Collection, Lod1ColorMode } from "./viewer-lod1";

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

/** Cifras con filtros activos (spec `gemelo-filtros`). */
export type Lod1Filtrado = {
  filtros: Lod1Filtros;
  /** Cumplen todos los filtros: indicadores y concentración. */
  todos: Lod1StatsSummary;
  /** Universo de cada gráfico: todos los filtros menos el suyo. */
  uso: Lod1StatsSummary;
  inmuebles: Lod1StatsSummary;
  construccion: Lod1StatsSummary;
};

/** Indicadores, gráficos y calidad del Gemelo urbano. */
export type Lod1Dashboard = {
  setLoading: () => void;
  setError: (message: string, onRetry: () => void) => void;
  /** `summary` es el del ámbito sin filtros; `filtrado` falta si no hay ninguno. */
  update: (
    summary: Lod1StatsSummary,
    ambito: Lod1Ambito,
    calidad: Lod1Calidad,
    filtrado?: Lod1Filtrado,
  ) => void;
  /** Marca el gráfico que colorea el mapa. */
  setTheme: (mode: Lod1ColorMode) => void;
  /** La leyenda «Sin dato» solo hace falta si la capa tiene edificios sin año. */
  setSinAnio: (haySinAnio: boolean) => void;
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
const NOTA_TABLA_FILTRADA =
  "Porcentajes sobre la suma del gráfico, que no aplica su propio filtro.";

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
  const hasZeroBin =
    Boolean(scale?.hasZero) ||
    features.some((feature) => feature.properties.dwellings === 0);
  const tramos = lod1Tramos(scale, hasZeroBin);
  const bins: Lod1StatsBar[] = tramos.map((tramo, index) => {
    if (tramo.max === 0) {
      return {
        categoria: tramo.categoria,
        label: "0 inmuebles residenciales",
        shortLabel: "0",
        count: 0,
        inmuebles: 0,
        color: rgbaCss(DWELLING_ZERO_COLOR),
      };
    }
    const range = dwellingRangeLabel(tramo.min, tramo.max);
    const clase = index - (hasZeroBin ? 1 : 0);
    return {
      categoria: tramo.categoria,
      label:
        range === "1" ? "1 inmueble residencial" : `${range} inmuebles residenciales`,
      shortLabel: range,
      count: 0,
      inmuebles: 0,
      color: rgbaCss(DWELLING_COLORS[clase] ?? DWELLING_NO_DATA_COLOR),
    };
  });
  let missing = 0;

  for (const feature of features) {
    const value = feature.properties.dwellings;
    if (value === null || !Number.isFinite(value) || value < 0) {
      missing += 1;
      continue;
    }
    const categoria = lod1TramoDe(value, tramos);
    const bin = bins.find((item) => item.categoria === categoria);
    if (bin) {
      bin.count += 1;
      bin.inmuebles += value;
    }
  }
  return { bins, missing };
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

/** Escala y dominio de años de la colección completa, comunes a todo lo que se resume. */
export type Lod1ResumenContexto = {
  dwellingScale: Lod1DwellingScale | null;
  minYear: number | null;
  maxYear: number | null;
};

export function lod1ResumenContexto(
  collection: Lod1Collection,
  dwellingScale: Lod1DwellingScale | null = lod1DwellingScale(collection),
): Lod1ResumenContexto {
  const years = collection.features
    .map((feature) => feature.properties.construction_year)
    .filter((year): year is number => year !== null);
  return {
    dwellingScale,
    minYear: years.length > 0 ? Math.min(...years) : null,
    maxYear: years.length > 0 ? Math.max(...years) : null,
  };
}

function edificiosDelAmbito(
  collection: Lod1Collection,
  ambitoId: string,
): Lod1BuildingFeature[] {
  return collection.features.filter(
    (feature) => feature.properties.ambito?.id === ambitoId,
  );
}

/** Indicadores de los edificios de un ámbito, sin depender del encuadre. */
export function summarizeLod1Ambito(
  collection: Lod1Collection,
  ambitoId: string,
  scales: { dwellingScale?: Lod1DwellingScale | null } = {},
): Lod1StatsSummary {
  return summarizeLod1Edificios(
    edificiosDelAmbito(collection, ambitoId),
    lod1ResumenContexto(collection, scales.dwellingScale),
  );
}

/** Edificios del ámbito que cumplen todos los filtros: los que destaca el mapa. */
export function lod1Destacados(
  collection: Lod1Collection,
  ambitoId: string,
  filtros: Lod1Filtros,
  dwellingScale: Lod1DwellingScale | null,
): ReadonlySet<string> {
  const tramos = lod1Tramos(dwellingScale);
  return new Set(
    edificiosDelAmbito(collection, ambitoId)
      .filter((feature) => cumpleFiltros(feature, filtros, tramos))
      .map((feature) => feature.properties.building_id),
  );
}

/** Resúmenes con filtros: el de todos y el universo de cada gráfico. */
export function summarizeLod1Filtros(
  collection: Lod1Collection,
  ambitoId: string,
  filtros: Lod1Filtros,
  contexto: Lod1ResumenContexto,
): Lod1Filtrado {
  const features = edificiosDelAmbito(collection, ambitoId);
  const tramos = lod1Tramos(contexto.dwellingScale);
  const resumir = (excluir?: Exclude<Lod1FiltroClave, "zona">): Lod1StatsSummary =>
    summarizeLod1Edificios(
      features.filter((feature) => cumpleFiltros(feature, filtros, tramos, excluir)),
      contexto,
    );
  return {
    filtros,
    todos: resumir(),
    uso: resumir("uso"),
    inmuebles: resumir("inmuebles"),
    construccion: resumir("construccion"),
  };
}

/** Resume la lista de edificios que recibe; no decide cuáles entran. */
export function summarizeLod1Edificios(
  features: Lod1BuildingFeature[],
  contexto: Lod1ResumenContexto,
): Lod1StatsSummary {
  const { dwellingScale, minYear, maxYear } = contexto;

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
    const use = lod1UsoDe(properties.use);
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
  const constructionBars: Lod1StatsConstructionBar[] = lod1Decadas(
    minYear,
    maxYear,
  ).map((decade) => ({
    decade,
    label: `${decade}–${decade + 9}`,
    count: decadeCounts.get(decade) ?? 0,
    // Los cortes de color caen entre décadas: toda la década es de una clase.
    color: rgbaCss(lod1ConstructionColor(decade)),
  }));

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

/** `publicados` solo llega con filtros: los indicadores describen los que cumplen. */
function createKpis(
  summary: Lod1StatsSummary,
  publicados: number | null,
): HTMLDListElement {
  const { edificios, residentialBuildings } = summary;
  const { medianYear, missing } = summary.constructions;
  // Sin edificios que sumar son 0 inmuebles, no un dato ausente.
  const sinDatos = summary.dwellingsMedian === null && edificios > 0;
  const list = element("dl", "gemelo-kpis-list");
  list.append(
    createKpi(
      "edificios",
      "Edificios",
      NUMBER_FORMAT.format(edificios),
      publicados === null
        ? "Publicados en el ámbito"
        : `de ${NUMBER_FORMAT.format(publicados)} publicados en el ámbito`,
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
      `Máxima: ${formatHeight(summary.heightMax)}`,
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
  /** Categoría en el nombre accesible del botón. */
  nombre?: string;
  count: number;
  color: string;
  /** Solo en los tramos de inmuebles. */
  inmuebles?: number;
  /** `boton` filtra con cualquier entrada; `puntero` solo con él; sin control, nada. */
  control?: "boton" | "puntero";
  marcada?: boolean;
};

type Unidad = "edificios" | "inmuebles";

function createBar(bar: BarraGrafico): HTMLLIElement {
  const item = element("li", "gemelo-bar");
  const cuerpo = element(
    bar.control === "boton" ? "button" : "span",
    "gemelo-bar-cuerpo",
  );
  if (cuerpo instanceof HTMLButtonElement) cuerpo.type = "button";
  const track = element("span", "gemelo-bar-track");
  track.setAttribute("aria-hidden", "true");
  track.append(element("span", "gemelo-bar-fill"));
  cuerpo.append(
    element("span", "gemelo-bar-label"),
    track,
    element("span", "gemelo-bar-value"),
  );
  item.append(cuerpo);
  return item;
}

/** Pone los datos en una barra ya creada, sin sustituirla: conserva el foco. */
function actualizarBarra(item: HTMLElement, bar: BarraGrafico): void {
  item.dataset.categoria = bar.categoria;
  item.dataset.edificios = String(bar.count);
  item.dataset.nombre = bar.nombre ?? bar.label;
  if (bar.inmuebles !== undefined) item.dataset.inmuebles = String(bar.inmuebles);
  item
    .querySelector<HTMLElement>(".gemelo-bar-fill")!
    .style.setProperty("--bar-color", bar.color);
  const label = item.querySelector<HTMLElement>(".gemelo-bar-label")!;
  if (bar.corto === undefined) {
    label.textContent = bar.label;
  } else {
    const corto = element("span", "gemelo-bar-corto", bar.corto);
    corto.setAttribute("aria-hidden", "true");
    label.replaceChildren(element("span", "visually-hidden", bar.label), corto);
  }
  const marcada = Boolean(bar.marcada);
  item.classList.toggle("is-marcada", marcada);
  // Una barra a cero solo se puede desmarcar.
  const inerte = bar.count === 0 && !marcada;
  const boton = item.querySelector("button");
  if (boton) {
    boton.setAttribute("aria-pressed", String(marcada));
    if (inerte) boton.setAttribute("aria-disabled", "true");
    else boton.removeAttribute("aria-disabled");
  }
  item.toggleAttribute("data-pulsable", bar.control === "puntero");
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
    const texto = actual === null ? "—" : NUMBER_FORMAT.format(actual);
    item.querySelector<HTMLElement>(".gemelo-bar-value")!.textContent = texto;
    const fill = item.querySelector<HTMLElement>(".gemelo-bar-fill")!;
    const proporcion = (actual ?? 0) / maximo;
    item.style.setProperty("--bar-size", `${proporcion * 100}%`);
    item.style.setProperty("--bar-ratio", String(proporcion));
    fill.hidden = !actual;
    const singular = unidad === "inmuebles" ? "inmueble" : "edificio";
    item
      .querySelector("button")
      ?.setAttribute(
        "aria-label",
        `${item.dataset.nombre}: ${texto} ${actual === 1 ? singular : `${singular}s`}`,
      );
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
  options: {
    onThemeChange: (mode: Lod1ColorMode) => void;
    /** Recibe el cambio a aplicar sobre los filtros vigentes, que no se guardan aquí. */
    onFiltrar?: (cambio: (actuales: Lod1Filtros) => Lod1Filtros) => void;
  },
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
  const filaFiltros = consulta("#gemelo-filtros");
  const avisoFiltros = consulta("#gemelo-filtros-aviso");
  const etiquetas = consulta("[data-filtros-lista]");
  const sinResultados = consulta("[data-filtros-vacio]");
  const notaZona = consulta("[data-filtros-zona]");
  const listaDesde = consulta<HTMLSelectElement>('[data-decada="desde"]');
  const listaHasta = consulta<HTMLSelectElement>('[data-decada="hasta"]');
  const sinAnioFuera = consulta("#gemelo-sin-anio-fuera");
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
  let tematica: Lod1ColorMode = "use";
  let haySinAnio = false;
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
    filaFiltros.hidden = true;
    avisoFiltros.hidden = true;
    sinAnioFuera.hidden = true;
    listaDesde.disabled = true;
    listaHasta.disabled = true;
  };

  const pintarLeyenda = (): void => {
    leyenda.hidden = tematica !== "construction" || !haySinAnio;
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
    tematica = mode;
    pintarLeyenda();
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

  const filtrar = (cambio: (actuales: Lod1Filtros) => Lod1Filtros): void => {
    options.onFiltrar?.(cambio);
  };
  const enfocarAmbito = (): void => {
    root.querySelector<HTMLElement>("#lod1-ambito-select")?.focus();
  };

  /** La barra de categoría que recibe la pulsación; «Sin dato» no filtra. */
  const barraPulsada = (event: Event, selector: string): HTMLElement | null => {
    const control =
      event.target instanceof Element ? event.target.closest(selector) : null;
    const item = control?.closest<HTMLElement>(".gemelo-bar") ?? null;
    return item?.dataset.categoria === "sin-dato" ? null : item;
  };
  usos.barras.addEventListener("click", (event) => {
    const item = barraPulsada(event, "button:not([aria-disabled])");
    const use = item?.dataset.categoria;
    if (use === undefined) return;
    filtrar((actuales) => ({
      ...actuales,
      usos: alternar(actuales.usos, lod1UsoDe(use)),
    }));
  });
  tramos.barras.addEventListener("click", (event) => {
    const categoria = barraPulsada(event, "button:not([aria-disabled])")?.dataset
      .categoria;
    if (categoria === undefined) return;
    filtrar((actuales) => ({
      ...actuales,
      tramos: alternar(actuales.tramos, categoria),
    }));
  });
  // Trece columnas no dan 44 px: en estrecha solo se usan las listas.
  decadas.barras.addEventListener("click", (event) => {
    const item = barraPulsada(event, "[data-pulsable]");
    if (!item || window.matchMedia?.(PANTALLA_ESTRECHA).matches) return;
    const decada = Number(item.dataset.categoria);
    filtrar((actuales) => ({
      ...actuales,
      decadas: pulsarDecada(actuales.decadas, decada),
    }));
  });

  for (const lista of [listaDesde, listaHasta]) {
    const lado = lista === listaDesde ? "desde" : "hasta";
    lista.addEventListener("change", () => {
      const valor = lista.value === "" ? null : Number(lista.value);
      const disponibles = Array.from(lista.options)
        .slice(1)
        .map((option) => Number(option.value));
      filtrar((actuales) => ({
        ...actuales,
        decadas: elegirDecada(actuales.decadas, lado, valor, disponibles),
      }));
    });
  }

  for (const boton of root.querySelectorAll("[data-filtros-quitar]")) {
    boton.addEventListener("click", () => {
      filtrar(() => LOD1_SIN_FILTROS);
      enfocarAmbito();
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
    const foco = grafico.barras.contains(document.activeElement)
      ? document.activeElement?.closest<HTMLElement>(".gemelo-bar")?.dataset.categoria
      : undefined;
    const previas = Array.from(grafico.barras.children) as HTMLElement[];
    const iguales =
      previas.length === barras.length &&
      barras.every((bar, i) => previas[i]?.dataset.categoria === bar.categoria);
    const items = iguales ? previas : barras.map(createBar);
    barras.forEach((bar, i) => actualizarBarra(items[i]!, bar));
    if (!iguales) {
      grafico.barras.replaceChildren(...items);
      // La barra de un uso que no está en el ámbito desaparece al desmarcarla.
      if (foco !== undefined) {
        const destino = items.find((item) => item.dataset.categoria === foco);
        (destino ?? grafico.barras).querySelector("button")?.focus();
      }
    }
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

  /** Fila de filtros y aviso sobre el mapa, con una etiqueta por categoría. */
  const pintarFiltros = (
    summary: Lod1StatsSummary,
    filtros: Lod1Filtros,
    cumplen: number,
  ): void => {
    const activo = hayFiltros(filtros);
    filaFiltros.hidden = !activo;
    avisoFiltros.hidden = !activo;
    sinResultados.hidden = cumplen !== 0;
    const cuenta = `${NUMBER_FORMAT.format(cumplen)} de ${NUMBER_FORMAT.format(summary.edificios)} edificios`;
    for (const texto of root.querySelectorAll("[data-filtros-cuenta]")) {
      texto.textContent = cuenta;
    }
    const { decadas: rango } = filtros;
    const marcados: Array<[string, (actuales: Lod1Filtros) => Lod1Filtros]> = [
      ...filtros.usos.map((use): [string, (actuales: Lod1Filtros) => Lod1Filtros] => [
        summary.uses.find((item) => item.use === use)?.label ?? lod1UseLabel(use),
        (actuales) => ({ ...actuales, usos: alternar(actuales.usos, use) }),
      ]),
      ...filtros.tramos.map(
        (categoria): [string, (actuales: Lod1Filtros) => Lod1Filtros] => [
          summary.dwellings.find((bin) => bin.categoria === categoria)?.label ??
            categoria,
          (actuales) => ({
            ...actuales,
            tramos: alternar(actuales.tramos, categoria),
          }),
        ],
      ),
    ];
    if (rango) {
      marcados.push([
        `${rango.desde}–${rango.hasta + 9}`,
        (actuales) => ({ ...actuales, decadas: null }),
      ]);
    }
    if (filtros.zona) {
      marcados.push(["Zona dibujada", (actuales) => ({ ...actuales, zona: null })]);
    }
    notaZona.hidden = !filtros.zona;
    etiquetas.replaceChildren(
      ...marcados.map(([nombre, quitar], indice) => {
        const boton = element("button", "gemelo-boton gemelo-etiqueta");
        boton.type = "button";
        boton.setAttribute("aria-label", `Quitar el filtro ${nombre}`);
        boton.append(element("span", "", nombre));
        boton.insertAdjacentHTML("beforeend", icono("close", "gemelo-etiqueta-icono"));
        boton.addEventListener("click", () => {
          filtrar(quitar);
          // A la siguiente; si era la última, a la anterior; sin ninguna, al ámbito.
          const restantes = etiquetas.querySelectorAll("button");
          const destino = restantes[indice] ?? restantes[indice - 1];
          if (destino) destino.focus();
          else enfocarAmbito();
        });
        const item = element("li", "");
        item.append(boton);
        return item;
      }),
    );
  };

  /** Las listas no se recrean: conservan el foco. */
  const pintarDecadas = (
    barras: readonly Lod1StatsConstructionBar[],
    rango: Lod1Filtros["decadas"],
    sinAnio: number,
  ): void => {
    const valores = ["", ...barras.map((bar) => String(bar.decade))];
    for (const lista of [listaDesde, listaHasta]) {
      const actuales = Array.from(lista.options, (option) => option.value);
      if (actuales.join() !== valores.join()) {
        lista.replaceChildren(
          new Option("Todas", ""),
          ...barras.map((bar) => new Option(bar.label, String(bar.decade))),
        );
      }
      const elegida = lista === listaDesde ? rango?.desde : rango?.hasta;
      lista.value = elegida === undefined ? "" : String(elegida);
      lista.disabled = false;
    }
    sinAnioFuera.hidden = !rango;
    sinAnioFuera.textContent = `${NUMBER_FORMAT.format(sinAnio)} ${
      sinAnio === 1 ? "edificio sin año queda" : "edificios sin año quedan"
    } fuera del filtro.`;
  };

  const update = (
    summary: Lod1StatsSummary,
    ambito: Lod1Ambito,
    calidad: Lod1Calidad,
    filtrado?: Lod1Filtrado,
  ): void => {
    const filtros = filtrado?.filtros ?? LOD1_SIN_FILTROS;
    const filtrando = hayFiltros(filtros);
    const todos = filtrado?.todos ?? summary;
    kpis.replaceChildren(createKpis(todos, filtrando ? summary.edificios : null));
    if (summary.edificios === 0) {
      vaciar(NO_DATA_MESSAGE);
      pintarCalidad(calidad, ambito);
      return;
    }
    pintarCalidad(calidad, ambito);
    pintarFiltros(summary, filtros, todos.edificios);

    const tabla = (
      titulo: string,
      cabeceras: string[],
      filas: Array<{ celdas: string[]; marcada?: boolean }>,
    ): HTMLTableElement =>
      createDataTable(
        filtrando ? `${titulo}. ${NOTA_TABLA_FILTRADA}` : titulo,
        filtrando ? [...cabeceras, "En el filtro"] : cabeceras,
        filas.map(({ celdas, marcada }) =>
          filtrando ? [...celdas, marcada ? "Sí" : "No"] : celdas,
        ),
      );
    const edificios = (count: number, total: number): string[] => [
      NUMBER_FORMAT.format(count),
      formatShare(count, total),
    ];

    // Todos los usos del ámbito, en su orden sin filtros, y los marcados que falten.
    const universoUso = filtrado?.uso ?? summary;
    const recuentos = new Map(universoUso.uses.map((item) => [item.use, item.count]));
    const barrasUso: BarraGrafico[] = [
      ...summary.uses,
      ...filtros.usos
        .filter((use) => summary.uses.every((item) => item.use !== use))
        .map((use) => ({
          use,
          label: lod1UseLabel(use),
          count: 0,
          color: rgbaCss(lod1UseColor(use)),
        })),
    ].map((item) => ({
      categoria: item.use,
      label: item.label,
      count: recuentos.get(item.use) ?? 0,
      color: item.color,
      control: "boton",
      marcada: (filtros.usos as readonly string[]).includes(item.use),
    }));
    usos.meta.textContent = `${NUMBER_FORMAT.format(universoUso.edificios)} edificios`;
    pintarGrafico(
      usos,
      barrasUso,
      tabla(
        "Edificios por uso prioritario",
        ["Uso prioritario", "Edificios", "Porcentaje"],
        barrasUso.map((bar) => ({
          celdas: [bar.label, ...edificios(bar.count, universoUso.edificios)],
          marcada: bar.marcada,
        })),
      ),
    );

    const universoTramos = filtrado?.inmuebles ?? summary;
    tramos.meta.textContent = `${NUMBER_FORMAT.format(universoTramos.dwellingsTotal)} inmuebles residenciales${
      universoTramos.dwellingsMedian === null
        ? ""
        : ` · mediana ${DECIMAL_FORMAT.format(universoTramos.dwellingsMedian)} por edificio`
    }`;
    const barrasTramos: BarraGrafico[] = universoTramos.dwellings.map((bin) => ({
      categoria: bin.categoria,
      label: bin.shortLabel ?? bin.label,
      nombre: bin.label,
      count: bin.count,
      inmuebles: bin.inmuebles,
      color: bin.color,
      control: "boton",
      marcada: filtros.tramos.includes(bin.categoria),
    }));
    const filasTramos = universoTramos.dwellings.map((bin) => ({
      celdas: [
        bin.label,
        ...edificios(bin.count, universoTramos.edificios),
        NUMBER_FORMAT.format(bin.inmuebles),
      ],
      marcada: filtros.tramos.includes(bin.categoria),
    }));
    // «Sin dato» se mantiene, aunque quede a cero, para que las barras no salten.
    if (summary.dwellingsMissing > 0) {
      const count = universoTramos.dwellingsMissing;
      barrasTramos.push({
        categoria: "sin-dato",
        label: "Sin dato",
        count,
        color: rgbaCss(DWELLING_NO_DATA_COLOR),
      });
      filasTramos.push({
        celdas: ["Sin dato", ...edificios(count, universoTramos.edificios), "—"],
        marcada: false,
      });
    }
    pintarGrafico(
      tramos,
      barrasTramos,
      tabla(
        "Edificios e inmuebles por tramo de inmuebles residenciales",
        ["Tramo", "Edificios", "Porcentaje", "Inmuebles"],
        filasTramos,
      ),
    );
    concentracionTexto.hidden = !todos.concentracion;
    concentracionTexto.textContent = todos.concentracion
      ? `El 10 % de los edificios con más inmuebles reúne el ${todos.concentracion.porcentaje} % del total.`
      : "";

    const universoDecadas = filtrado?.construccion ?? summary;
    const { bars, missing, ambitoMinYear, ambitoMaxYear, medianYear } =
      universoDecadas.constructions;
    decadas.meta.textContent =
      ambitoMinYear === null || ambitoMaxYear === null
        ? "Sin datos"
        : `Fecha de construcción entre ${ambitoMinYear} y ${ambitoMaxYear}${
            medianYear === null ? "" : ` · mediana ${Math.round(medianYear)}`
          }`;
    const marcada = (decade: number): boolean =>
      filtros.decadas !== null &&
      decade >= filtros.decadas.desde &&
      decade <= filtros.decadas.hasta;
    const unica = filtros.decadas?.desde === filtros.decadas?.hasta;
    const barrasDecadas: BarraGrafico[] = bars.map((bar) => ({
      categoria: String(bar.decade),
      label: bar.label,
      corto: String(bar.decade),
      count: bar.count,
      color: bar.color,
      // La única década elegida se puede quitar aunque esté a cero.
      control: bar.count > 0 || (unica && marcada(bar.decade)) ? "puntero" : undefined,
      marcada: marcada(bar.decade),
    }));
    const filasDecadas = bars.map((bar) => ({
      celdas: [bar.label, ...edificios(bar.count, universoDecadas.edificios)],
      marcada: marcada(bar.decade),
    }));
    if (summary.constructions.missing > 0) {
      barrasDecadas.push({
        categoria: "sin-dato",
        label: "Sin dato",
        count: missing,
        color: rgbaCss(CONSTRUCTION_NO_DATA_COLOR),
      });
      filasDecadas.push({
        celdas: ["Sin dato", ...edificios(missing, universoDecadas.edificios)],
        marcada: false,
      });
    }
    pintarGrafico(
      decadas,
      barrasDecadas,
      tabla(
        "Edificios por década de construcción",
        ["Década", "Edificios", "Porcentaje"],
        filasDecadas,
      ),
    );
    pintarDecadas(summary.constructions.bars, filtros.decadas, missing);
  };

  const setSinAnio = (hay: boolean): void => {
    haySinAnio = hay;
    pintarLeyenda();
  };

  setTheme("use");
  setLoading();

  return { setLoading, setError, update, setTheme, setSinAnio };
}
