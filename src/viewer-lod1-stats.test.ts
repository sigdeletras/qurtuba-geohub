import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { crearEstadoVisor } from "./viewer-capabilities";
import { renderViewerLayout } from "./viewer";
import {
  createLod1SelectionPanel,
  lod1ConstructionColor,
  parseLod1Collection,
  type Lod1BuildingFeature,
  type Lod1Collection,
  type Lod1DwellingScale,
  type Lod1ConstructionScale,
} from "./viewer-lod1";
import {
  DWELLING_COLORS,
  DWELLING_ZERO_COLOR,
  LOD1_USE_COLORS,
  rgbaCss,
} from "./viewer-lod1-legend";
import {
  createLod1StatsPanel,
  lod1FeatureCenter,
  lod1PointInBounds,
  summarizeLod1Ambito,
  type Lod1StatsSummary,
} from "./viewer-lod1-stats";
import {
  LOD1_AMBITO_NOROESTE,
  parseAmbitosRegistry,
  toAmbitoRef,
  type Lod1Ambito,
} from "./lod1-ambitos";
import { GEMELO } from "./viewer-test-support";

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
      construction_year: 2012,
      cadastre_url: null,
      facade_image_url: null,
      ambito: toAmbitoRef(LOD1_AMBITO_NOROESTE),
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

const CONSTRUCTION_SCALE: Lod1ConstructionScale = {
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
        construction_year: 2001,
      }),
      featureAt(-4.795, 37.891, {
        building_id: "C",
        use: "office",
        use_label: "Oficinas",
        dwellings: null,
        height_m: 5,
        construction_year: null,
      }),
      featureAt(-4.795, 37.891, {
        building_id: "D",
        dwellings: 10,
        height_m: 20,
        construction_year: 2020,
        ambito: { ...toAmbitoRef(LOD1_AMBITO_NOROESTE), id: "otro" },
      }),
    ],
  };
  return summarizeLod1Ambito(collection, "noroeste", {
    dwellingScale: DWELLING_SCALE,
    constructionScale: CONSTRUCTION_SCALE,
  });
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

describe("summarizeLod1Ambito", () => {
  it("resume solo los edificios del ámbito: viviendas, alturas, usos y fechas", () => {
    const summary = sampleSummary();

    expect(summary.edificios).toBe(3);
    expect(summary.residentialBuildings).toBe(1);
    expect(summary.lowHeightQuality).toBe(3);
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

    expect(summary.constructions.minYear).toBe(2001);
    expect(summary.constructions.maxYear).toBe(2020);
    expect(summary.constructions.ambitoMinYear).toBe(2001);
    expect(summary.constructions.ambitoMaxYear).toBe(2012);
    expect(summary.constructions.medianYear).toBe(2006.5);
    expect(summary.constructions.missing).toBe(1);
    expect(summary.constructions.bars).toHaveLength(3);
    expect(summary.constructions.bars[0]).toMatchObject({
      decade: 2000,
      label: "2000–2009",
      count: 1,
      color: rgbaCss(lod1ConstructionColor(2005, CONSTRUCTION_SCALE)),
    });
    expect(summary.constructions.bars[1]).toMatchObject({
      decade: 2010,
      count: 1,
      color: rgbaCss(lod1ConstructionColor(2015, CONSTRUCTION_SCALE)),
    });
    expect(summary.constructions.bars[2]).toMatchObject({ decade: 2020, count: 0 });
    // El último tramo se colorea con el último año del rango de la capa (2020).
    expect(summary.constructions.bars[2]?.color).toBe(
      rgbaCss(lod1ConstructionColor(2020, CONSTRUCTION_SCALE)),
    );
  });

  it("devuelve un resumen vacío para un ámbito sin edificios", () => {
    const collection: Lod1Collection = {
      type: "FeatureCollection",
      features: [featureAt(-4.9, 37.891)],
    };
    const summary = summarizeLod1Ambito(collection, "otro");

    expect(summary.edificios).toBe(0);
    expect(summary.residentialBuildings).toBe(0);
    expect(summary.dwellingsTotal).toBe(0);
    expect(summary.dwellingsMedian).toBeNull();
    expect(summary.heightMedian).toBeNull();
    expect(summary.heightMax).toBeNull();
    expect(summary.uses).toEqual([]);
    expect(summary.constructions.medianYear).toBeNull();
    expect(summary.constructions.bars.every((bar) => bar.count === 0)).toBe(true);
    expect(summary.constructions.ambitoMinYear).toBeNull();
  });
});

describe("histograma de fecha de construcción por décadas", () => {
  function decadeCollection(): Lod1Collection {
    const years: Array<number | null> = [1900, 1969, 1969, 1975, 2001, 2026, null];
    return {
      type: "FeatureCollection",
      features: years.map((construction_year, index) =>
        featureAt(-4.795, 37.891, { building_id: `D${index}`, construction_year }),
      ),
    };
  }

  it("agrupa por décadas completas desde 1900 hasta 2020 y cuenta el sin dato", () => {
    const collection = decadeCollection();
    const summary = summarizeLod1Ambito(collection, "noroeste");
    const { constructions } = summary;

    expect(constructions.bars).toHaveLength(13);
    expect(constructions.bars[0]).toMatchObject({
      decade: 1900,
      label: "1900–1909",
      count: 1,
    });
    expect(constructions.bars[6]).toMatchObject({ decade: 1960, count: 2 });
    expect(constructions.bars[7]).toMatchObject({ decade: 1970, count: 1 });
    expect(constructions.bars[12]).toMatchObject({ decade: 2020, count: 1 });
    expect(constructions.bars.reduce((sum, bar) => sum + bar.count, 0)).toBe(6);
    expect(constructions.missing).toBe(1);
    expect(constructions.ambitoMinYear).toBe(1900);
    expect(constructions.ambitoMaxYear).toBe(2026);
    expect(constructions.medianYear).toBe(1972);
  });

  it("muestra solo marcas de décadas cuando hay muchas barras y una tabla accesible", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1StatsPanel(root);
    const collection = decadeCollection();
    panel.update(summarizeLod1Ambito(collection, "noroeste"), LOD1_AMBITO_NOROESTE);

    const section = root.querySelectorAll(".lod1-stats-chart")[2];
    expect(section?.querySelector("h3")?.textContent).toBe("Fecha de construcción");
    expect(section?.querySelector(".lod1-stats-chart-meta")?.textContent).toBe(
      "Fecha de construcción entre 1900 y 2026 · mediana 1972",
    );
    expect(section?.querySelector(".lod1-stats-chart-note")?.textContent).toBe(
      "Catastro informa solo el año de construcción. Sin dato: 1 edificios.",
    );
    const svg = section?.querySelector("svg");
    expect(svg?.querySelectorAll("text.lod1-stats-svg-label")).toHaveLength(0);
    expect(
      Array.from(svg?.querySelectorAll("text.lod1-stats-svg-tick") ?? []).map(
        (tick) => tick.textContent,
      ),
    ).toEqual(["1900", "1960", "2020"]);
    expect(svg?.getAttribute("aria-label")).toContain("por décadas");

    const table = Array.from(root.querySelectorAll("#lod1-stats-table table")).at(-1);
    expect(table?.querySelectorAll("tbody tr")).toHaveLength(14);
    expect(table?.textContent).toContain("1960–1969");
  });
});

describe("panel de resumen LOD1", () => {
  it("solo se renderiza en la aplicación LOD1, cerrado de inicio", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );

    const toggle = root.querySelector<HTMLButtonElement>("#lod1-stats-toggle");
    const panel = root.querySelector<HTMLElement>("#lod1-stats-panel");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(toggle?.getAttribute("aria-controls")).toBe("lod1-stats-panel");
    expect(toggle?.closest(".viewer-toolbar")).not.toBeNull();
    expect(panel?.hidden).toBe(true);
    expect(panel?.textContent).toContain("no es una estadística oficial");

    const otras = document.createElement("div");
    renderViewerLayout(otras, crearEstadoVisor({ vista: "2d" }), GEMELO);
    expect(otras.querySelector("#lod1-stats-toggle")).toBeNull();
    expect(otras.querySelector("#lod1-stats-panel")).toBeNull();
  });

  it("pliega y despliega Edificios y Resumen de forma independiente", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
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

  it("Escape solo cierra el panel con el foco dentro de él", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1StatsPanel(root);
    root.querySelector<HTMLButtonElement>("#lod1-stats-toggle")?.click();
    const escape = () => new KeyboardEvent("keydown", { key: "Escape", bubbles: true });

    document.body.dispatchEvent(escape());
    root.querySelector("#cordoba-map")?.dispatchEvent(escape());
    expect(panel.isOpen()).toBe(true);

    root.querySelector("#lod1-stats-close")?.dispatchEvent(escape());
    expect(panel.isOpen()).toBe(false);
    root.remove();
  });

  it("show abre sin avisar ni mover el foco", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const onOpen = vi.fn();
    const panel = createLod1StatsPanel(root, { onOpen });
    panel.show();

    expect(panel.isOpen()).toBe(true);
    expect(onOpen).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it("muestra el universo del ámbito y omite los excluidos si no constan", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
    );
    const panel = createLod1StatsPanel(root);
    const universe = () =>
      root.querySelector("#lod1-stats-universe")?.textContent ?? "";

    panel.update(sampleSummary(), LOD1_AMBITO_NOROESTE);
    expect(universe()).toContain("Excluidos por falta de altimetría: 7.");
    expect(universe()).toContain("Con altura de calidad «baja»: 3.");
    expect(universe()).toContain("no es el límite oficial del distrito");
    expect(root.querySelector("#lod1-stats-charts")?.textContent).toContain(
      "1 de 3 edificios tiene inmuebles residenciales.",
    );

    const sinDato: Lod1Ambito = {
      ...LOD1_AMBITO_NOROESTE,
      id: "santa-cruz",
      nombre: "Santa Cruz",
    };
    delete sinDato.excluidos;
    panel.update(sampleSummary(), sinDato);
    expect(universe()).not.toContain("Excluidos");
    expect(universe()).not.toContain("límite oficial");
    expect(root.querySelector("#lod1-stats-scope")?.textContent).toBe(
      "Santa Cruz: 3 edificios",
    );
  });

  it("abre, carga, actualiza y cierra con botón, Escape y estado vacío", () => {
    const root = document.createElement("div");
    renderViewerLayout(
      root,
      crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
      GEMELO,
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
    expect(charts?.textContent).toContain("Sin edificios en el ámbito.");

    toggle?.click();
    expect(panel.isOpen()).toBe(true);
    expect(element?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(onOpen).toHaveBeenCalledTimes(1);

    panel.setLoading();
    expect(scope?.textContent).toContain("Cargando datos de la capa LOD1");
    expect(kpis?.childElementCount).toBe(0);
    expect(charts?.textContent).toContain("Cargando datos de la capa LOD1");
    expect(details?.hidden).toBe(true);

    panel.setError("No se pudieron cargar los datos del piloto LOD1.");
    expect(scope?.textContent).toBe("Resumen no disponible");
    expect(charts?.textContent).toContain(
      "No se pudieron cargar los datos del piloto LOD1.",
    );

    const summary = sampleSummary();
    panel.update(summary, LOD1_AMBITO_NOROESTE);
    expect(scope?.textContent).toBe("Noroeste (zona piloto): 3 edificios");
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
      "Fecha de construcción",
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
      "Fecha de construcción entre 2001 y 2012 · mediana 2007",
    );
    expect(chartSections[2]?.textContent).toContain(
      "Catastro informa solo el año de construcción.",
    );
    expect(chartSections[2]?.textContent).toContain("Sin dato: 1 edificios");
    expect(chartSections[2]?.textContent).not.toContain("administrativa");
    expect(charts?.textContent).not.toContain("Fecha de edición");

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
      1,
    );
    expect(svgs[1]?.querySelectorAll("text.lod1-stats-svg-label")).toHaveLength(3);
    expect(svgs[1]?.textContent).toContain("2000");
    expect(svgs[1]?.textContent).toContain("2020");
    expect(svgs[1]?.getAttribute("aria-label")).toContain("mediana");

    expect(details?.hidden).toBe(false);
    const tables = Array.from(table?.querySelectorAll("table") ?? []);
    expect(tables).toHaveLength(3);
    expect(tables[0]?.querySelector("caption")?.textContent).toBe("Uso prioritario");
    expect(tables[1]?.querySelectorAll("tbody tr")).toHaveLength(9);
    expect(tables[1]?.textContent).toContain("Sin dato");
    expect(tables[2]?.querySelector("caption")?.textContent).toBe(
      "Fecha de construcción",
    );
    expect(
      Array.from(tables[2]?.querySelectorAll("thead th") ?? []).map(
        (cell) => cell.textContent,
      ),
    ).toEqual(["Década", "Edificios"]);
    expect(tables[2]?.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(tables[2]?.textContent).toContain("2000–2009");
    expect(tables[2]?.textContent).toContain("Sin dato");

    panel.update(
      summarizeLod1Ambito({ type: "FeatureCollection", features: [] }, "noroeste"),
      LOD1_AMBITO_NOROESTE,
    );
    expect(scope?.textContent).toBe("Noroeste (zona piloto): 0 edificios");
    expect(charts?.textContent).toContain("Sin edificios en el ámbito.");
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

describe("cifras de referencia con los datos publicados", () => {
  const dir = resolve(process.cwd(), "public/data/lod1");
  const readJson = <T>(name: string): T =>
    JSON.parse(readFileSync(resolve(dir, name), "utf8")) as T;
  const ambitos =
    parseAmbitosRegistry(readJson("ambitos.json"), "./data/lod1/ambitos.json") ?? [];
  const collection: Lod1Collection = {
    type: "FeatureCollection",
    features: ambitos.flatMap((ambito) =>
      (parseLod1Collection(readJson(`${ambito.id}.geojson`))?.features ?? []).map(
        (feature) => ({
          ...feature,
          properties: { ...feature.properties, ambito: toAmbitoRef(ambito) },
        }),
      ),
    ),
  };
  const sum = (items: ReadonlyArray<{ count: number }>): number =>
    items.reduce((total, item) => total + item.count, 0);

  // Tabla del criterio 2 de la spec `gemelo-ambito-analisis`.
  it.each([
    ["noroeste", 1370, 15981, 1, 9.93, 33.98, 1982, 2, 5, 825, 7, 1287],
    ["santa-cruz", 386, 328, 1, 6.61, 19.96, 1980, 1, 1, 142, 1, 308],
    ["las-quemadas", 442, 1, 0, 8.075, 32.37, 1995, 2, 2, 33, 4, 1],
  ])(
    "reproduce la tabla en %s",
    (
      id,
      edificios,
      inmuebles,
      medianaInmuebles,
      alturaMediana,
      alturaMaxima,
      anio,
      sinAnio,
      usoSinDeclarar,
      calidadBaja,
      excluidos,
      residenciales,
    ) => {
      const summary = summarizeLod1Ambito(collection, id);

      expect(summary.edificios).toBe(edificios);
      expect(summary.dwellingsTotal).toBe(inmuebles);
      expect(summary.dwellingsMedian).toBe(medianaInmuebles);
      expect(summary.heightMedian).toBeCloseTo(alturaMediana, 6);
      expect(summary.heightMax).toBeCloseTo(alturaMaxima, 6);
      expect(Math.round(summary.constructions.medianYear ?? 0)).toBe(anio);
      expect(summary.constructions.missing).toBe(sinAnio);
      expect(summary.uses.find((item) => item.use === "unknown")?.count).toBe(
        usoSinDeclarar,
      );
      expect(summary.lowHeightQuality).toBe(calidadBaja);
      expect(summary.residentialBuildings).toBe(residenciales);
      expect(ambitos.find((item) => item.id === id)?.excluidos).toBe(excluidos);
      expect(sum(summary.uses)).toBe(edificios);
      expect(sum(summary.dwellings) + summary.dwellingsMissing).toBe(edificios);
      expect(sum(summary.constructions.bars) + summary.constructions.missing).toBe(
        edificios,
      );
    },
  );
});
