import { describe, expect, it, vi } from "vitest";
import { EDIFICIOS_NOROESTE } from "./apps";
import { renderViewerLayout } from "./viewer";
import {
  createLod1Layer,
  createLod1SelectionPanel,
  describeLod1Building,
  formatLod1Attributes,
  lod1FillColor,
  parseLod1Collection,
  type Lod1BuildingFeature,
  type Lod1Collection,
} from "./viewer-lod1";

function sampleFeature(
  overrides: Partial<Lod1BuildingFeature["properties"]> = {},
): Lod1BuildingFeature {
  return {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [-4.795, 37.891],
          [-4.795, 37.8912],
          [-4.7948, 37.8912],
          [-4.795, 37.891],
        ],
        [
          [-4.79495, 37.89105],
          [-4.79495, 37.8911],
          [-4.7949, 37.8911],
          [-4.79495, 37.89105],
        ],
      ],
    },
    properties: {
      gml_id: "ES.SDGC.BU.TEST",
      catastro_ref: "1234567AB1234A",
      height_m: 8,
      base_z: 100,
      top_z: 108,
      height_quality: "baja",
      floors: 2,
      area_m2: 96,
      volume_m3: 768,
      ...overrides,
    },
  };
}

function sampleCollection(feature = sampleFeature()): Lod1Collection {
  return { type: "FeatureCollection", features: [feature] };
}

describe("parseLod1Collection", () => {
  it("accepts a polygon collection and preserves inner rings", () => {
    const parsed = parseLod1Collection(sampleCollection());

    expect(parsed?.features).toHaveLength(1);
    expect(parsed?.features[0]?.geometry.coordinates).toHaveLength(2);
    expect(parsed?.features[0]?.properties.gml_id).toBe("ES.SDGC.BU.TEST");
    expect(parsed?.features[0]?.properties.floors).toBe(2);
  });

  it("rejects malformed collections and geometries", () => {
    expect(parseLod1Collection(null)).toBeNull();
    expect(parseLod1Collection({ type: "FeatureCollection", features: [] })).toEqual({
      type: "FeatureCollection",
      features: [],
    });
    expect(
      parseLod1Collection({
        type: "FeatureCollection",
        features: [{ type: "Feature", geometry: { type: "Point" }, properties: {} }],
      }),
    ).toBeNull();
    expect(
      parseLod1Collection({
        type: "FeatureCollection",
        features: [sampleFeature()],
      }),
    ).not.toBeNull();
    expect(
      parseLod1Collection({
        type: "FeatureCollection",
        features: [
          {
            ...sampleFeature(),
            properties: { ...sampleFeature().properties, height_m: "alta" },
          },
        ],
      }),
    ).toBeNull();
  });
});

describe("createLod1Layer", () => {
  it("configures extruded picking and an on-click callback", () => {
    const onSelect = vi.fn();
    const layer = createLod1Layer(sampleCollection(), null, onSelect);

    expect(layer.id).toBe("lod1-noroeste");
    expect(layer.props.extruded).toBe(true);
    expect(layer.props.pickable).toBe(true);
    expect(layer.props.updateTriggers).toEqual({ getFillColor: null });

    const getElevation = layer.props.getElevation as (
      feature: Lod1BuildingFeature,
    ) => number;
    expect(getElevation(sampleFeature())).toBe(8);

    const onClick = layer.props.onClick as unknown as (
      info: { object?: Lod1BuildingFeature },
      event: never,
    ) => boolean;
    expect(onClick({ object: sampleFeature() }, {} as never)).toBe(true);
    expect(onSelect).toHaveBeenCalledWith("ES.SDGC.BU.TEST");
  });

  it("highlights the selection and the low quality buildings", () => {
    expect(lod1FillColor(sampleFeature().properties, null)).toEqual([
      196, 146, 74, 200,
    ]);
    expect(
      lod1FillColor(sampleFeature({ height_quality: "suficiente" }).properties, null),
    ).toEqual([92, 130, 108, 190]);
    expect(
      lod1FillColor(
        sampleFeature({ gml_id: "seleccionado" }).properties,
        "seleccionado",
      ),
    ).toEqual([232, 116, 42, 235]);
  });
});

describe("selection formatting", () => {
  it("describes a building and formats its attributes in Spanish", () => {
    const selection = describeLod1Building(sampleFeature());
    const attributes = formatLod1Attributes(selection);

    expect(selection.gmlId).toBe("ES.SDGC.BU.TEST");
    expect(attributes).toContainEqual({
      label: "Altura",
      value: "8 m",
    });
    expect(attributes).toContainEqual({
      label: "Superficie de huella",
      value: "96 m²",
    });
    expect(attributes).toContainEqual({
      label: "Calidad de altura",
      value: "Baja",
    });
    expect(attributes).toContainEqual({
      label: "Referencia catastral",
      value: "1234567AB1234A",
    });
  });
});

describe("createLod1SelectionPanel", () => {
  it("shows attributes, clears the selection and resets from the toolbar", () => {
    const root = document.createElement("div");
    renderViewerLayout(root, EDIFICIOS_NOROESTE, "3d");
    const onClear = vi.fn();
    const panel = createLod1SelectionPanel(root, { onClear });
    const selection = describeLod1Building(sampleFeature());

    panel.setEnabled(true);
    panel.show(selection);

    const container = root.querySelector<HTMLElement>("#lod1-selection");
    const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
    expect(container?.hidden).toBe(false);
    expect(fields?.querySelectorAll("dt")).toHaveLength(8);
    expect(fields?.textContent).toContain("Referencia catastral");
    expect(fields?.textContent).toContain("1234567AB1234A");

    root.querySelector<HTMLButtonElement>('[data-lod1-action="clear"]')?.click();
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(fields?.querySelectorAll("dt")).toHaveLength(0);

    panel.show(selection);
    root.querySelector<HTMLButtonElement>("#lod1-select-toggle")?.click();
    expect(onClear).toHaveBeenCalledTimes(2);

    panel.setEnabled(false);
    expect(container?.hidden).toBe(true);
  });
});
