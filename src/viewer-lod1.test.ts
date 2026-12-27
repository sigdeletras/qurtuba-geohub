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
  describeLod1Building,
  formatLod1Attributes,
  lod1DwellingColor,
  lod1DwellingLegendItems,
  lod1DwellingScale,
  lod1EditionColor,
  lod1EditionLegendItems,
  lod1EditionScale,
  lod1FillColor,
  lod1Legend,
  parseLod1Collection,
  type Lod1BuildingFeature,
  type Lod1Collection,
} from "./viewer-lod1";
import {
  DWELLING_COLORS,
  DWELLING_NO_DATA_COLOR,
  DWELLING_ZERO_COLOR,
  EDITION_COLORS,
  EDITION_NO_DATA_COLOR,
  LOD1_USE_COLORS,
  SELECTED_FILL,
} from "./viewer-lod1-legend";
import { cadastralParcelUrl } from "./catastro";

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
      edit_date: "2012-08-16",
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
    expect(parsed?.features[0]?.properties.edit_date).toBe("2012-08-16");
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

  it("drops malformed edit dates and non-http links while keeping missing data", () => {
    const parsed = parseLod1Collection({
      type: "FeatureCollection",
      features: [
        sampleFeature({
          edit_date: "16/08/2012",
          cadastre_url: "javascript:alert(1)",
          facade_image_url: "data:image/jpeg;base64,AAAA",
        }),
      ],
    });
    expect(parsed?.features[0]?.properties.edit_date).toBeNull();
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
    expect(layer.props.updateTriggers).toEqual({ getFillColor: "use|||" });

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
    expect(layer.props.updateTriggers).toEqual({ getFillColor: "use|||" });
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
    expect(legend.title).toContain("7 clases por cuantiles");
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
      getFillColor: "dwellings||1,2,3,4,12,20|",
    });
  });

  it("colours by edit-date quantile classes with a separate cool ramp", () => {
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [
        "2001-01-01",
        "2001-02-01",
        "2001-03-01",
        "2003-04-01",
        "2007-05-01",
        "2012-06-01",
        "2015-07-01",
        "2026-08-01",
      ].map((edit_date, index) =>
        sampleFeature({ building_id: `E${index}`, edit_date }),
      ),
    };
    const scale = lod1EditionScale(collection);
    expect(scale).not.toBeNull();
    expect(scale?.breaks).toEqual([2001, 2002, 2003, 2007, 2012, 2015]);
    expect(scale?.min).toBe(2001);
    expect(scale?.max).toBe(2026);
    expect(scale?.hasMissing).toBe(false);

    expect(lod1EditionColor("2001-01-01", scale)).toEqual(EDITION_COLORS[0]);
    expect(lod1EditionColor("2002-10-07", scale)).toEqual(EDITION_COLORS[1]);
    expect(lod1EditionColor("2003-02-04", scale)).toEqual(EDITION_COLORS[2]);
    expect(lod1EditionColor("2004-01-01", scale)).toEqual(EDITION_COLORS[3]);
    expect(lod1EditionColor("2012-12-31", scale)).toEqual(EDITION_COLORS[4]);
    expect(lod1EditionColor("2015-01-01", scale)).toEqual(EDITION_COLORS[5]);
    expect(lod1EditionColor("2016-01-01", scale)).toEqual(EDITION_COLORS[6]);
    expect(lod1EditionColor(null, scale)).toEqual(EDITION_NO_DATA_COLOR);
    expect(EDITION_COLORS[0]).not.toEqual(DWELLING_COLORS[0]);
    expect(
      lod1FillColor(
        sampleFeature({ edit_date: "2001-01-01" }).properties,
        "1234567AB1234A",
        "edition",
        null,
        scale,
      ),
    ).toEqual(SELECTED_FILL);

    const layer = createLod1Layer(collection, null, vi.fn(), {
      colorMode: "edition",
      editionScale: scale,
    });
    const getFillColor = layer.props.getFillColor as unknown as (
      feature: Lod1BuildingFeature,
    ) => number[];
    expect(getFillColor(collection.features[0] as Lod1BuildingFeature)).toEqual(
      EDITION_COLORS[0],
    );
    expect(layer.props.updateTriggers).toEqual({
      getFillColor: "edition|||2001,2002,2003,2007,2012,2015",
    });

    const legend = lod1Legend("edition", null, scale);
    expect(legend.title).toContain("Fecha de edición");
    expect(legend.title).toContain("cuantiles");
    expect(legend.items.map((item) => item.label)).toEqual([
      "2001",
      "2002",
      "2003",
      "2004–2007",
      "2008–2012",
      "2013–2015",
      "2016–2026",
    ]);
    expect(lod1EditionLegendItems(scale)).toHaveLength(7);
    if (!scale) {
      throw new Error("La escala de edición debería existir.");
    }
    expect(
      lod1Legend("edition", null, { ...scale, hasMissing: true }).items,
    ).toHaveLength(8);
  });
});

describe("selection formatting", () => {
  it("describes a building and formats its full attributes in Spanish", () => {
    const selection = describeLod1Building(sampleFeature());
    const attributes = formatLod1Attributes(selection);

    expect(selection.buildingId).toBe("1234567AB1234A");
    expect(selection.useLabel).toBe("Residencial");
    expect(selection.editDate).toBe("2012-08-16");
    expect(selection.cadastreUrl).toContain("OVCListaBienes.aspx");
    expect(selection.facadeImageUrl).toContain("RecuperarFotoFachadaGet");
    expect(attributes).toHaveLength(11);
    expect(attributes).toContainEqual({
      label: "Referencia catastral",
      value: "1234567AB1234A",
      href: selection.cadastreUrl,
    });
    expect(attributes).toContainEqual({
      label: "Fecha de edición",
      value: "16/08/2012",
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
      "Fecha de edición",
      "Uso prioritario",
      "Inmuebles",
      "Inmuebles residenciales",
      "Plantas sobre rasante",
      "Altura",
      "Superficie de huella",
      "Superficie construida",
      "Partes agregadas",
      "Imagen de fachada",
    ]);
    for (const old of [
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
        edit_date: null,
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
      label: "Fecha de edición",
      value: "No disponible",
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
  it("ofrece una acción accesible para centrar en el piloto Noroeste", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    );
    const onCenter = vi.fn();
    const panel = createLod1SelectionPanel(root, { onClear: vi.fn(), onCenter });
    panel.setEnabled(true);
    const centerButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-action="center"]',
    );
    const warning = root.querySelector<HTMLElement>("#lod1-frame-warning");

    expect(centerButton?.textContent).toBe("Centrar en el piloto");
    expect(warning?.textContent).toContain("No hay edificios del piloto");
    expect(warning?.hidden).toBe(true);

    centerButton?.click();
    expect(onCenter).toHaveBeenCalledTimes(1);
    expect(root.querySelector(".lod1-note")).toBeNull();
  });

  it("shows attributes, clears the selection and collapses from the toolbar", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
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
    const clearButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-action="clear"]',
    );
    expect(container?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(panel.isOpen()).toBe(true);
    expect(fields?.querySelectorAll("dt")).toHaveLength(11);
    expect(fields?.textContent).toContain("Referencia catastral");
    expect(fields?.textContent).toContain("1234567AB1234A");
    expect(fields?.textContent).toContain("16/08/2012");
    expect(fields?.textContent).toContain("Residencial");
    expect(clearButton?.textContent).toBe("Limpiar selección");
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

    clearButton?.click();
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(fields?.querySelectorAll("dt")).toHaveLength(0);
    expect(fields?.querySelectorAll("a")).toHaveLength(0);

    panel.show(selection);
    toggle?.click();
    expect(container?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(panel.isOpen()).toBe(false);
    expect(fields?.querySelectorAll("dt")).toHaveLength(11);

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
    );
    const panel = createLod1SelectionPanel(root, { onClear: vi.fn() });
    panel.setEnabled(true);
    const orientation = root.querySelector<HTMLElement>("#lod1-selection-status");
    const announcement = root.querySelector<HTMLElement>(
      "#lod1-selection-announcement",
    );
    expect(orientation?.hidden).toBe(false);
    expect(orientation?.textContent).toContain("Haz clic en un edificio");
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
    );

    const swatches = root.querySelectorAll(".lod1-legend-swatch");
    expect(swatches).toHaveLength(7);
    expect(root.textContent).toContain("Residencial");
    expect(root.textContent).toContain("Servicios públicos");
    expect(root.textContent).toContain("Sin uso declarado");
  });

  it("switches the thematic legend between use, dwellings and edition", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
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
    const editionCollection: Lod1Collection = {
      type: "FeatureCollection",
      features: [
        "2001-01-01",
        "2001-02-01",
        "2001-03-01",
        "2003-04-01",
        "2007-05-01",
        "2012-06-01",
        "2015-07-01",
        "2026-08-01",
      ].map((edit_date, index) =>
        sampleFeature({ building_id: `E${index}`, edit_date }),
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
    const editionButton = root.querySelector<HTMLButtonElement>(
      '[data-lod1-theme="edition"]',
    );
    expect(title?.textContent).toContain("cuantiles");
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

    const editionScale = lod1EditionScale(editionCollection);
    panel.setLegend(lod1Legend("edition", scale, editionScale));
    expect(title?.textContent).toContain("Fecha de edición");
    expect(list?.querySelectorAll("li")).toHaveLength(7);
    expect(list?.textContent).toContain("2001");
    expect(list?.textContent).toContain("2016–2026");
    editionButton?.click();
    expect(onThemeChange).toHaveBeenCalledWith("edition");
    expect(editionButton?.getAttribute("aria-pressed")).toBe("true");
    expect(dwellingsButton?.getAttribute("aria-pressed")).toBe("false");
  });
});
