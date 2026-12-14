import { PolygonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer, PickingInfo } from "@deck.gl/core";

export type Lod1BuildingProperties = {
  gml_id: string;
  catastro_ref: string | null;
  height_m: number;
  base_z: number;
  top_z: number;
  height_quality: string | null;
  floors: number | null;
  area_m2: number;
  volume_m3: number;
};

export type Lod1BuildingFeature = {
  type: "Feature";
  geometry: {
    type: "Polygon";
    coordinates: [number, number][][];
  };
  properties: Lod1BuildingProperties;
};

export type Lod1Collection = {
  type: "FeatureCollection";
  features: Lod1BuildingFeature[];
};

export type Lod1Selection = {
  gmlId: string;
  catastroRef: string | null;
  floors: number | null;
  height: number;
  baseZ: number;
  topZ: number;
  quality: string | null;
  area: number;
  volume: number;
};

export type Lod1SelectionPanel = {
  setEnabled: (enabled: boolean) => void;
  show: (selection: Lod1Selection) => void;
  clear: (message?: string) => void;
};

const BASE_FILL: [number, number, number, number] = [92, 130, 108, 190];
const LOW_QUALITY_FILL: [number, number, number, number] = [196, 146, 74, 200];
const SELECTED_FILL: [number, number, number, number] = [232, 116, 42, 235];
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

function parseProperties(value: unknown): Lod1BuildingProperties | null {
  if (!isRecord(value)) {
    return null;
  }
  const gmlId = value.gml_id;
  const height = finiteNumber(value.height_m);
  const baseZ = finiteNumber(value.base_z);
  const topZ = finiteNumber(value.top_z);
  const area = finiteNumber(value.area_m2);
  const volume = finiteNumber(value.volume_m3);
  if (
    typeof gmlId !== "string" ||
    height === null ||
    baseZ === null ||
    topZ === null ||
    area === null ||
    volume === null
  ) {
    return null;
  }
  const floors = finiteNumber(value.floors);
  return {
    gml_id: gmlId,
    catastro_ref: typeof value.catastro_ref === "string" ? value.catastro_ref : null,
    height_m: height,
    base_z: baseZ,
    top_z: topZ,
    height_quality:
      typeof value.height_quality === "string" ? value.height_quality : null,
    floors: floors === null ? null : Math.trunc(floors),
    area_m2: area,
    volume_m3: volume,
  };
}

function parsePolygonCoordinates(value: unknown): [number, number][][] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }
  const rings: [number, number][][] = [];
  for (const ring of value) {
    if (!Array.isArray(ring) || ring.length < 3) {
      return null;
    }
    const positions: [number, number][] = [];
    for (const position of ring) {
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
    rings.push(positions);
  }
  return rings;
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
    if (!isRecord(item) || item.type !== "Feature" || !isRecord(item.geometry)) {
      return null;
    }
    if (item.geometry.type !== "Polygon") {
      return null;
    }
    const coordinates = parsePolygonCoordinates(item.geometry.coordinates);
    const properties = parseProperties(item.properties);
    if (!coordinates || !properties) {
      return null;
    }
    features.push({
      type: "Feature",
      geometry: { type: "Polygon", coordinates },
      properties,
    });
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
): [number, number, number, number] {
  if (properties.gml_id === selectedId) {
    return SELECTED_FILL;
  }
  return properties.height_quality === "baja" ? LOW_QUALITY_FILL : BASE_FILL;
}

export function createLod1Layer(
  collection: Lod1Collection,
  selectedId: string | null,
  onSelect: (gmlId: string | null) => void,
): PolygonLayer<Lod1BuildingFeature> {
  return new PolygonLayer<Lod1BuildingFeature>({
    id: "lod1-noroeste",
    data: collection.features,
    pickable: true,
    extruded: true,
    filled: true,
    stroked: true,
    wireframe: true,
    getPolygon: (feature) => feature.geometry.coordinates,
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
    onClick: (info: PickingInfo<Lod1BuildingFeature>) => {
      onSelect(info.object?.properties.gml_id ?? null);
      return true;
    },
    updateTriggers: { getFillColor: selectedId },
  });
}

export function createLod1Overlay(): MapboxOverlay {
  return new MapboxOverlay({ interleaved: true, layers: [] as Layer[] });
}

export function describeLod1Building(feature: Lod1BuildingFeature): Lod1Selection {
  return {
    gmlId: feature.properties.gml_id,
    catastroRef: feature.properties.catastro_ref,
    floors: feature.properties.floors,
    height: feature.properties.height_m,
    baseZ: feature.properties.base_z,
    topZ: feature.properties.top_z,
    quality: feature.properties.height_quality,
    area: feature.properties.area_m2,
    volume: feature.properties.volume_m3,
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

export function formatLod1Attributes(
  selection: Lod1Selection,
): Array<{ label: string; value: string }> {
  return [
    { label: "Identificador", value: selection.gmlId },
    {
      label: "Referencia catastral",
      value: selection.catastroRef ?? "No disponible",
    },
    {
      label: "Plantas sobre rasante",
      value: selection.floors === null ? "No disponible" : String(selection.floors),
    },
    { label: "Altura", value: `${numberFormat.format(selection.height)} m` },
    { label: "Cota base", value: `${numberFormat.format(selection.baseZ)} m` },
    { label: "Cota superior", value: `${numberFormat.format(selection.topZ)} m` },
    { label: "Calidad de altura", value: qualityLabel(selection.quality) },
    { label: "Superficie de huella", value: `${areaFormat.format(selection.area)} m²` },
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
      message.textContent = `Edificio ${selection.gmlId} seleccionado.`;
    },
    clear,
  };
}
