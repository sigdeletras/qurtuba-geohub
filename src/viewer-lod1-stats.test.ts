import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { crearEstadoVisor } from "./viewer-capabilities";
import { renderViewerLayout } from "./viewer";
import {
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
  createLod1Dashboard,
  lod1FeatureCenter,
  lod1PointInBounds,
  resumirCalidadLod1Ambito,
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
  return summarizeLod1Ambito(sampleCollection(), "noroeste", {
    dwellingScale: DWELLING_SCALE,
    constructionScale: CONSTRUCTION_SCALE,
  });
}

function sampleCollection(): Lod1Collection {
  return {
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
}

function montarDashboard() {
  const root = document.createElement("div");
  renderViewerLayout(
    root,
    crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    GEMELO,
  );
  const onThemeChange = vi.fn();
  const dashboard = createLod1Dashboard(root, { onThemeChange });
  const chart = (tema: string): HTMLElement =>
    root.querySelector<HTMLElement>(`.gemelo-chart[data-tema="${tema}"]`)!;
  return { root, dashboard, chart, onThemeChange };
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

  it("muestra una barra por década, el sin dato y una tabla accesible", () => {
    const { dashboard, chart } = montarDashboard();
    const collection = decadeCollection();
    dashboard.update(
      summarizeLod1Ambito(collection, "noroeste"),
      LOD1_AMBITO_NOROESTE,
      resumirCalidadLod1Ambito(collection, "noroeste"),
    );

    const section = chart("construction");
    expect(section.querySelector("h3")?.textContent).toBe("Década de construcción");
    expect(section.querySelector(".gemelo-chart-meta")?.textContent).toBe(
      "Fecha de construcción entre 1900 y 2026 · mediana 1972",
    );
    expect(section.textContent).toContain(
      "Catastro informa solo el año de construcción.",
    );
    const bars = section.querySelectorAll<HTMLElement>(".gemelo-bar");
    expect(bars).toHaveLength(14);
    expect(bars[6]?.dataset).toMatchObject({ categoria: "1960", edificios: "2" });
    expect(bars[13]?.dataset).toMatchObject({
      categoria: "sin-dato",
      edificios: "1",
    });
    const table = section.querySelector("details table");
    expect(table?.querySelectorAll("tbody tr")).toHaveLength(14);
    expect(table?.textContent).toContain("1960–1969");
    expect(section.querySelector("details summary")?.textContent).toBe(
      "Ver datos en tabla",
    );
  });
});

describe("indicadores y gráficos del Gemelo", () => {
  it("solo se renderizan en el Gemelo, sin panel plegable y con su advertencia", () => {
    const { root } = montarDashboard();

    expect(root.querySelector("#gemelo-indicadores")).not.toBeNull();
    expect(root.querySelectorAll(".gemelo-chart")).toHaveLength(3);
    expect(root.querySelector(".gemelo-calidad")?.textContent).toContain(
      "No es una estadística oficial",
    );
    expect(root.querySelector("#lod1-stats-toggle")).toBeNull();
    expect(root.querySelector("#lod1-panel-toggle")).toBeNull();
  });

  it("muestra la calidad del ámbito y omite los excluidos si no constan", () => {
    const { root, dashboard } = montarDashboard();
    const calidad = resumirCalidadLod1Ambito(sampleCollection(), "noroeste");
    const lista = () => root.querySelector("#gemelo-calidad-lista")?.textContent ?? "";

    dashboard.update(sampleSummary(), LOD1_AMBITO_NOROESTE, calidad);
    expect(lista()).toContain("Edificios publicados: 3.");
    expect(lista()).toContain("Excluidos por falta de altimetría: 7.");
    expect(lista()).toContain("Con altura de calidad «baja»: 3 (100 %).");
    expect(lista()).toContain("Sin año de construcción: 1.");
    expect(lista()).toContain("Sin uso declarado: 0.");
    expect(lista()).toContain("no es el límite oficial del distrito");
    expect(root.querySelector('[data-kpi="inmuebles"]')?.textContent).toContain(
      "1 de 3 edificios tiene inmuebles residenciales",
    );

    const sinDato: Lod1Ambito = {
      ...LOD1_AMBITO_NOROESTE,
      id: "santa-cruz",
      nombre: "Santa Cruz",
      fuente: "DERA T07_07_NucleosUrbanos_pol",
    };
    delete sinDato.excluidos;
    dashboard.update(sampleSummary(), sinDato, calidad);
    expect(lista()).not.toContain("Excluidos");
    expect(lista()).not.toContain("límite oficial");
  });

  it("carga sin ceros, actualiza, informa del fallo y del ámbito vacío", () => {
    const { root, dashboard, chart } = montarDashboard();
    const kpis = root.querySelector<HTMLElement>("#gemelo-kpis")!;
    const detalles = () =>
      Array.from(root.querySelectorAll<HTMLElement>(".gemelo-datos"));

    expect(kpis.textContent).toBe("Cargando datos de la capa LOD1…");
    expect(root.querySelector(".gemelo-graficos")?.textContent).not.toContain("0 ");
    expect(detalles().every((item) => item.hidden)).toBe(true);

    dashboard.update(
      sampleSummary(),
      LOD1_AMBITO_NOROESTE,
      resumirCalidadLod1Ambito(sampleCollection(), "noroeste"),
    );
    const cards = Array.from(kpis.querySelectorAll(".gemelo-kpi"), (card) =>
      Array.from(card.querySelectorAll("dt, strong, span"), (n) => n.textContent),
    );
    expect(cards).toEqual([
      ["Edificios", "3", "Publicados en el ámbito"],
      [
        "Inmuebles residenciales",
        "4",
        "1 de 3 edificios tiene inmuebles residenciales",
      ],
      ["Altura mediana", "8 m", "Máxima: 12 m"],
      ["Año mediano de construcción", "2007", "1 edificio sin año"],
    ]);
    const usos = chart("use").querySelectorAll<HTMLElement>(".gemelo-bar");
    expect(usos).toHaveLength(3);
    expect(usos[0]?.textContent).toBe("Comercio1");
    expect(
      usos[0]
        ?.querySelector<HTMLElement>(".gemelo-bar-fill")
        ?.style.getPropertyValue("--bar-color"),
    ).toContain("rgba(198, 118, 58");
    const tablas = Array.from(root.querySelectorAll(".gemelo-datos table"));
    expect(tablas.map((table) => table.querySelector("caption")?.textContent)).toEqual([
      "Edificios por uso prioritario",
      "Edificios e inmuebles por tramo de inmuebles residenciales",
      "Edificios por década de construcción",
    ]);
    expect(tablas[1]?.querySelectorAll("tbody tr")).toHaveLength(9);
    expect(tablas[1]?.textContent).toContain("Sin dato");
    expect(tablas[2]?.textContent).toContain("2000–2009");
    expect(detalles().every((item) => !item.hidden)).toBe(true);

    const reintentar = vi.fn();
    dashboard.setError("No se pudieron cargar los datos.", reintentar);
    expect(kpis.textContent).toContain("No se pudieron cargar los datos.");
    expect(kpis.querySelector(".gemelo-kpi")).toBeNull();
    expect(chart("use").textContent).toContain("Datos no disponibles.");
    kpis.querySelector("button")?.click();
    expect(reintentar).toHaveBeenCalledTimes(1);

    const vacia: Lod1Collection = { type: "FeatureCollection", features: [] };
    dashboard.update(
      summarizeLod1Ambito(vacia, "noroeste"),
      LOD1_AMBITO_NOROESTE,
      resumirCalidadLod1Ambito(vacia, "noroeste"),
    );
    expect(chart("use").textContent).toContain("Sin edificios en el ámbito.");
    expect(root.querySelector(".gemelo-datos table")).toBeNull();
    expect(detalles().every((item) => item.hidden)).toBe(true);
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
