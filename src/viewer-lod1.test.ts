import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  LOD1_DATUM_NOTE,
  LOD1_HEIGHT_HELP,
  LOD1_USE_HELP,
  crearEstadoVisor,
} from "./viewer-capabilities";
import { renderViewerLayout } from "./viewer";
import {
  createLod1Layer,
  createLod1SelectionPanel,
  LOD1_ALFA_OTRO_AMBITO,
  describeLod1Building,
  formatLod1Attributes,
  lod1ConstructionColor,
  lod1ConstructionLegendItems,
  lod1ConstructionScale,
  lod1DwellingColor,
  lod1DwellingLegendItems,
  lod1DwellingScale,
  lod1FillColor,
  lod1Legend,
  parseLod1Collection,
  type Lod1BuildingFeature,
  type Lod1Collection,
} from "./viewer-lod1";
import {
  CONSTRUCTION_COLORS,
  CONSTRUCTION_NO_DATA_COLOR,
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
  LOD1_USE_COLORS,
  SELECTED_FILL,
} from "./viewer-lod1-legend";
import { cadastralParcelUrl } from "./catastro";
import { LOD1_AMBITO_NOROESTE, toAmbitoRef, type Lod1Ambito } from "./lod1-ambitos";
import { GEMELO } from "./viewer-test-support";

const NOROESTE_TEST: Lod1Ambito = LOD1_AMBITO_NOROESTE;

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
      building_id: "1234567AB1234A",
      gml_id: "ES.SDGC.BU.1234567AB1234A",
      use: "residential",
      use_label: "Residencial",
      condition: "functional",
      height_m: 8,
      base_z: 100,
      top_z: 108,
      height_quality: "baja",
      floors: 2,
      footprint_m2: 96,
      gross_area_m2: 300,
      dwellings: 4,
      units: 5,
      parts: 2,
      volume_m3: 768,
      construction_year: 1969,
      cadastre_url:
        "https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCListaBienes.aspx?rc1=1234567&rc2=AB1234A",
      facade_image_url:
        "https://ovc.catastro.meh.es/OVCServWeb/OVCWcfLibres/OVCFotoFachada.svc/RecuperarFotoFachadaGet?ReferenciaCatastral=1234567AB1234A",
      ...overrides,
    },
  };
}

function sampleCollection(feature = sampleFeature()): Lod1Collection {
  return { type: "FeatureCollection", features: [feature] };
}

function multiPolygonFeature(): Lod1BuildingFeature {
  return {
    ...sampleFeature(),
    geometry: {
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [-4.795, 37.891],
            [-4.795, 37.8912],
            [-4.7948, 37.8912],
            [-4.795, 37.891],
          ],
        ],
        [
          [
            [-4.79, 37.891],
            [-4.79, 37.8912],
            [-4.7898, 37.8912],
            [-4.79, 37.891],
          ],
        ],
      ],
    },
  };
}

describe("parseLod1Collection", () => {
  it("accepts a polygon collection and preserves inner rings", () => {
    const parsed = parseLod1Collection(sampleCollection());

    expect(parsed?.features).toHaveLength(1);
    expect(parsed?.features[0]?.properties.building_id).toBe("1234567AB1234A");
    expect(parsed?.features[0]?.properties.use).toBe("residential");
    expect(parsed?.features[0]?.properties.parts).toBe(2);
    expect(parsed?.features[0]?.properties.construction_year).toBe(1969);
    expect(parsed?.features[0]?.properties).not.toHaveProperty("edit_date");
    expect(parsed?.features[0]?.properties.cadastre_url).toContain(
      "OVCListaBienes.aspx",
    );
    expect(parsed?.features[0]?.properties.facade_image_url).toContain(
      "RecuperarFotoFachadaGet",
    );
    const geometry = parsed?.features[0]?.geometry;
    expect(geometry?.type).toBe("Polygon");
    expect(geometry?.coordinates).toHaveLength(2);
  });

  it("accepts multi-polygon buildings and keeps every part", () => {
    const parsed = parseLod1Collection(sampleCollection(multiPolygonFeature()));

    expect(parsed?.features[0]?.geometry.type).toBe("MultiPolygon");
    expect(parsed?.features[0]?.geometry.coordinates).toHaveLength(2);
    expect(parsed?.features[0]?.properties.building_id).toBe("1234567AB1234A");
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
        features: [
          {
            ...sampleFeature(),
            properties: { ...sampleFeature().properties, height_m: "alta" },
          },
        ],
      }),
    ).toBeNull();
    expect(
      parseLod1Collection({
        type: "FeatureCollection",
        features: [
          {
            ...sampleFeature(),
            properties: { ...sampleFeature().properties, building_id: null },
          },
        ],
      }),
    ).toBeNull();
  });

  it("accepts only integer construction years of four digits up to the current year", () => {
    const yearOf = (value: unknown): number | null =>
      parseLod1Collection({
        type: "FeatureCollection",
        features: [sampleFeature({ construction_year: value as number | null })],
      })?.features[0]?.properties.construction_year ?? null;
    const currentYear = new Date().getFullYear();

    expect(yearOf(1000)).toBe(1000);
    expect(yearOf(1969)).toBe(1969);
    expect(yearOf(currentYear)).toBe(currentYear);
    expect(yearOf(null)).toBeNull();
    expect(yearOf(undefined)).toBeNull();
    expect(yearOf("1969")).toBeNull();
    expect(yearOf("2012-08-16")).toBeNull();
    expect(yearOf(1969.5)).toBeNull();
    expect(yearOf(999)).toBeNull();
    expect(yearOf(200)).toBeNull();
    expect(yearOf(currentYear + 1)).toBeNull();
    expect(yearOf(Number.NaN)).toBeNull();
  });

  it("drops non-http links while keeping missing data", () => {
    const parsed = parseLod1Collection({
      type: "FeatureCollection",
      features: [
        sampleFeature({
          cadastre_url: "javascript:alert(1)",
          facade_image_url: "data:image/jpeg;base64,AAAA",
        }),
      ],
    });
    expect(parsed?.features[0]?.properties.cadastre_url).toBeNull();
    expect(parsed?.features[0]?.properties.facade_image_url).toBeNull();
  });
});

describe("createLod1Layer", () => {
  it("configures extruded picking and selects by building id", () => {
    const onSelect = vi.fn();
    const layer = createLod1Layer(sampleCollection(), null, onSelect);

    expect(layer.id).toBe("lod1-noroeste");
    expect(layer.props.extruded).toBe(true);
    expect(layer.props.pickable).toBe(true);
    expect(layer.props.updateTriggers).toEqual({
      getFillColor: "use||||",
      getLineColor: "|",
    });

    const getElevation = layer.props.getElevation as (
      feature: Lod1BuildingFeature,
    ) => number;
    expect(getElevation(sampleFeature())).toBe(8);

    const onClick = layer.props.onClick as unknown as (
      info: { object?: Lod1BuildingFeature },
      event: never,
    ) => boolean;
    expect(onClick({ object: sampleFeature() }, {} as never)).toBe(true);
    expect(onSelect).toHaveBeenCalledWith("1234567AB1234A");
  });

  it("renders the buildings flat for the 2D cenital view", () => {
    const layer = createLod1Layer(sampleCollection(), null, vi.fn(), {
      extruded: false,
    });

    expect(layer.id).toBe("lod1-noroeste");
    expect(layer.props.extruded).toBe(false);
    expect(layer.props.filled).toBe(true);
    expect(layer.props.stroked).toBe(true);
    expect(layer.props.pickable).toBe(true);
    expect(layer.props.updateTriggers).toEqual({
      getFillColor: "use||||",
      getLineColor: "|",
    });
  });

  it("flattens multi-polygon buildings into render polygons per building", () => {
    const collection = sampleCollection(multiPolygonFeature());
    const layer = createLod1Layer(collection, null, vi.fn());
    const data = layer.props.data as Lod1BuildingFeature[];

    expect(data).toHaveLength(2);
    expect(data[0]?.geometry.type).toBe("Polygon");
    expect(data[1]?.geometry.type).toBe("Polygon");
    expect(data[0]?.properties.building_id).toBe("1234567AB1234A");
    expect(data[1]?.properties.building_id).toBe("1234567AB1234A");
    expect(data[0]?.geometry.coordinates).toHaveLength(1);

    const getPolygon = layer.props.getPolygon as (
      feature: Lod1BuildingFeature,
    ) => number[][][];
    const rings = getPolygon(data[1] as Lod1BuildingFeature);
    expect(rings).toHaveLength(1);
    expect(rings[0]?.[0]).toEqual([-4.79, 37.891]);
  });

  it("colours by building use and highlights the selection", () => {
    expect(lod1FillColor(sampleFeature().properties, null)).toEqual(
      LOD1_USE_COLORS.residential,
    );
    expect(lod1FillColor(sampleFeature({ use: "retail" }).properties, null)).toEqual(
      LOD1_USE_COLORS.retail,
    );
    expect(
      lod1FillColor(sampleFeature({ use: "desconocido" }).properties, null),
    ).toEqual(LOD1_USE_COLORS.unknown);
    expect(
      lod1FillColor(
        sampleFeature({ building_id: "seleccionado" }).properties,
        "seleccionado",
      ),
    ).toEqual(SELECTED_FILL);
    expect(SELECTED_FILL).not.toEqual(LOD1_USE_COLORS.retail);
  });

  it("colours by dwelling quantile classes and supports switching theme", () => {
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [0, 1, 1, 3, 12, 20, 319].map((dwellings, index) =>
        sampleFeature({
          building_id: `B${index}`,
          dwellings,
        }),
      ),
    };
    const scale = lod1DwellingScale(collection);
    expect(scale).not.toBeNull();
    expect(scale?.breaks).toHaveLength(6);
    expect(scale?.breaks).toEqual([1, 2, 3, 4, 12, 20]);
    expect(scale?.min).toBe(1);
    expect(scale?.max).toBe(319);
    expect(scale?.hasZero).toBe(true);

    const zero = sampleFeature({ dwellings: 0 }).properties;
    const one = sampleFeature({ dwellings: 1 }).properties;
    const mid = sampleFeature({ dwellings: 12 }).properties;
    const high = sampleFeature({ dwellings: 319 }).properties;
    const missing = sampleFeature({ dwellings: null }).properties;
    expect(lod1FillColor(zero, null, "dwellings", scale)).toEqual(DWELLING_ZERO_COLOR);
    expect(lod1FillColor(one, null, "dwellings", scale)).toEqual(DWELLING_COLORS[0]);
    expect(lod1FillColor(mid, null, "dwellings", scale)).toEqual(DWELLING_COLORS[4]);
    expect(lod1FillColor(high, null, "dwellings", scale)).toEqual(DWELLING_COLORS[6]);
    expect(lod1FillColor(missing, null, "dwellings", scale)).toEqual(
      DWELLING_NO_DATA_COLOR,
    );
    expect(lod1FillColor(high, "1234567AB1234A", "dwellings", scale)).toEqual(
      SELECTED_FILL,
    );
    expect(lod1DwellingColor(null, scale)).toEqual(DWELLING_NO_DATA_COLOR);
    expect(DWELLING_ZERO_COLOR).not.toEqual(DWELLING_COLORS[0]);
    expect(DWELLING_ZERO_COLOR).not.toEqual(DWELLING_NO_DATA_COLOR);

    const legend = lod1Legend("dwellings", scale);
    expect(legend.title).toBe("Nº de inmuebles residenciales");
    expect(legend.items).toHaveLength(8);
    expect(legend.items.map((item) => item.label)).toEqual([
      "0 inmuebles residenciales",
      "1",
      "2",
      "3",
      "4",
      "5–12",
      "13–20",
      "21–319",
    ]);
    expect(legend.items[0]?.color).toBe(
      `rgba(${DWELLING_ZERO_COLOR[0]}, ${DWELLING_ZERO_COLOR[1]}, ${DWELLING_ZERO_COLOR[2]}, ${DWELLING_ZERO_COLOR[3] / 255})`,
    );
    expect(lod1DwellingLegendItems(scale)).toHaveLength(8);
    if (!scale) {
      throw new Error("La escala de viviendas debería existir.");
    }
    expect(lod1Legend("dwellings", { ...scale, hasMissing: true }).items).toHaveLength(
      9,
    );

    const layer = createLod1Layer(collection, null, vi.fn(), {
      colorMode: "dwellings",
      dwellingScale: scale,
    });
    const getFillColor = layer.props.getFillColor as unknown as (
      feature: Lod1BuildingFeature,
    ) => number[];
    const firstFeature = collection.features[0];
    expect(firstFeature).toBeDefined();
    if (firstFeature) {
      expect(getFillColor(firstFeature)).toEqual(DWELLING_ZERO_COLOR);
    }
    expect(layer.props.updateTriggers).toEqual({
      getFillColor: "dwellings||1,2,3,4,12,20||",
      getLineColor: "|",
    });
  });

  it("colours by construction-year quantile classes with a separate cool ramp", () => {
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [2001, 2001, 2001, 2003, 2007, 2012, 2015, 2026].map(
        (construction_year, index) =>
          sampleFeature({ building_id: `E${index}`, construction_year }),
      ),
    };
    const scale = lod1ConstructionScale(collection);
    expect(scale).not.toBeNull();
    expect(scale?.breaks).toEqual([2001, 2002, 2003, 2007, 2012, 2015]);
    expect(scale?.min).toBe(2001);
    expect(scale?.max).toBe(2026);
    expect(scale?.hasMissing).toBe(false);

    expect(lod1ConstructionColor(2001, scale)).toEqual(CONSTRUCTION_COLORS[0]);
    expect(lod1ConstructionColor(2002, scale)).toEqual(CONSTRUCTION_COLORS[1]);
    expect(lod1ConstructionColor(2003, scale)).toEqual(CONSTRUCTION_COLORS[2]);
    expect(lod1ConstructionColor(2004, scale)).toEqual(CONSTRUCTION_COLORS[3]);
    expect(lod1ConstructionColor(2012, scale)).toEqual(CONSTRUCTION_COLORS[4]);
    expect(lod1ConstructionColor(2015, scale)).toEqual(CONSTRUCTION_COLORS[5]);
    expect(lod1ConstructionColor(2016, scale)).toEqual(CONSTRUCTION_COLORS[6]);
    expect(lod1ConstructionColor(null, scale)).toEqual(CONSTRUCTION_NO_DATA_COLOR);
    expect(CONSTRUCTION_COLORS[0]).not.toEqual(DWELLING_COLORS[0]);
    expect(
      lod1FillColor(
        sampleFeature({ construction_year: 2001 }).properties,
        "1234567AB1234A",
        "construction",
        null,
        scale,
      ),
    ).toEqual(SELECTED_FILL);
    expect(
      lod1FillColor(
        sampleFeature({ building_id: "X", construction_year: null }).properties,
        null,
        "construction",
        null,
        scale,
      ),
    ).toEqual(CONSTRUCTION_NO_DATA_COLOR);

    const layer = createLod1Layer(collection, null, vi.fn(), {
      colorMode: "construction",
      constructionScale: scale,
    });
    const getFillColor = layer.props.getFillColor as unknown as (
      feature: Lod1BuildingFeature,
    ) => number[];
    expect(getFillColor(collection.features[0] as Lod1BuildingFeature)).toEqual(
      CONSTRUCTION_COLORS[0],
    );
    expect(layer.props.updateTriggers).toEqual({
      getFillColor: "construction|||2001,2002,2003,2007,2012,2015|",
      getLineColor: "|",
    });

    const legend = lod1Legend("construction", null, scale);
    expect(legend.title).toBe("Fecha de construcción");
    expect(legend.items.map((item) => item.label)).toEqual([
      "2001",
      "2002",
      "2003",
      "2004–2007",
      "2008–2012",
      "2013–2015",
      "2016–2026",
    ]);
    expect(lod1ConstructionLegendItems(scale)).toHaveLength(7);
    if (!scale) {
      throw new Error("La escala de construcción debería existir.");
    }
    const withMissing = lod1Legend("construction", null, {
      ...scale,
      hasMissing: true,
    });
    expect(withMissing.items).toHaveLength(8);
    expect(withMissing.items[7]?.label).toBe("Sin dato");
    expect(withMissing.items[7]?.color).not.toBe(withMissing.items[0]?.color);
  });

  it("derives the construction cut points from the data and ignores missing years", () => {
    const years = [
      1900, 1925, 1950, 1957, 1960, 1965, 1969, 1970, 1973, 1980, 1994, 2001, 2005,
      2026,
    ];
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [...years, null, null].map((construction_year, index) =>
        sampleFeature({ building_id: `Y${index}`, construction_year }),
      ),
    };
    const scale = lod1ConstructionScale(collection);

    expect(scale?.hasMissing).toBe(true);
    expect(scale?.min).toBe(1900);
    expect(scale?.max).toBe(2026);
    expect(scale?.breaks).toHaveLength(6);
    for (let index = 1; index < (scale?.breaks.length ?? 0); index += 1) {
      expect(scale?.breaks[index]).toBeGreaterThan(scale?.breaks[index - 1] ?? 0);
    }
    expect(lod1ConstructionScale({ features: [] })).toBeNull();
    expect(
      lod1ConstructionScale({ features: [sampleFeature({ construction_year: null })] }),
    ).toBeNull();
  });
});

describe("selection formatting", () => {
  it("describes a building and formats its full attributes in Spanish", () => {
    const selection = describeLod1Building(sampleFeature());
    const attributes = formatLod1Attributes(selection);

    expect(selection.buildingId).toBe("1234567AB1234A");
    expect(selection.useLabel).toBe("Residencial");
    expect(selection.constructionYear).toBe(1969);
    expect(selection.cadastreUrl).toContain("OVCListaBienes.aspx");
    expect(selection.facadeImageUrl).toContain("RecuperarFotoFachadaGet");
    expect(attributes).toHaveLength(12);
    expect(attributes).toContainEqual({
      label: "Referencia catastral",
      value: "1234567AB1234A",
      href: selection.cadastreUrl,
    });
    expect(attributes).toContainEqual({
      label: "Fecha de construcción",
      value: "1969",
    });
    expect(attributes).toContainEqual({
      label: "Imagen de fachada",
      value: "Ver imagen en el Catastro",
      href: selection.facadeImageUrl,
    });
    expect(attributes).toContainEqual({
      label: "Uso prioritario",
      value: "Residencial",
      help: LOD1_USE_HELP,
    });
    const labels = attributes.map((attribute) => attribute.label);
    expect(labels).toEqual([
      "Referencia catastral",
      "Ámbito",
      "Uso prioritario",
      "Fecha de construcción",
      "Inmuebles",
      "Inmuebles residenciales",
      "Plantas sobre rasante",
      "Altura",
      "Superficie de huella",
      "Superficie construida",
      "Imagen de fachada",
      "Partes agregadas",
    ]);
    for (const old of [
      "Fecha de edición",
      "Uso",
      "Viviendas",
      "Unidades del edificio",
      "Calidad de altura",
    ]) {
      expect(labels).not.toContain(old);
    }
    expect(selection.quality).toBe("baja");
    expect(labels).not.toContain("Identificador INSPIRE");
    expect(labels).not.toContain("Estado de conservación");
    expect(attributes).toContainEqual({
      label: "Altura",
      value: "8 m",
      help: LOD1_HEIGHT_HELP,
    });
    expect(attributes).toContainEqual({
      label: "Superficie de huella",
      value: "96 m²",
    });
    expect(attributes).toContainEqual({
      label: "Superficie construida",
      value: "300 m²",
    });
    expect(attributes).toContainEqual({
      label: "Partes agregadas",
      value: "2",
    });
  });

  it("reports missing optional values as not available", () => {
    const selection = describeLod1Building(
      sampleFeature({
        condition: "-",
        floors: null,
        gross_area_m2: null,
        dwellings: null,
        units: null,
        height_quality: null,
        construction_year: null,
        cadastre_url: null,
        facade_image_url: null,
      }),
    );
    const attributes = formatLod1Attributes(selection);

    expect(attributes).toContainEqual({
      label: "Inmuebles residenciales",
      value: "No disponible",
    });
    expect(attributes).toContainEqual({
      label: "Fecha de construcción",
      value: "Sin dato",
    });
    expect(attributes).toContainEqual({
      label: "Imagen de fachada",
      value: "No disponible",
    });
    expect(attributes).toContainEqual({
      label: "Referencia catastral",
      value: "1234567AB1234A",
      href: cadastralParcelUrl("1234567AB1234A"),
    });
    expect(attributes).toContainEqual({
      label: "Superficie construida",
      value: "No disponible",
    });
    expect(attributes.map((attribute) => attribute.label)).not.toContain(
      "Calidad de altura",
    );
    expect(selection.quality).toBeNull();
  });
});

describe("renderViewerLayout del piloto LOD1 en 2D", () => {
  it("muestra Edificios y Resumen sin el desplegable de selección", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "2d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );

    expect(root.querySelector("#menu-edificios")).toBeNull();
    expect(root.querySelector("#lod1-select-toggle")).toBeNull();
    const group = root.querySelector<HTMLElement>('.tool-group[data-menu="edificios"]');
    expect(group?.hidden).toBe(false);
    const toggle = root.querySelector<HTMLButtonElement>("#lod1-panel-toggle");
    expect(toggle?.getAttribute("aria-controls")).toBe("lod1-selection");
    expect(
      root
        .querySelector<HTMLButtonElement>("#lod1-stats-toggle")
        ?.getAttribute("aria-controls"),
    ).toBe("lod1-stats-panel");
    const stack = root.querySelector(".viewer-tool-stack");
    expect(stack?.querySelector("#viewer-search-panel")).not.toBeNull();
    expect(stack?.querySelector("#basemap-panel")).not.toBeNull();
    expect(
      root.querySelector("#basemap-toggle")?.closest(".viewer-toolbar"),
    ).not.toBeNull();
    expect(stack?.querySelector("#lod1-selection")).not.toBeNull();
    expect(root.querySelector("#lod1-stats-panel")).not.toBeNull();
    expect(
      root
        .querySelector<HTMLButtonElement>('.view-button[data-view="2d"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
  });
});

describe("createLod1Layer opciones de convivencia con PNOA 3D", () => {
  const collection: Lod1Collection = {
    type: "FeatureCollection",
    features: [sampleFeature()],
  };

  it("dibuja LOD1 sobre las teselas sin alterar su elevación", () => {
    const layer = createLod1Layer(collection, null, vi.fn());

    expect(layer.props.pickable).toBe(true);
    expect(layer.props.parameters).toEqual({
      depthCompare: "always",
      depthWriteEnabled: false,
    });
    const getElevation = layer.props.getElevation as unknown as (
      feature: Lod1BuildingFeature,
    ) => number;
    expect(getElevation(collection.features[0] as Lod1BuildingFeature)).toBe(
      sampleFeature().properties.height_m,
    );
  });

  it("permite desactivar picking y parámetros de profundidad", () => {
    const layer = createLod1Layer(collection, null, vi.fn(), {
      extruded: false,
      pickable: false,
      overTiles: false,
    });

    expect(layer.props.pickable).toBe(false);
    expect(layer.props.extruded).toBe(false);
    expect(layer.props.parameters).not.toHaveProperty("depthCompare");
  });
});

describe("createLod1SelectionPanel", () => {
  it("ofrece una acción accesible para centrar en un ámbito", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const onCenter = vi.fn();
    const panel = createLod1SelectionPanel(root, { onClear: vi.fn(), onCenter });
    panel.setEnabled(true);
    const centerButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-action="center"]',
    );
    const warning = root.querySelector<HTMLElement>("#lod1-frame-warning");

    expect(centerButton?.getAttribute("aria-label")).toBe("Centrar en el ámbito");
    expect(centerButton?.textContent?.trim()).toBe("");
    expect(
      centerButton?.closest(".lod1-ambito-controls")?.querySelector("select"),
    ).not.toBeNull();
    expect(root.querySelector("label[for=lod1-ambito-select]")?.textContent).toBe(
      "Ámbito",
    );
    expect(warning?.textContent).toContain("queda fuera de la vista");
    expect(warning?.hidden).toBe(true);

    panel.setAmbitos(
      [
        { ...NOROESTE_TEST, id: "noroeste" },
        {
          ...NOROESTE_TEST,
          id: "santa-cruz",
          nombre: "Santa Cruz",
          tipo: "nucleo-secundario",
        },
      ],
      [
        {
          ...NOROESTE_TEST,
          id: "las-quemadas",
          nombre: "Pol. Ind. Las Quemadas",
          tipo: "poligono-industrial",
        },
      ],
    );
    const select = root.querySelector<HTMLSelectElement>("#lod1-ambito-select");
    expect(
      Array.from(select?.options ?? []).map((option) => option.textContent),
    ).toEqual([
      "Noroeste (zona piloto) · distrito de la cabecera",
      "Santa Cruz · núcleo secundario",
    ]);
    const notice = root.querySelector<HTMLElement>("#lod1-ambitos-notice");
    expect(notice?.hidden).toBe(false);
    expect(notice?.textContent).toBe("Ámbitos no disponibles: Pol. Ind. Las Quemadas.");

    panel.setAmbito("santa-cruz");
    expect(select?.value).toBe("santa-cruz");
    centerButton?.click();
    expect(onCenter).toHaveBeenCalledTimes(1);
    expect(root.querySelector(".lod1-note")).toBeNull();
  });

  it("shows attributes, clears the selection and collapses from the toolbar", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const onClear = vi.fn();
    const panel = createLod1SelectionPanel(root, { onClear });
    const selection = describeLod1Building(sampleFeature());

    expect(root.querySelector("#menu-edificios")).toBeNull();
    expect(root.querySelector("#lod1-select-toggle")).toBeNull();
    const toggle = root.querySelector<HTMLButtonElement>("#lod1-panel-toggle");
    expect(toggle?.getAttribute("aria-controls")).toBe("lod1-selection");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    panel.setEnabled(true);
    panel.show(selection);

    const container = root.querySelector<HTMLElement>("#lod1-selection");
    const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
    expect(root.querySelector('[data-lod1-action="clear"]')).toBeNull();
    expect(container?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(panel.isOpen()).toBe(true);
    expect(fields?.querySelectorAll("dt")).toHaveLength(13);
    expect(fields?.textContent).toContain("Referencia catastral");
    expect(fields?.textContent).toContain("1234567AB1234A");
    expect(fields?.textContent).toContain("1969");
    expect(fields?.textContent).toContain("Residencial");
    const referenceLink =
      fields?.querySelector<HTMLAnchorElement>(".lod1-attribute-link");
    expect(referenceLink?.textContent).toBe("1234567AB1234A");
    expect(referenceLink?.href).toBe(selection.cadastreUrl);
    expect(referenceLink?.getAttribute("target")).toBe("_blank");
    expect(referenceLink?.getAttribute("rel")).toBe("noopener noreferrer");
    const links = Array.from(
      fields?.querySelectorAll<HTMLAnchorElement>(".lod1-attribute-link") ?? [],
    );
    const facadeLink = links.find(
      (link) => link.textContent === "Ver imagen en el Catastro",
    );
    expect(facadeLink?.href).toBe(selection.facadeImageUrl);
    expect(facadeLink?.getAttribute("target")).toBe("_blank");
    expect(facadeLink?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(root.querySelector("#lod1-catastro-link")).toBeNull();

    // Escape deselecciona (y avisa una sola vez); sin selección no hace nada.
    container?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(fields?.querySelectorAll("dt")).toHaveLength(0);
    expect(fields?.querySelectorAll("a")).toHaveLength(0);
    container?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(onClear).toHaveBeenCalledTimes(1);

    // El botón «Cerrar» del panel pliega todo el panel y deselecciona.
    const closeButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-action="close"]',
    );
    expect(closeButton?.getAttribute("aria-label")).toBe(
      "Cerrar el panel de edificios",
    );
    panel.show(selection);
    closeButton?.click();
    expect(container?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel.isOpen()).toBe(false);
    expect(onClear).toHaveBeenCalledTimes(2);
    expect(document.activeElement === toggle || !toggle?.isConnected).toBe(true);
    panel.setOpen(true);

    // Cerrar el panel con su botón también deselecciona.
    panel.show(selection);
    toggle?.click();
    expect(container?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel.isOpen()).toBe(false);
    expect(onClear).toHaveBeenCalledTimes(3);
    expect(fields?.querySelectorAll("dt")).toHaveLength(0);

    panel.show(selection);
    expect(container?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(panel.isOpen()).toBe(true);

    toggle?.click();
    expect(container?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel.isOpen()).toBe(false);

    toggle?.click();
    expect(container?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(panel.isOpen()).toBe(true);

    panel.setOpen(false);
    expect(container?.hidden).toBe(true);
    panel.setOpen(true);
    expect(container?.hidden).toBe(false);

    panel.setEnabled(false);
    expect(container?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel.isOpen()).toBe(false);
  });

  it("oculta las cotas pero conserva base_z y top_z en los datos", () => {
    const feature = sampleFeature();
    const selection = describeLod1Building(feature);
    const labels = formatLod1Attributes(selection).map((attribute) => attribute.label);
    expect(labels).not.toContain("Cota base");
    expect(labels).not.toContain("Cota superior");
    expect(feature.properties.base_z).toBeDefined();
    expect(feature.properties.top_z).toBeDefined();
    expect(selection.baseZ).toBe(feature.properties.base_z);
    expect(selection.topZ).toBe(feature.properties.top_z);
  });

  it("anuncia la selección en una región oculta y devuelve la orientación al limpiar", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1SelectionPanel(root, { onClear: vi.fn() });
    panel.setEnabled(true);
    const orientation = root.querySelector<HTMLElement>("#lod1-selection-status");
    const announcement = root.querySelector<HTMLElement>(
      "#lod1-selection-announcement",
    );
    expect(orientation?.hidden).toBe(false);
    expect(orientation?.textContent).toContain("Selecciona un edificio");
    expect(announcement?.getAttribute("role")).toBe("status");
    expect(announcement?.getAttribute("aria-live")).toBe("polite");
    expect(announcement?.classList.contains("visually-hidden")).toBe(true);

    panel.show(describeLod1Building(sampleFeature()));
    expect(announcement?.textContent).toBe("Edificio 1234567AB1234A seleccionado.");
    expect(orientation?.hidden).toBe(true);
    expect(root.textContent).not.toContain("seleccionado.Haz");
    expect(orientation?.textContent).not.toContain("seleccionado");

    panel.clear();
    expect(announcement?.textContent).toBe("");
    expect(orientation?.hidden).toBe(false);
  });

  it("ofrece la ayuda de «Altura» como tooltip del propio rótulo con texto literal", () => {
    expect(LOD1_HEIGHT_HELP).toBe(
      "Un volumen por edificio: huella del Catastro y altura agregada de sus partes. Delimitación manual. Datum vertical sin verificar; la capa LOD1 no se combina con las teselas 3D PNOA: sin co-registro vertical ni mediciones combinadas.",
    );
    expect(LOD1_HEIGHT_HELP.endsWith(LOD1_DATUM_NOTE)).toBe(true);

    const root = document.createElement("div");
    document.body.append(root);
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1SelectionPanel(root, { onClear: vi.fn() });
    panel.setEnabled(true);
    panel.show(describeLod1Building(sampleFeature()));

    const trigger = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".lod1-help-trigger"),
    ).find((button) => button.textContent === "Altura");
    expect(trigger?.textContent).toBe("Altura");
    expect(trigger?.getAttribute("aria-label")).toBeNull();
    expect(trigger?.getAttribute("aria-expanded")).toBeNull();
    expect(root.querySelector(".lod1-help-button")).toBeNull();
    expect(root.querySelectorAll(".lod1-help-trigger")).toHaveLength(2);
    const tooltip = root.querySelector<HTMLElement>(
      `#${trigger?.getAttribute("aria-describedby")}`,
    );
    expect(tooltip?.getAttribute("role")).toBe("tooltip");
    expect(tooltip?.hidden).toBe(true);
    expect(tooltip?.textContent).toBe(LOD1_HEIGHT_HELP);

    // Hover
    trigger?.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tooltip?.hidden).toBe(false);
    trigger?.dispatchEvent(new MouseEvent("mouseleave"));
    expect(tooltip?.hidden).toBe(true);

    // Foco de teclado
    trigger?.focus();
    expect(tooltip?.hidden).toBe(false);
    trigger?.blur();
    expect(tooltip?.hidden).toBe(true);

    // Toque / pulsación: alterna
    trigger?.dispatchEvent(
      Object.assign(new Event("pointerenter"), { pointerType: "touch" }),
    );
    trigger?.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tooltip?.hidden).toBe(true);
    trigger?.click();
    expect(tooltip?.hidden).toBe(false);
    trigger?.click();
    expect(tooltip?.hidden).toBe(true);

    // Escape cierra y devuelve el foco al rótulo
    trigger?.click();
    trigger?.focus();
    expect(tooltip?.hidden).toBe(false);
    document.body.focus();
    trigger?.focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(tooltip?.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    root.remove();
  });

  it("ofrece la ayuda de «Uso prioritario» con el mismo patrón de tooltip e ids únicos", () => {
    expect(LOD1_USE_HELP).toBe("Uso prioritario según Catastro");

    const root = document.createElement("div");
    document.body.append(root);
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1SelectionPanel(root, { onClear: vi.fn() });
    panel.setEnabled(true);
    panel.show(describeLod1Building(sampleFeature()));

    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".lod1-help-trigger"),
    );
    expect(triggers.map((button) => button.textContent)).toEqual([
      "Uso prioritario",
      "Altura",
    ]);
    const ids = triggers.map((button) => button.getAttribute("aria-describedby"));
    expect(new Set(ids).size).toBe(2);
    const trigger = triggers[0];
    const heightTrigger = triggers[1];
    const tooltip = root.querySelector<HTMLElement>(`#${ids[0]}`);
    const heightTooltip = root.querySelector<HTMLElement>(`#${ids[1]}`);
    expect(trigger?.getAttribute("aria-label")).toBeNull();
    expect(tooltip?.getAttribute("role")).toBe("tooltip");
    expect(tooltip?.textContent).toBe("Uso prioritario según Catastro");
    expect(tooltip?.hidden).toBe(true);

    trigger?.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tooltip?.hidden).toBe(false);
    expect(heightTooltip?.hidden).toBe(true);
    trigger?.dispatchEvent(new MouseEvent("mouseleave"));
    expect(tooltip?.hidden).toBe(true);

    trigger?.focus();
    expect(tooltip?.hidden).toBe(false);
    trigger?.blur();
    expect(tooltip?.hidden).toBe(true);

    trigger?.dispatchEvent(
      Object.assign(new Event("pointerenter"), { pointerType: "touch" }),
    );
    trigger?.click();
    expect(tooltip?.hidden).toBe(false);
    trigger?.click();
    expect(tooltip?.hidden).toBe(true);

    trigger?.click();
    trigger?.focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(tooltip?.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);

    // «Altura» sigue funcionando por su lado.
    heightTrigger?.dispatchEvent(new MouseEvent("mouseenter"));
    expect(heightTooltip?.hidden).toBe(false);
    expect(tooltip?.hidden).toBe(true);
    heightTrigger?.dispatchEvent(new MouseEvent("mouseleave"));
    root.remove();
  });

  it("renders the use legend in the LOD1 panel", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );

    const swatches = root.querySelectorAll(".lod1-legend-swatch");
    expect(swatches).toHaveLength(7);
    expect(root.textContent).toContain("Residencial");
    expect(root.textContent).toContain("Servicios públicos");
    expect(root.textContent).toContain("Sin uso declarado");
  });

  it("switches the thematic legend between use, dwellings and construction", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const onClear = vi.fn();
    const onThemeChange = vi.fn();
    const panel = createLod1SelectionPanel(root, { onClear, onThemeChange });
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [0, 1, 1, 3, 12, 20, 319].map((dwellings, index) =>
        sampleFeature({ building_id: `B${index}`, dwellings }),
      ),
    };
    const scale = lod1DwellingScale(collection);
    const constructionCollection: Lod1Collection = {
      type: "FeatureCollection",
      features: [2001, 2001, 2001, 2003, 2007, 2012, 2015, 2026].map(
        (construction_year, index) =>
          sampleFeature({ building_id: `E${index}`, construction_year }),
      ),
    };
    const themeButtons = root.querySelectorAll("[data-lod1-theme]");
    expect(themeButtons).toHaveLength(3);
    panel.setLegend(lod1Legend("dwellings", scale));

    const title = root.querySelector<HTMLElement>("#lod1-legend-title");
    const list = root.querySelector<HTMLElement>("#lod1-legend-list");
    const useButton = root.querySelector<HTMLButtonElement>('[data-lod1-theme="use"]');
    const dwellingsButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-theme="dwellings"]',
    );
    const constructionButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-theme="construction"]',
    );
    expect(constructionButton?.textContent).toBe("Construcción");
    expect(useButton?.textContent).toBe("Uso");
    expect(useButton?.getAttribute("aria-label")).toBe("Uso prioritario");
    expect(dwellingsButton?.textContent).toBe("Residenciales");
    expect(dwellingsButton?.getAttribute("aria-label")).toBe("Inmuebles residenciales");
    expect(root.querySelector('[data-lod1-theme="edition"]')).toBeNull();
    const legend = root.querySelector<HTMLDetailsElement>("details.lod1-legend");
    expect(legend).not.toBeNull();
    expect(legend?.open).toBe(false);
    expect(legend?.querySelector("summary")?.textContent).toContain("Ver leyenda");
    expect(legend?.querySelector("#lod1-legend-title")).not.toBeNull();
    expect(title?.textContent).toBe("Nº de inmuebles residenciales");
    expect(list?.querySelectorAll("li")).toHaveLength(8);
    expect(list?.textContent).toContain("0 inmuebles residenciales");
    expect(list?.textContent).toContain("21–319");
    expect(dwellingsButton?.getAttribute("aria-pressed")).toBe("false");

    useButton?.click();
    expect(onThemeChange).toHaveBeenCalledWith("use");
    expect(useButton?.getAttribute("aria-pressed")).toBe("true");
    expect(dwellingsButton?.getAttribute("aria-pressed")).toBe("false");

    dwellingsButton?.click();
    expect(onThemeChange).toHaveBeenCalledWith("dwellings");
    expect(dwellingsButton?.getAttribute("aria-pressed")).toBe("true");

    const constructionScale = lod1ConstructionScale(constructionCollection);
    panel.setLegend(lod1Legend("construction", scale, constructionScale));
    expect(title?.textContent).toContain("Fecha de construcción");
    expect(list?.querySelectorAll("li")).toHaveLength(7);
    expect(list?.textContent).toContain("2001");
    expect(list?.textContent).toContain("2016–2026");
    constructionButton?.click();
    expect(onThemeChange).toHaveBeenCalledWith("construction");
    expect(constructionButton?.getAttribute("aria-pressed")).toBe("true");
    expect(dwellingsButton?.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("GeoJSON publicado del piloto", () => {
  const payload = JSON.parse(
    readFileSync(resolve(process.cwd(), "public/data/lod1/noroeste.geojson"), "utf8"),
  ) as { features: Array<{ properties: Record<string, unknown> }> };

  it("publica construction_year y ya no edit_date", () => {
    expect(payload.features).toHaveLength(1370);
    for (const feature of payload.features) {
      expect(feature.properties).not.toHaveProperty("edit_date");
      const year = feature.properties.construction_year;
      expect(
        year === null || (Number.isInteger(year) && (year as number) >= 1000),
      ).toBe(true);
    }
    const collection = parseLod1Collection({ type: "FeatureCollection", ...payload });
    expect(collection?.features).toHaveLength(1370);
    const years = collection?.features.map(
      (feature) => feature.properties.construction_year,
    );
    expect(years?.filter((year) => year !== null)).toHaveLength(1368);
    expect(years?.filter((year) => year === null)).toHaveLength(2);
  });

  it("deriva de los datos los cortes de cuantiles del piloto", () => {
    const collection = parseLod1Collection({ type: "FeatureCollection", ...payload });
    const scale = lod1ConstructionScale(collection ?? { features: [] });

    expect(scale).toMatchObject({ min: 1900, max: 2026, hasMissing: true });
    expect(scale?.breaks).toEqual([1957, 1969, 1973, 1994, 2001, 2005]);
  });
});

describe("createLod1Layer atenúa los demás ámbitos", () => {
  const ambito = (id: string) => ({ ...toAmbitoRef(LOD1_AMBITO_NOROESTE), id });
  const activo = sampleFeature({ building_id: "activo", ambito: ambito("noroeste") });
  const otro = sampleFeature({ building_id: "otro", ambito: ambito("santa-cruz") });
  const colores = (selectedId: string | null, ambitoId: string, extruded = true) => {
    const layer = createLod1Layer(sampleCollection(activo), selectedId, vi.fn(), {
      ambitoId,
      extruded,
    });
    const fill = layer.props.getFillColor as unknown as (
      feature: Lod1BuildingFeature,
    ) => number[];
    const line = layer.props.getLineColor as unknown as (
      feature: Lod1BuildingFeature,
    ) => number[];
    return { layer, fill, line };
  };
  const alfa = (color: number[]) => color[3] ?? 0;

  it.each(["2d", "3d"] as const)("reduce el alfa fuera del ámbito en %s", (vista) => {
    const { fill, line } = colores(null, "noroeste", vista === "3d");
    const factor = LOD1_ALFA_OTRO_AMBITO[vista];

    expect(fill(activo)).toEqual(LOD1_USE_COLORS.residential);
    expect(alfa(fill(otro))).toBe(Math.round(alfa(fill(activo)) * factor));
    expect(alfa(line(otro))).toBe(Math.round(alfa(line(activo)) * factor));
    expect(fill(otro).slice(0, 3)).toEqual(fill(activo).slice(0, 3));
  });

  it("no atenúa el edificio seleccionado y actualiza los dos accesores", () => {
    const { fill, line, layer } = colores("otro", "noroeste");

    expect(fill(otro)).toEqual(SELECTED_FILL);
    expect(line(otro)).toEqual(line(activo));
    const triggers = layer.props.updateTriggers;
    const cambiado = colores("otro", "santa-cruz").layer.props.updateTriggers;
    expect(triggers.getFillColor).not.toBe(cambiado.getFillColor);
    expect(triggers.getLineColor).not.toBe(cambiado.getLineColor);
    const enPlanta = colores("otro", "noroeste", false).layer.props.updateTriggers;
    expect(triggers.getFillColor).not.toBe(enPlanta.getFillColor);
    expect(triggers.getLineColor).not.toBe(enPlanta.getLineColor);
  });
});
