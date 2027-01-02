/**
 * Reglas del filtro (spec `gemelo-filtros`): cifras contra los GeoJSON publicados,
 * pulsaciones de décadas, valores del enlace y edificios que destaca la capa.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { parseAmbitosRegistry, toAmbitoRef } from "./lod1-ambitos";
import {
  createLod1Layer,
  lod1DwellingScale,
  parseLod1Collection,
  type Lod1Collection,
  type Lod1PolygonFeature,
} from "./viewer-lod1";
import {
  LOD1_SIN_FILTROS,
  cumpleFiltros,
  elegirDecada,
  leerLod1Filtros,
  lod1Decadas,
  lod1TramoDe,
  lod1Tramos,
  pulsarDecada,
  serializarLod1Filtros,
  type Lod1Filtros,
} from "./viewer-lod1-filters";
import { CONSTRUCTION_COLORS, SELECTED_FILL } from "./viewer-lod1-legend";
import { lod1ConstructionColor } from "./viewer-lod1-scale";
import {
  lod1Destacados,
  lod1ResumenContexto,
  summarizeLod1Filtros,
} from "./viewer-lod1-stats";

const leer = (nombre: string): unknown =>
  JSON.parse(readFileSync(resolve(process.cwd(), "public/data/lod1", nombre), "utf8"));

const coleccion: Lod1Collection = {
  type: "FeatureCollection",
  features: (parseAmbitosRegistry(leer("ambitos.json")) ?? []).flatMap((ambito) =>
    (parseLod1Collection(leer(`${ambito.id}.geojson`))?.features ?? []).map(
      (feature) => ({
        ...feature,
        properties: { ...feature.properties, ambito: toAmbitoRef(ambito) },
      }),
    ),
  ),
};
const escala = lod1DwellingScale(coleccion);
const contexto = lod1ResumenContexto(coleccion, escala);
const tramos = lod1Tramos(escala);
const decadas = lod1Decadas(contexto.minYear, contexto.maxYear);

const filtros = (cambios: Partial<Lod1Filtros>): Lod1Filtros => ({
  ...LOD1_SIN_FILTROS,
  ...cambios,
});
const resumir = (ambito: string, cambios: Partial<Lod1Filtros>) =>
  summarizeLod1Filtros(coleccion, ambito, filtros(cambios), contexto);

const RESIDENCIAL_O_COMERCIO = { usos: ["residential", "retail"] as const };

describe("valores de referencia sin zona (criterio 2)", () => {
  it.each<[string, string, Partial<Lod1Filtros>, Array<number>]>([
    // edificios, inmuebles, con inmuebles, altura mediana y máxima, año mediano, sin año
    [
      "Las Quemadas, sin filtros",
      "las-quemadas",
      {},
      [442, 1, 1, 8.075, 32.37, 1995, 2],
    ],
    [
      "Industrial",
      "las-quemadas",
      { usos: ["industrial"] },
      [358, 0, 0, 7.945, 32.37, 1994, 0],
    ],
    [
      "Industrial, 1990–2009",
      "las-quemadas",
      { usos: ["industrial"], decadas: { desde: 1990, hasta: 2000 } },
      [256, 0, 0, 8.2, 18.6, 1996.5, 0],
    ],
    [
      "Noroeste, Residencial o Comercio",
      "noroeste",
      RESIDENCIAL_O_COMERCIO,
      [1302, 15978, 1286, 10, 27.14, 1982, 0],
    ],
    [
      "con 21–319 inmuebles y 2000–2009",
      "noroeste",
      {
        ...RESIDENCIAL_O_COMERCIO,
        tramos: ["21-319"],
        decadas: { desde: 2000, hasta: 2000 },
      },
      [72, 5061, 72, 19.055, 27.14, 2003, 0],
    ],
  ])("%s", (_nombre, ambito, cambios, esperado) => {
    const { todos } = resumir(ambito, cambios);
    const [edificios, inmuebles, conInmuebles, mediana, maxima, anio, sinAnio] =
      esperado;

    expect(todos.edificios).toBe(edificios);
    expect(todos.dwellingsTotal).toBe(inmuebles);
    expect(todos.residentialBuildings).toBe(conInmuebles);
    expect(todos.heightMedian).toBeCloseTo(mediana!, 6);
    expect(todos.heightMax).toBeCloseTo(maxima!, 6);
    expect(todos.constructions.medianYear).toBe(anio);
    expect(todos.constructions.missing).toBe(sinAnio);
  });

  it("cada gráfico aplica todos los filtros menos el suyo (regla 4)", () => {
    const { uso, construccion, todos } = resumir("las-quemadas", {
      usos: ["industrial"],
      decadas: { desde: 1990, hasta: 2000 },
    });

    expect(Object.fromEntries(uso.uses.map((item) => [item.use, item.count]))).toEqual({
      industrial: 256,
      office: 41,
      retail: 17,
      residential: 7,
      public_services: 4,
    });
    expect(
      Object.fromEntries(
        construccion.constructions.bars
          .filter((bar) => bar.count > 0)
          .map((bar) => [bar.decade, bar.count]),
      ),
    ).toEqual({
      1950: 1,
      1960: 1,
      1970: 53,
      1980: 41,
      1990: 153,
      2000: 103,
      2010: 5,
      2020: 1,
    });
    // Las barras suman más que el indicador.
    expect(uso.edificios).toBeGreaterThan(todos.edificios);
  });

  it("colorea los años en siete clases alineadas con las décadas (criterio 8)", () => {
    const clases = Array<number>(7).fill(0);
    let sinDato = 0;
    for (const feature of coleccion.features) {
      const year = feature.properties.construction_year;
      const clase = CONSTRUCTION_COLORS.indexOf(lod1ConstructionColor(year));
      if (clase === -1) sinDato += 1;
      else clases[clase] = clases[clase]! + 1;
    }

    expect(clases).toEqual([249, 336, 311, 216, 398, 553, 130]);
    expect(sinDato).toBe(5);
  });
});

describe("edificios destacados por la capa (criterio 5)", () => {
  it.each<[string, Partial<Lod1Filtros>]>([
    ["noroeste", RESIDENCIAL_O_COMERCIO],
    ["las-quemadas", { usos: ["industrial"] }],
  ])("coinciden con el indicador en %s, contando edificios", (ambito, cambios) => {
    const destacados = lod1Destacados(coleccion, ambito, filtros(cambios), escala);
    const capa = createLod1Layer(coleccion, null, vi.fn(), {
      ambitoId: ambito,
      destacados,
    });
    const partes = capa.props.data as Lod1PolygonFeature[];
    const ancho = capa.props.getLineWidth as unknown as (
      parte: Lod1PolygonFeature,
    ) => number;
    const anchas = partes.filter((parte) => ancho(parte) > 1);
    const ids = new Set(anchas.map((parte) => parte.properties.building_id));

    expect(ids.size).toBe(resumir(ambito, cambios).todos.edificios);
    // Hay huellas de varias partes: contar partes daría otra cifra.
    expect(anchas.length).toBeGreaterThan(ids.size);
    // Los que cumplen se dibujan los últimos.
    expect(partes.slice(-anchas.length)).toEqual(anchas);
  });

  it("atenúa sin color temático, respeta al seleccionado y no rehace la lista", () => {
    const ambito = "las-quemadas";
    const destacados = lod1Destacados(
      coleccion,
      ambito,
      filtros({ usos: ["industrial"] }),
      escala,
    );
    const crear = (selectedId: string | null, colorMode: "use" | "construction") =>
      createLod1Layer(coleccion, selectedId, vi.fn(), {
        ambitoId: ambito,
        destacados,
        colorMode,
        extruded: false,
      });
    const fuera = coleccion.features.filter(
      (feature) =>
        feature.properties.ambito?.id === ambito &&
        !destacados.has(feature.properties.building_id),
    );
    const [descartado, seleccionado] = fuera;
    const capa = crear(seleccionado!.properties.building_id, "use");
    const relleno = capa.props.getFillColor as unknown as (parte: unknown) => number[];

    const gris = relleno(descartado);
    expect(gris[0]).toBe(gris[1]);
    expect(gris[1]).toBe(gris[2]);
    // Más translúcido que cualquier color temático (195 el que menos).
    expect(gris[3]).toBeLessThan(195);
    expect(relleno(seleccionado)).toEqual(SELECTED_FILL);
    // Con la misma lista, deck.gl no vuelve a teselar al seleccionar o cambiar de tema.
    expect(crear(null, "construction").props.data).toBe(capa.props.data);
    expect(crear(null, "use").props.updateTriggers).toEqual({
      getFillColor: expect.stringContaining("filtros:"),
      getLineColor: expect.stringContaining("filtros:"),
      getLineWidth: expect.stringContaining("filtros:"),
    });
  });

  it("sin filtros, la capa no cambia los anchos ni el orden", () => {
    const capa = createLod1Layer(coleccion, null, vi.fn(), { ambitoId: "noroeste" });
    const partes = capa.props.data as Lod1PolygonFeature[];

    expect(capa.props.lineWidthUnits).toBe("meters");
    expect(partes[0]!.properties).toBe(coleccion.features[0]!.properties);
    expect(capa.props.updateTriggers).not.toHaveProperty("getLineWidth");
  });
});

describe("categorías", () => {
  const edificio = {
    use: "residential",
    dwellings: 12 as number | null,
    construction_year: 1999 as number | null,
  };
  const cumple = (cambios: Partial<Lod1Filtros>, propios = {}) =>
    cumpleFiltros({ ...edificio, ...propios }, filtros(cambios), tramos);

  it("suma dentro de un filtro y cruza entre filtros", () => {
    expect(cumple({ usos: ["industrial", "residential"] })).toBe(true);
    expect(cumple({ usos: ["residential"], tramos: ["21-319"] })).toBe(false);
  });

  it("un edificio sin año no cumple ningún filtro de construcción", () => {
    const rango = { decadas: { desde: 1900, hasta: 2020 } };

    expect(cumple(rango)).toBe(true);
    expect(cumple(rango, { construction_year: null })).toBe(false);
    expect(
      cumpleFiltros(
        { ...edificio, construction_year: null },
        filtros(rango),
        tramos,
        "construccion",
      ),
    ).toBe(true);
  });

  it("cuenta el uso no reconocido como sin uso declarado", () => {
    expect(cumple({ usos: ["unknown"] }, { use: "otra-cosa" })).toBe(true);
  });

  it("clasifica los tramos con los cortes del gráfico", () => {
    expect(tramos.map((tramo) => tramo.categoria)).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
      "5-7",
      "8-20",
      "21-319",
    ]);
    expect([0, 1, 5, 7, 8, 20, 21, 319].map((n) => lod1TramoDe(n, tramos))).toEqual([
      "0",
      "1",
      "5-7",
      "5-7",
      "8-20",
      "8-20",
      "21-319",
      "21-319",
    ]);
    expect(lod1TramoDe(null, tramos)).toBeNull();
  });
});

describe("décadas (criterio 3)", () => {
  const rango = { desde: 1970, hasta: 1990 };

  it("aplica las reglas de la pulsación sobre una barra", () => {
    expect(pulsarDecada(null, 1980)).toEqual({ desde: 1980, hasta: 1980 });
    expect(pulsarDecada(rango, 1950)).toEqual({ desde: 1950, hasta: 1990 });
    expect(pulsarDecada(rango, 2000)).toEqual({ desde: 1970, hasta: 2000 });
    expect(pulsarDecada(rango, 1990)).toEqual({ desde: 1990, hasta: 1990 });
    expect(pulsarDecada({ desde: 1980, hasta: 1980 }, 1980)).toBeNull();
  });

  it("aplica las listas «Desde» y «Hasta»", () => {
    const lista = [1960, 1970, 1980, 1990, 2000];

    expect(elegirDecada(null, "desde", 1980, lista)).toEqual({
      desde: 1980,
      hasta: 2000,
    });
    expect(elegirDecada(null, "hasta", 1980, lista)).toEqual({
      desde: 1960,
      hasta: 1980,
    });
    expect(elegirDecada(rango, "desde", 2000, lista)).toEqual({
      desde: 2000,
      hasta: 2000,
    });
    expect(elegirDecada(rango, "hasta", 1960, lista)).toEqual({
      desde: 1960,
      hasta: 1960,
    });
    expect(elegirDecada(rango, "desde", null, lista)).toBeNull();
    expect(elegirDecada(rango, "hasta", null, lista)).toBeNull();
  });
});

describe("filtros en el enlace (criterio 11)", () => {
  const opciones = { tramos, decadas };

  it("ida y vuelta en orden estable", () => {
    const marcados = filtros({
      usos: ["retail", "residential"],
      tramos: ["21-319", "0"],
      decadas: { desde: 1990, hasta: 2000 },
    });
    const texto = serializarLod1Filtros(marcados, tramos);

    expect(texto).toEqual({
      uso: "residential,retail",
      inmuebles: "0,21-319",
      construccion: "1990-2009",
    });
    const leido = leerLod1Filtros(texto, opciones);
    expect(leido.invalidos).toEqual([]);
    expect(serializarLod1Filtros(leido.filtros, tramos)).toEqual(texto);
    expect(serializarLod1Filtros(LOD1_SIN_FILTROS, tramos)).toEqual({});
  });

  it("deduplica los repetidos", () => {
    const { filtros: leidos } = leerLod1Filtros(
      { uso: "retail,retail", inmuebles: "1,1" },
      opciones,
    );

    expect(leidos).toMatchObject({ usos: ["retail"], tramos: ["1"] });
  });

  it.each([
    ["uso", ""],
    ["uso", "industrial,no-existe"],
    ["uso", "toString"],
    ["uso", "industrial,"],
    ["inmuebles", ""],
    ["inmuebles", "8-21"],
    ["inmuebles", "1,sin-dato"],
    ["construccion", ""],
    ["construccion", "1995-2009"],
    ["construccion", "1990-2005"],
    ["construccion", "2000-1999"],
    ["construccion", "1890-1909"],
    ["construccion", "2020-2039"],
    ["construccion", "1990"],
  ] as const)("ignora entero %s=«%s»", (clave, valor) => {
    const resto = clave === "uso" ? { inmuebles: "1" } : { uso: "retail" };
    const leido = leerLod1Filtros({ ...resto, [clave]: valor }, opciones);

    expect(leido.invalidos).toEqual([clave]);
    expect(serializarLod1Filtros(leido.filtros, tramos)).toEqual(resto);
  });
});
