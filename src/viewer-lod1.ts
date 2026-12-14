import { PolygonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";
import {
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
  EDITION_COLORS,
  EDITION_NO_DATA_COLOR,
  SELECTED_FILL,
  lod1UseColor,
  lod1UseLabel,
  lod1UseLegendItems,
  rgbaCss,
  type Lod1LegendItem,
  type RgbaColor,
} from "./viewer-lod1-legend";
import { cadastralParcelUrl } from "./catastro";

export type Lod1BuildingProperties = {
  building_id: string;
  gml_id: string;
  use: string;
  use_label: string;
  condition: string;
  floors: number | null;
  height_m: number;
  base_z: number;
  top_z: number;
  height_quality: string | null;
  footprint_m2: number;
  gross_area_m2: number | null;
  dwellings: number | null;
  units: number | null;
  parts: number;
  volume_m3: number;
  edit_date: string | null;
  cadastre_url: string | null;
  facade_image_url: string | null;
};

export type Lod1PolygonCoordinates = [number, number][][];
export type Lod1MultiPolygonCoordinates = [number, number][][][];

export type Lod1Geometry =
  | { type: "Polygon"; coordinates: Lod1PolygonCoordinates }
  | { type: "MultiPolygon"; coordinates: Lod1MultiPolygonCoordinates };

export type Lod1BuildingFeature = {
  type: "Feature";
  geometry: Lod1Geometry;
  properties: Lod1BuildingProperties;
};

export type Lod1PolygonFeature = Lod1BuildingFeature & {
  geometry: { type: "Polygon"; coordinates: Lod1PolygonCoordinates };
};

export type Lod1Collection = {
  type: "FeatureCollection";
  features: Lod1BuildingFeature[];
};

export type Lod1Selection = {
  buildingId: string;
  gmlId: string;
  use: string;
  useLabel: string;
  condition: string;
  floors: number | null;
  height: number;
  baseZ: number;
  topZ: number;
  quality: string | null;
  footprint: number;
  grossArea: number | null;
  dwellings: number | null;
  units: number | null;
  parts: number;
  volume: number;
  editDate: string | null;
  cadastreUrl: string | null;
  facadeImageUrl: string | null;
};

export type Lod1ColorMode = "use" | "dwellings" | "edition";

export type Lod1DwellingScale = {
  breaks: number[];
  min: number;
  max: number;
  hasZero: boolean;
  hasMissing: boolean;
};

export type Lod1EditionScale = {
  breaks: number[];
  min: number;
  max: number;
  hasMissing: boolean;
};

export type Lod1Legend = {
  title: string;
  items: Lod1LegendItem[];
};

export type Lod1Attribute = {
  label: string;
  value: string;
  href?: string;
};

export type Lod1SelectionPanel = {
  setEnabled: (enabled: boolean) => void;
  show: (selection: Lod1Selection) => void;
  clear: (message?: string) => void;
  setLegend: (legend: Lod1Legend) => void;
  setTheme: (mode: Lod1ColorMode) => void;
};

const DWELLING_CLASS_COUNT = 7;

const DEFAULT_MESSAGE =
  "Haz clic en un edificio del Distrito Noroeste para consultar sus atributos; haz clic fuera o pulsa Limpiar selección para deseleccionar.";

const numberFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
const areaFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function integerOrNull(value: unknown): number | null {
  const number = finiteNumber(value);
  return number === null ? null : Math.trunc(number);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isoDateOrNull(value: unknown): string | null {
  return typeof value === "string" && ISO_DATE_PATTERN.test(value) ? value : null;
}

function httpUrlOrNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

function parseProperties(value: unknown): Lod1BuildingProperties | null {
  if (!isRecord(value)) {
    return null;
  }
  const buildingId = value.building_id;
  const gmlId = value.gml_id;
  const use = value.use;
  const height = finiteNumber(value.height_m);
  const baseZ = finiteNumber(value.base_z);
  const topZ = finiteNumber(value.top_z);
  const footprint = finiteNumber(value.footprint_m2);
  const volume = finiteNumber(value.volume_m3);
  const parts = finiteNumber(value.parts);
  if (
    typeof buildingId !== "string" ||
    typeof gmlId !== "string" ||
    typeof use !== "string" ||
    height === null ||
    baseZ === null ||
    topZ === null ||
    footprint === null ||
    volume === null ||
    parts === null
  ) {
    return null;
  }
  return {
    building_id: buildingId,
    gml_id: gmlId,
    use,
    use_label: stringOrNull(value.use_label) ?? lod1UseLabel(use),
    condition: stringOrNull(value.condition) ?? "unknown",
    floors: integerOrNull(value.floors),
    height_m: height,
    base_z: baseZ,
    top_z: topZ,
    height_quality: stringOrNull(value.height_quality),
    footprint_m2: footprint,
    gross_area_m2: finiteNumber(value.gross_area_m2),
    dwellings: integerOrNull(value.dwellings),
    units: integerOrNull(value.units),
    parts: Math.trunc(parts),
    volume_m3: volume,
    edit_date: isoDateOrNull(value.edit_date),
    cadastre_url: httpUrlOrNull(value.cadastre_url),
    facade_image_url: httpUrlOrNull(value.facade_image_url),
  };
}

function parseRing(value: unknown): [number, number][] | null {
  if (!Array.isArray(value) || value.length < 3) {
    return null;
  }
  const positions: [number, number][] = [];
  for (const position of value) {
    if (!Array.isArray(position) || position.length < 2) {
      return null;
    }
    const longitude = position[0];
    const latitude = position[1];
    if (
      typeof longitude !== "number" ||
      typeof latitude !== "number" ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude)
    ) {
      return null;
    }
    positions.push([longitude, latitude]);
  }
  return positions;
}

function parsePolygonCoordinates(value: unknown): Lod1PolygonCoordinates | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }
  const rings: Lod1PolygonCoordinates = [];
  for (const ring of value) {
    const parsed = parseRing(ring);
    if (!parsed) {
      return null;
    }
    rings.push(parsed);
  }
  return rings;
}

function parseMultiPolygonCoordinates(
  value: unknown,
): Lod1MultiPolygonCoordinates | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }
  const polygons: Lod1MultiPolygonCoordinates = [];
  for (const polygon of value) {
    const parsed = parsePolygonCoordinates(polygon);
    if (!parsed) {
      return null;
    }
    polygons.push(parsed);
  }
  return polygons;
}

function parseGeometry(value: unknown): Lod1Geometry | null {
  if (!isRecord(value)) {
    return null;
  }
  if (value.type === "Polygon") {
    const coordinates = parsePolygonCoordinates(value.coordinates);
    return coordinates ? { type: "Polygon", coordinates } : null;
  }
  if (value.type === "MultiPolygon") {
    const coordinates = parseMultiPolygonCoordinates(value.coordinates);
    return coordinates ? { type: "MultiPolygon", coordinates } : null;
  }
  return null;
}

export function parseLod1Collection(value: unknown): Lod1Collection | null {
  if (
    !isRecord(value) ||
    value.type !== "FeatureCollection" ||
    !Array.isArray(value.features)
  ) {
    return null;
  }
  const features: Lod1BuildingFeature[] = [];
  for (const item of value.features) {
    if (!isRecord(item) || item.type !== "Feature") {
      return null;
    }
    const geometry = parseGeometry(item.geometry);
    const properties = parseProperties(item.properties);
    if (!geometry || !properties) {
      return null;
    }
    features.push({ type: "Feature", geometry, properties });
  }
  return { type: "FeatureCollection", features };
}

export async function loadLod1Collection(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Lod1Collection> {
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${url} (${response.status}).`);
  }
  const payload: unknown = await response.json();
  const collection = parseLod1Collection(payload);
  if (!collection) {
    throw new Error("El GeoJSON LOD1 no tiene la estructura esperada.");
  }
  return collection;
}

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
  collection: Lod1Collection,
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
  for (let index = 1; index < DWELLING_CLASS_COUNT; index += 1) {
    const position = Math.floor(
      (index * (positiveValues.length - 1)) / DWELLING_CLASS_COUNT,
    );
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

export function lod1DwellingColor(
  dwellings: number | null,
  scale: Lod1DwellingScale | null,
): RgbaColor {
  if (dwellings === 0) {
    return DWELLING_ZERO_COLOR;
  }
  if (dwellings === null || !scale || dwellings < 0) {
    return DWELLING_NO_DATA_COLOR;
  }
  for (let index = 0; index < scale.breaks.length; index += 1) {
    const limit = scale.breaks[index];
    if (limit !== undefined && dwellings <= limit) {
      return DWELLING_COLORS[index] ?? DWELLING_NO_DATA_COLOR;
    }
  }
  return DWELLING_COLORS[scale.breaks.length] ?? DWELLING_NO_DATA_COLOR;
}

function dwellingRangeLabel(low: number, high: number): string {
  return low === high ? String(low) : `${low}–${high}`;
}

export function lod1DwellingLegendItems(
  scale: Lod1DwellingScale | null,
): Lod1LegendItem[] {
  if (!scale) {
    return [];
  }
  const items: Lod1LegendItem[] = [];
  if (scale.hasZero) {
    items.push({ label: "0 viviendas", color: rgbaCss(DWELLING_ZERO_COLOR) });
  }
  for (let index = 0; index < DWELLING_COLORS.length; index += 1) {
    const previousLimit = scale.breaks[index - 1];
    const low = previousLimit === undefined ? scale.min : previousLimit + 1;
    const high = scale.breaks[index] ?? scale.max;
    const color = DWELLING_COLORS[index] ?? DWELLING_NO_DATA_COLOR;
    items.push({ label: dwellingRangeLabel(low, high), color: rgbaCss(color) });
  }
  if (scale.hasMissing) {
    items.push({ label: "Sin dato", color: rgbaCss(DWELLING_NO_DATA_COLOR) });
  }
  return items;
}

export function lod1EditionYear(editDate: string | null): number | null {
  if (!editDate) {
    return null;
  }
  const match = ISO_DATE_PATTERN.exec(editDate);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  return Number.isFinite(year) ? year : null;
}

/**
 * Cortes de cuantiles para el año de edición del edificio.
 *
 * Usa la misma separación en siete clases que la temática de viviendas: seis
 * cortes calculados sobre los años publicados y elevados al entero
 * estrictamente creciente más próximo cuando los cuantiles brutos se repiten.
 */
export function lod1EditionScale(collection: Lod1Collection): Lod1EditionScale | null {
  const years: number[] = [];
  let hasMissing = false;
  for (const feature of collection.features) {
    const year = lod1EditionYear(feature.properties.edit_date);
    if (year === null) {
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
  for (let index = 1; index < DWELLING_CLASS_COUNT; index += 1) {
    const position = Math.floor((index * (years.length - 1)) / DWELLING_CLASS_COUNT);
    rawBreaks.push(years[position] ?? 0);
  }
  return {
    breaks: strictlyIncreasingBreaks(rawBreaks),
    min: years[0] ?? 0,
    max: years[years.length - 1] ?? 0,
    hasMissing,
  };
}

export function lod1EditionColor(
  editDate: string | null,
  scale: Lod1EditionScale | null,
): RgbaColor {
  const year = lod1EditionYear(editDate);
  if (year === null || !scale) {
    return EDITION_NO_DATA_COLOR;
  }
  for (let index = 0; index < scale.breaks.length; index += 1) {
    const limit = scale.breaks[index];
    if (limit !== undefined && year <= limit) {
      return EDITION_COLORS[index] ?? EDITION_NO_DATA_COLOR;
    }
  }
  return EDITION_COLORS[scale.breaks.length] ?? EDITION_NO_DATA_COLOR;
}

export function lod1EditionLegendItems(
  scale: Lod1EditionScale | null,
): Lod1LegendItem[] {
  if (!scale) {
    return [];
  }
  const items: Lod1LegendItem[] = [];
  for (let index = 0; index < EDITION_COLORS.length; index += 1) {
    const previousLimit = scale.breaks[index - 1];
    const low = previousLimit === undefined ? scale.min : previousLimit + 1;
    const high = scale.breaks[index] ?? scale.max;
    const color = EDITION_COLORS[index] ?? EDITION_NO_DATA_COLOR;
    items.push({ label: dwellingRangeLabel(low, high), color: rgbaCss(color) });
  }
  if (scale.hasMissing) {
    items.push({ label: "Sin dato", color: rgbaCss(EDITION_NO_DATA_COLOR) });
  }
  return items;
}

export function lod1Legend(
  mode: Lod1ColorMode,
  dwellingScale: Lod1DwellingScale | null = null,
  editionScale: Lod1EditionScale | null = null,
): Lod1Legend {
  if (mode === "dwellings") {
    return {
      title: "Nº de viviendas (0 separado + 7 clases por cuantiles)",
      items: lod1DwellingLegendItems(dwellingScale),
    };
  }
  if (mode === "edition") {
    return {
      title: "Fecha de edición (7 clases por cuantiles)",
      items: lod1EditionLegendItems(editionScale),
    };
  }
  return { title: "Uso del edificio", items: lod1UseLegendItems() };
}

export function lod1FillColor(
  properties: Lod1BuildingProperties,
  selectedId: string | null,
  colorMode: Lod1ColorMode = "use",
  dwellingScale: Lod1DwellingScale | null = null,
  editionScale: Lod1EditionScale | null = null,
): RgbaColor {
  if (properties.building_id === selectedId) {
    return SELECTED_FILL;
  }
  if (colorMode === "dwellings") {
    return lod1DwellingColor(properties.dwellings, dwellingScale);
  }
  if (colorMode === "edition") {
    return lod1EditionColor(properties.edit_date, editionScale);
  }
  return lod1UseColor(properties.use);
}

export function lod1RenderFeatures(collection: Lod1Collection): Lod1PolygonFeature[] {
  const renderFeatures: Lod1PolygonFeature[] = [];
  for (const feature of collection.features) {
    if (feature.geometry.type === "Polygon") {
      renderFeatures.push({
        type: "Feature",
        geometry: feature.geometry,
        properties: feature.properties,
      });
      continue;
    }
    for (const polygon of feature.geometry.coordinates) {
      renderFeatures.push({
        type: "Feature",
        geometry: { type: "Polygon", coordinates: polygon },
        properties: feature.properties,
      });
    }
  }
  return renderFeatures;
}

export function createLod1Layer(
  collection: Lod1Collection,
  selectedId: string | null,
  onSelect: (buildingId: string | null) => void,
  options: {
    colorMode?: Lod1ColorMode;
    dwellingScale?: Lod1DwellingScale | null;
    editionScale?: Lod1EditionScale | null;
  } = {},
): PolygonLayer<Lod1PolygonFeature> {
  const colorMode = options.colorMode ?? "use";
  const dwellingScale = options.dwellingScale ?? null;
  const editionScale = options.editionScale ?? null;
  const fillTrigger = `${colorMode}|${selectedId ?? ""}|${
    dwellingScale ? dwellingScale.breaks.join(",") : ""
  }|${editionScale ? editionScale.breaks.join(",") : ""}`;
  return new PolygonLayer<Lod1PolygonFeature>({
    id: "lod1-noroeste",
    data: lod1RenderFeatures(collection),
    pickable: true,
    extruded: true,
    filled: true,
    stroked: true,
    wireframe: true,
    getPolygon: (feature) => feature.geometry.coordinates as unknown as number[][][],
    getElevation: (feature) => feature.properties.height_m,
    getFillColor: (feature) =>
      lod1FillColor(
        feature.properties,
        selectedId,
        colorMode,
        dwellingScale,
        editionScale,
      ),
    getLineColor: [46, 62, 52, 90],
    lineWidthMinPixels: 1,
    elevationScale: 1,
    material: {
      ambient: 0.55,
      diffuse: 0.65,
      shininess: 32,
      specularColor: [60, 64, 70],
    },
    onClick: (info: PickingInfo<Lod1PolygonFeature>) => {
      onSelect(info.object?.properties.building_id ?? null);
      return true;
    },
    updateTriggers: { getFillColor: fillTrigger },
  });
}

export function createLod1Overlay(): MapboxOverlay {
  return new MapboxOverlay({ interleaved: true, layers: [] as Layer[] });
}

export function describeLod1Building(feature: Lod1BuildingFeature): Lod1Selection {
  const properties = feature.properties;
  return {
    buildingId: properties.building_id,
    gmlId: properties.gml_id,
    use: properties.use,
    useLabel: properties.use_label,
    condition: properties.condition,
    floors: properties.floors,
    height: properties.height_m,
    baseZ: properties.base_z,
    topZ: properties.top_z,
    quality: properties.height_quality,
    footprint: properties.footprint_m2,
    grossArea: properties.gross_area_m2,
    dwellings: properties.dwellings,
    units: properties.units,
    parts: properties.parts,
    volume: properties.volume_m3,
    editDate: properties.edit_date,
    cadastreUrl: properties.cadastre_url,
    facadeImageUrl: properties.facade_image_url,
  };
}

function qualityLabel(value: string | null): string {
  switch (value) {
    case "suficiente":
      return "Suficiente";
    case "baja":
      return "Baja";
    case "sin_datos":
      return "Sin datos";
    default:
      return value ?? "No disponible";
  }
}

function countLabel(value: number | null): string {
  return value === null ? "No disponible" : String(value);
}

function editionDateLabel(value: string | null): string {
  const match = value ? ISO_DATE_PATTERN.exec(value) : null;
  if (!match) {
    return "No disponible";
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatLod1Attributes(selection: Lod1Selection): Lod1Attribute[] {
  const cadastreHref =
    selection.cadastreUrl ?? cadastralParcelUrl(selection.buildingId);
  const facadeImageUrl = selection.facadeImageUrl;
  return [
    {
      label: "Referencia catastral",
      value: selection.buildingId,
      href: cadastreHref,
    },
    { label: "Fecha de edición", value: editionDateLabel(selection.editDate) },
    { label: "Uso", value: selection.useLabel },
    { label: "Viviendas", value: countLabel(selection.dwellings) },
    { label: "Unidades del edificio", value: countLabel(selection.units) },
    {
      label: "Plantas sobre rasante",
      value: countLabel(selection.floors),
    },
    { label: "Altura", value: `${numberFormat.format(selection.height)} m` },
    { label: "Cota base", value: `${numberFormat.format(selection.baseZ)} m` },
    { label: "Cota superior", value: `${numberFormat.format(selection.topZ)} m` },
    { label: "Calidad de altura", value: qualityLabel(selection.quality) },
    {
      label: "Superficie de huella",
      value: `${areaFormat.format(selection.footprint)} m²`,
    },
    {
      label: "Superficie construida",
      value:
        selection.grossArea === null
          ? "No disponible"
          : `${areaFormat.format(selection.grossArea)} m²`,
    },
    { label: "Partes agregadas", value: String(selection.parts) },
    {
      label: "Imagen de fachada",
      value: facadeImageUrl ? "Ver imagen en el Catastro" : "No disponible",
      ...(facadeImageUrl ? { href: facadeImageUrl } : {}),
    },
  ];
}

export function createLod1SelectionPanel(
  root: HTMLElement,
  options: {
    onClear: () => void;
    onThemeChange?: (mode: Lod1ColorMode) => void;
  },
): Lod1SelectionPanel {
  const panel = root.querySelector<HTMLElement>("#lod1-selection");
  const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
  const message = root.querySelector<HTMLElement>("#lod1-selection-status");
  const clearButton = root.querySelector<HTMLButtonElement>(
    '[data-lod1-action="clear"]',
  );
  const selectButton = root.querySelector<HTMLButtonElement>("#lod1-select-toggle");
  const themeButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-lod1-theme]"),
  );
  const legendContainer = root.querySelector<HTMLElement>(".lod1-legend");
  const legendTitle = root.querySelector<HTMLElement>("#lod1-legend-title");
  const legendList = root.querySelector<HTMLElement>("#lod1-legend-list");
  const catastroLink = root.querySelector<HTMLAnchorElement>("#lod1-catastro-link");

  if (!panel || !fields || !message || !clearButton) {
    throw new Error("No se encontró el panel LOD1 del visor.");
  }

  let enabled = false;

  const clear = (nextMessage: string = DEFAULT_MESSAGE): void => {
    fields.replaceChildren();
    clearButton.disabled = true;
    if (catastroLink) {
      catastroLink.hidden = true;
      catastroLink.href = cadastralParcelUrl(null);
      catastroLink.setAttribute(
        "aria-label",
        "Buscar en la Sede Electrónica del Catastro",
      );
    }
    message.textContent = nextMessage;
  };

  const setLegend = (legend: Lod1Legend): void => {
    if (legendTitle) {
      legendTitle.textContent = legend.title;
    }
    if (legendContainer) {
      legendContainer.setAttribute("aria-label", `Leyenda: ${legend.title}`);
    }
    if (!legendList) {
      return;
    }
    legendList.replaceChildren();
    for (const item of legend.items) {
      const entry = document.createElement("li");
      const swatch = document.createElement("span");
      swatch.className = "lod1-legend-swatch";
      swatch.style.background = item.color;
      entry.append(swatch, item.label);
      legendList.append(entry);
    }
  };

  const setTheme = (mode: Lod1ColorMode): void => {
    for (const button of themeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.lod1Theme === mode));
    }
  };

  for (const button of themeButtons) {
    button.addEventListener("click", () => {
      const mode = button.dataset.lod1Theme;
      if (mode !== "use" && mode !== "dwellings" && mode !== "edition") {
        return;
      }
      setTheme(mode);
      options.onThemeChange?.(mode);
    });
  }

  clearButton.addEventListener("click", () => {
    clear();
    options.onClear();
  });
  selectButton?.addEventListener("click", () => {
    clear("Selección reiniciada. Haz clic en un edificio del Distrito Noroeste.");
    options.onClear();
  });

  clear();

  return {
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      panel.hidden = !nextEnabled;
      if (!nextEnabled) {
        clear();
      }
    },
    show: (selection: Lod1Selection): void => {
      if (!enabled) {
        return;
      }
      panel.hidden = false;
      fields.replaceChildren();
      for (const { label, value, href } of formatLod1Attributes(selection)) {
        const term = document.createElement("dt");
        term.textContent = label;
        const definition = document.createElement("dd");
        if (href) {
          const anchor = document.createElement("a");
          anchor.className = "lod1-attribute-link";
          anchor.href = href;
          anchor.textContent = value;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          if (label === "Referencia catastral") {
            anchor.setAttribute(
              "aria-label",
              `Abrir la referencia catastral ${value} en la Sede Electrónica del Catastro`,
            );
          }
          definition.append(anchor);
        } else {
          definition.textContent = value;
        }
        fields.append(term, definition);
      }
      if (catastroLink) {
        catastroLink.href =
          selection.cadastreUrl ?? cadastralParcelUrl(selection.buildingId);
        catastroLink.hidden = false;
        catastroLink.setAttribute(
          "aria-label",
          `Abrir la parcela ${selection.buildingId} en la Sede Electrónica del Catastro`,
        );
      }
      clearButton.disabled = false;
      message.textContent = `Edificio ${selection.buildingId} seleccionado.`;
    },
    clear,
    setLegend,
    setTheme,
  };
}
