import { PolygonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";
import {
  SELECTED_FILL,
  lod1UseColor,
  lod1UseLabel,
  type RgbaColor,
} from "./viewer-lod1-legend";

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
};

export type Lod1SelectionPanel = {
  setEnabled: (enabled: boolean) => void;
  show: (selection: Lod1Selection) => void;
  clear: (message?: string) => void;
};

const DEFAULT_MESSAGE =
  "Haz clic en un edificio del Distrito Noroeste para consultar sus atributos.";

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

export function lod1FillColor(
  properties: Lod1BuildingProperties,
  selectedId: string | null,
): RgbaColor {
  if (properties.building_id === selectedId) {
    return SELECTED_FILL;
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
): PolygonLayer<Lod1PolygonFeature> {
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
    getFillColor: (feature) => lod1FillColor(feature.properties, selectedId),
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
    updateTriggers: { getFillColor: selectedId },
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

function conditionLabel(value: string): string {
  switch (value) {
    case "functional":
      return "Funcional";
    case "declined":
      return "En declive";
    case "ruin":
      return "Ruinoso";
    default:
      return "No disponible";
  }
}

function countLabel(value: number | null): string {
  return value === null ? "No disponible" : String(value);
}

export function formatLod1Attributes(
  selection: Lod1Selection,
): Array<{ label: string; value: string }> {
  return [
    { label: "Referencia catastral", value: selection.buildingId },
    { label: "Identificador INSPIRE", value: selection.gmlId },
    { label: "Uso", value: selection.useLabel },
    { label: "Estado de conservación", value: conditionLabel(selection.condition) },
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
  ];
}

export function createLod1SelectionPanel(
  root: HTMLElement,
  options: { onClear: () => void },
): Lod1SelectionPanel {
  const panel = root.querySelector<HTMLElement>("#lod1-selection");
  const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
  const message = root.querySelector<HTMLElement>("#lod1-selection-status");
  const clearButton = root.querySelector<HTMLButtonElement>(
    '[data-lod1-action="clear"]',
  );
  const selectButton = root.querySelector<HTMLButtonElement>("#lod1-select-toggle");

  if (!panel || !fields || !message || !clearButton) {
    throw new Error("No se encontró el panel LOD1 del visor.");
  }

  let enabled = false;

  const clear = (nextMessage: string = DEFAULT_MESSAGE): void => {
    fields.replaceChildren();
    clearButton.disabled = true;
    message.textContent = nextMessage;
  };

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
      for (const { label, value } of formatLod1Attributes(selection)) {
        const term = document.createElement("dt");
        term.textContent = label;
        const definition = document.createElement("dd");
        definition.textContent = value;
        fields.append(term, definition);
      }
      clearButton.disabled = false;
      message.textContent = `Edificio ${selection.buildingId} seleccionado.`;
    },
    clear,
  };
}
