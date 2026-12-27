import { describe, expect, it, vi } from "vitest";
import { crearEstadoVisor } from "./viewer-capabilities";
import { renderViewerLayout } from "./viewer";
import {
  createLod1SelectionPanel,
  lod1EditionColor,
  type Lod1BuildingFeature,
  type Lod1Collection,
  type Lod1DwellingScale,
  type Lod1EditionScale,
} from "./viewer-lod1";
import {
  DWELLING_COLORS,
  DWELLING_ZERO_COLOR,
  LOD1_USE_COLORS,
  rgbaCss,
} from "./viewer-lod1-legend";
import {
  buildLod1StatsPoints,
  createLod1StatsPanel,
  lod1FeatureCenter,
  lod1PointInBounds,
  summarizeLod1Visible,
  type Lod1StatsSummary,
} from "./viewer-lod1-stats";

function featureAt(
  lon: number,
  lat: number,
  overrides: Partial<Lod1BuildingFeature["properties"]> = {},
): Lod1BuildingFeature {
  const delta = 0.0001;
  return {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [lon - delta, lat - delta],
          [lon + delta, lat - delta],
          [lon + delta, lat + delta],
          [lon - delta, lat + delta],
          [lon - delta, lat - delta],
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
      cadastre_url: null,
      facade_image_url: null,
      ...overrides,
    },
  };
}

const DWELLING_SCALE: Lod1DwellingScale = {
  breaks: [1, 2, 3, 4, 13, 20],
  min: 1,
  max: 319,
  hasZero: true,
  hasMissing: true,
};

const EDITION_SCALE: Lod1EditionScale = {
  breaks: [2001, 2002, 2003, 2007, 2012, 2015],
  min: 2001,
  max: 2026,
  hasMissing: true,
};

function sampleSummary(): Lod1StatsSummary {
  const collection: Lod1Collection = {
    type: "FeatureCollection",
    features: [
      featureAt(-4.795, 37.891, { building_id: "A" }),
      featureAt(-4.795, 37.891, {
        building_id: "B",
        use: "retail",
        use_label: "Comercio",
        dwellings: 0,
        height_m: 12,
        edit_date: "2001-02-03",
      }),
      featureAt(-4.795, 37.891, {
        building_id: "C",
        use: "office",
        use_label: "Oficinas",
        dwellings: null,
        height_m: 5,
        edit_date: null,
      }),
      featureAt(-4.9, 37.891, {
        building_id: "D",
        dwellings: 10,
        height_m: 20,
        edit_date: "2020-01-01",
      }),
    ],
  };
  const points = buildLod1StatsPoints(collection);
  return summarizeLod1Visible(
    collection,
    points,
    { west: -4.8, south: 37.89, east: -4.79, north: 37.892 },
    { dwellingScale: DWELLING_SCALE, editionScale: EDITION_SCALE },
  );
}

describe("geometría y filtrado del resumen LOD1", () => {
  it("calcula el centro de la envolvente de la huella", () => {
    const feature = featureAt(-4.795, 37.891);
    const [lon, lat] = lod1FeatureCenter(feature);

    expect(lon).toBeCloseTo(-4.795, 10);
    expect(lat).toBeCloseTo(37.891, 10);

    const multi: Lod1BuildingFeature = {
      ...feature,
      geometry: {
        type: "MultiPolygon",
        coordinates: [
          feature.geometry.type === "Polygon" ? feature.geometry.coordinates : [],
        ],
      },
    };
    const [multiLon, multiLat] = lod1FeatureCenter(multi);
    expect(multiLon).toBeCloseTo(-4.795, 10);
    expect(multiLat).toBeCloseTo(37.891, 10);
  });

  it("incluye los puntos dentro del encuadre", () => {
    const bounds = { west: -4.8, south: 37.89, east: -4.79, north: 37.892 };
    expect(lod1PointInBounds(-4.795, 37.891, bounds)).toBe(true);
    expect(lod1PointInBounds(-4.9, 37.891, bounds)).toBe(false);
    expect(lod1PointInBounds(-4.795, 37.8, bounds)).toBe(false);
  });
});

describe("summarizeLod1Visible", () => {
  it("resume edificios visibles, viviendas, alturas, usos y fechas", () => {
    const summary = sampleSummary();

    expect(summary.totalPilot).toBe(4);
    expect(summary.visible).toBe(3);
    expect(summary.visiblePercent).toBe(75);
    expect(summary.dwellingsTotal).toBe(4);
    expect(summary.dwellingsMedian).toBe(2);
    expect(summary.dwellingsMissing).toBe(1);
    expect(summary.heightMedian).toBe(8);
    expect(summary.heightMax).toBe(12);

    expect(summary.uses.map((item) => item.label)).toEqual([
      "Comercio",
      "Oficinas",
      "Residencial",
    ]);
    expect(summary.uses.map((item) => item.count)).toEqual([1, 1, 1]);
    expect(summary.uses[0]?.color).toBe(rgbaCss(LOD1_USE_COLORS.retail));

    expect(summary.dwellings).toHaveLength(8);
    expect(summary.dwellings[0]).toMatchObject({
      label: "0 inmuebles residenciales",
      shortLabel: "0",
      count: 1,
      color: rgbaCss(DWELLING_ZERO_COLOR),
    });
    expect(summary.dwellings.map((item) => item.label)).toEqual([
      "0 inmuebles residenciales",
      "1 inmueble residencial",
      "2 inmuebles residenciales",
      "3 inmuebles residenciales",
      "4 inmuebles residenciales",
      "5–13 inmuebles residenciales",
      "14–20 inmuebles residenciales",
      "21–319 inmuebles residenciales",
    ]);
    expect(summary.dwellings[4]).toMatchObject({
      count: 1,
      color: rgbaCss(DWELLING_COLORS[3]),
    });

    expect(summary.editions.minYear).toBe(2001);
    expect(summary.editions.maxYear).toBe(2020);
    expect(summary.editions.bars).toHaveLength(20);
    expect(summary.editions.medianYear).toBe(2006.5);
    expect(summary.editions.missing).toBe(1);
    expect(summary.editions.bars[0]).toMatchObject({
      year: 2001,
      count: 1,
      color: rgbaCss(lod1EditionColor("2001-01-01", EDITION_SCALE)),
    });
    expect(summary.editions.bars[11]).toMatchObject({ year: 2012, count: 1 });
    expect(summary.editions.bars[5]).toMatchObject({ year: 2006, count: 0 });
  });

  it("devuelve un resumen vacío cuando no hay edificios en el encuadre", () => {
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [featureAt(-4.9, 37.891)],
    };
    const summary = summarizeLod1Visible(collection, buildLod1StatsPoints(collection), {
      west: -4.8,
      south: 37.89,
      east: -4.79,
      north: 37.892,
    });

    expect(summary.visible).toBe(0);
    expect(summary.visiblePercent).toBe(0);
    expect(summary.dwellingsTotal).toBe(0);
    expect(summary.dwellingsMedian).toBeNull();
    expect(summary.heightMedian).toBeNull();
    expect(summary.heightMax).toBeNull();
    expect(summary.uses).toEqual([]);
    expect(summary.editions.medianYear).toBeNull();
  });
});

describe("panel de resumen LOD1", () => {
  it("solo se renderiza en la aplicación LOD1, cerrado de inicio", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    );

    const toggle = root.querySelector<HTMLButtonElement>("#lod1-stats-toggle");
    const panel = root.querySelector<HTMLElement>("#lod1-stats-panel");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(toggle?.getAttribute("aria-controls")).toBe("lod1-stats-panel");
    expect(toggle?.closest(".viewer-toolbar")).not.toBeNull();
    expect(panel?.hidden).toBe(true);
    expect(panel?.textContent).toContain(
      "Los 7 edificios excluidos por falta de altimetría no se incluyen",
    );
    expect(panel?.textContent).toContain("no es una estadística oficial");

    const otras = document.createElement("div");
    renderViewerLayout(otras, crearEstadoVisor({ vista: "2d" }));
    expect(otras.querySelector("#lod1-stats-toggle")).toBeNull();
    expect(otras.querySelector("#lod1-stats-panel")).toBeNull();
  });

  it("pliega y despliega Edificios y Resumen de forma independiente", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    );
    const selectionPanel = createLod1SelectionPanel(root, { onClear: vi.fn() });
    const statsPanel = createLod1StatsPanel(root);
    const selectionToggle = root.querySelector<HTMLButtonElement>("#lod1-panel-toggle");
    const statsToggle = root.querySelector<HTMLButtonElement>("#lod1-stats-toggle");
    const selectionContainer = root.querySelector<HTMLElement>("#lod1-selection");
    const statsContainer = root.querySelector<HTMLElement>("#lod1-stats-panel");

    expect(root.querySelector("#menu-edificios")).toBeNull();
    expect(selectionToggle?.getAttribute("aria-controls")).toBe("lod1-selection");
    expect(statsToggle?.getAttribute("aria-controls")).toBe("lod1-stats-panel");

    selectionPanel.setEnabled(true);
    expect(selectionContainer?.hidden).toBe(false);
    expect(selectionToggle?.getAttribute("aria-expanded")).toBe("true");
    expect(statsContainer?.hidden).toBe(true);

    statsToggle?.click();
    expect(statsPanel.isOpen()).toBe(true);
    expect(statsContainer?.hidden).toBe(false);
    expect(statsToggle?.getAttribute("aria-expanded")).toBe("true");
    expect(selectionContainer?.hidden).toBe(false);
    expect(selectionToggle?.getAttribute("aria-expanded")).toBe("true");

    selectionToggle?.click();
    expect(selectionPanel.isOpen()).toBe(false);
    expect(selectionContainer?.hidden).toBe(true);
    expect(selectionToggle?.getAttribute("aria-expanded")).toBe("false");
    expect(statsPanel.isOpen()).toBe(true);
    expect(statsContainer?.hidden).toBe(false);

    selectionToggle?.click();
    expect(selectionPanel.isOpen()).toBe(true);
    expect(selectionContainer?.hidden).toBe(false);
    expect(statsPanel.isOpen()).toBe(true);

    statsToggle?.click();
    expect(statsPanel.isOpen()).toBe(false);
    expect(statsContainer?.hidden).toBe(true);
    expect(selectionContainer?.hidden).toBe(false);
  });

  it("retira el listener de documento al disponer el panel", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    );
    const panel = createLod1StatsPanel(root);
    const toggle = root.querySelector<HTMLButtonElement>("#lod1-stats-toggle");
    toggle?.click();
    expect(panel.isOpen()).toBe(true);

    panel.dispose();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(panel.isOpen()).toBe(true);
    root.remove();
  });

  it("abre, carga, actualiza y cierra con botón, Escape y estado vacío", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    );
    const onOpen = vi.fn();
    const panel = createLod1StatsPanel(root, { onOpen });
    const toggle = root.querySelector<HTMLButtonElement>("#lod1-stats-toggle");
    const element = root.querySelector<HTMLElement>("#lod1-stats-panel");
    const closeButton = root.querySelector<HTMLButtonElement>("#lod1-stats-close");
    const scope = root.querySelector<HTMLElement>("#lod1-stats-scope");
    const kpis = root.querySelector<HTMLElement>("#lod1-stats-kpis");
    const charts = root.querySelector<HTMLElement>("#lod1-stats-charts");
    const details = root.querySelector<HTMLElement>("#lod1-stats-table-details");
    const table = root.querySelector<HTMLElement>("#lod1-stats-table");

    expect(panel.isOpen()).toBe(false);
    expect(element?.hidden).toBe(true);
    expect(charts?.textContent).toContain("Sin edificios visibles.");

    toggle?.click();
    expect(panel.isOpen()).toBe(true);
    expect(element?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(onOpen).toHaveBeenCalledTimes(1);

    panel.setLoading();
    expect(scope?.textContent).toContain("Cargando datos del piloto");
    expect(kpis?.childElementCount).toBe(0);
    expect(charts?.textContent).toContain("Cargando datos del piloto");
    expect(details?.hidden).toBe(true);

    panel.setError("No se pudieron cargar los datos del piloto LOD1.");
    expect(scope?.textContent).toBe("Resumen no disponible");
    expect(charts?.textContent).toContain(
      "No se pudieron cargar los datos del piloto LOD1.",
    );

    const summary = sampleSummary();
    panel.update(summary);
    expect(scope?.textContent).toContain("3 edificios visibles");
    expect(scope?.textContent).toContain("75 % del piloto (4)");
    const cards = Array.from(kpis?.querySelectorAll(".lod1-stats-kpi") ?? []);
    expect(cards).toHaveLength(3);
    expect(cards[0]?.textContent).toContain("Edificios");
    expect(cards[0]?.textContent).toContain("3");
    expect(cards[1]?.textContent).toContain("Inmuebles residenciales");
    expect(cards[1]?.textContent).toContain("4");
    expect(cards[1]?.textContent).toContain("Mediana 2");
    expect(cards[2]?.textContent).toContain("Altura");
    expect(cards[2]?.textContent).toContain("8 m");
    expect(cards[2]?.textContent).toContain("Máx. 12 m");

    const chartSections = Array.from(
      charts?.querySelectorAll(".lod1-stats-chart") ?? [],
    );
    expect(
      chartSections.map((section) => section.querySelector("h3")?.textContent),
    ).toEqual([
      "Uso prioritario",
      "Inmuebles residenciales por tramos",
      "Fecha de edición",
    ]);
    const useRows = Array.from(
      chartSections[0]?.querySelectorAll(".lod1-stats-bar-row") ?? [],
    );
    expect(useRows).toHaveLength(3);
    expect(useRows[0]?.getAttribute("aria-label")).toContain("Comercio: 1 edificios");
    expect(
      useRows[0]?.querySelector<HTMLElement>(".lod1-stats-bar-fill")?.style
        .background ?? "",
    ).toContain("rgba(198, 118, 58");
    expect(chartSections[2]?.textContent).toContain(
      "Fecha administrativa del Catastro, no de construcción.",
    );
    expect(chartSections[2]?.textContent).toContain("Sin dato: 1 edificios");

    const svgs = Array.from(
      charts?.querySelectorAll<SVGSVGElement>(".lod1-stats-svg") ?? [],
    );
    expect(svgs).toHaveLength(2);
    expect(svgs[0]?.querySelectorAll("rect.lod1-stats-svg-bar")).toHaveLength(3);
    expect(svgs[1]?.querySelectorAll("rect.lod1-stats-svg-bar")).toHaveLength(2);
    expect(svgs[0]?.querySelectorAll("circle.lod1-stats-svg-empty-bar")).toHaveLength(
      6,
    );
    expect(svgs[1]?.querySelectorAll("circle.lod1-stats-svg-empty-bar")).toHaveLength(
      18,
    );
    expect(svgs[1]?.querySelectorAll("text.lod1-stats-svg-tick")).toHaveLength(3);
    expect(svgs[1]?.textContent).toContain("2001");
    expect(svgs[1]?.textContent).toContain("2020");
    expect(svgs[1]?.getAttribute("aria-label")).toContain("mediana");

    expect(details?.hidden).toBe(false);
    const tables = Array.from(table?.querySelectorAll("table") ?? []);
    expect(tables).toHaveLength(3);
    expect(tables[0]?.querySelector("caption")?.textContent).toBe("Uso prioritario");
    expect(tables[1]?.querySelectorAll("tbody tr")).toHaveLength(9);
    expect(tables[1]?.textContent).toContain("Sin dato");
    expect(tables[2]?.querySelectorAll("tbody tr")).toHaveLength(21);
    expect(tables[2]?.textContent).toContain("Sin dato");

    panel.update({
      ...summary,
      visible: 0,
      visiblePercent: 0,
      dwellingsTotal: 0,
      dwellingsMedian: null,
      dwellingsMissing: 0,
      heightMedian: null,
      heightMax: null,
      uses: [],
      dwellings: [],
      editions: {
        bars: [],
        minYear: null,
        maxYear: null,
        medianYear: null,
        missing: 0,
      },
    });
    expect(scope?.textContent).toBe("0 edificios visibles de 4 del piloto");
    expect(charts?.textContent).toContain("Acerca o desplaza el mapa");
    expect(charts?.querySelector(".lod1-stats-svg")).toBeNull();
    expect(table?.childElementCount).toBe(0);
    expect(details?.hidden).toBe(true);

    closeButton?.click();
    expect(panel.isOpen()).toBe(false);
    expect(element?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    toggle?.click();
    element?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(panel.isOpen()).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    panel.open();
    expect(panel.isOpen()).toBe(true);
    panel.close();
    expect(panel.isOpen()).toBe(false);
  });
});
