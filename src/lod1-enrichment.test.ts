import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  aggregateBuilding,
  assignBarrio,
  buildAddressSummary,
  comparePortals,
  countPortalsWithoutBarrio,
  enrichCollection,
  formatAddressText,
  indexPortals,
  parseBarrios,
  parseBarriosDetailed,
  summarizeEnrichment,
  type BarrioArea,
  type Lod1Portal,
  type PortalRecord,
} from "./lod1-enrichment";

type Props = Record<string, unknown>;

function portalFeature(
  parcel: unknown,
  coordinates: unknown = [0.5, 0.5],
  props: Props = {},
): unknown {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates },
    properties: {
      refcatparc: parcel,
      nom_tip_vi: "CALLE",
      nom_via: "UNO",
      etiqueta: "1",
      num_por_de: 1,
      ext_desde: null,
      portal: null,
      bloque: null,
      txt_app: null,
      cod_postal: "14001",
      seccion_ce: "01001",
      nom_nucleo: "Córdoba",
      fecha_real: "2000-01-01",
      id_vial: 10,
      ...props,
    },
  };
}

function collection(features: unknown[]): unknown {
  return { type: "FeatureCollection", features };
}

function square(x0: number, y0: number, x1: number, y1: number): number[][] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
    [x0, y0],
  ];
}

function barrioFeature(
  id: unknown,
  nombre: unknown,
  distrito: unknown,
  geometry: unknown,
): unknown {
  return {
    type: "Feature",
    geometry,
    properties: { id, nombre, distrito },
  };
}

function polygon(...rings: number[][][]): unknown {
  return { type: "Polygon", coordinates: rings };
}

function barrios(features: unknown[]): BarrioArea[] {
  return parseBarrios(collection(features));
}

const SIMPLE_BARRIOS = (): BarrioArea[] =>
  barrios([
    barrioFeature(2, "Beta", "Este", polygon(square(1, 0, 2, 1))),
    barrioFeature(1, "Alfa", "Este", polygon(square(0, 0, 1, 1))),
    barrioFeature(3, "Gamma", "Oeste", polygon(square(5, 5, 6, 6))),
  ]);

function recordsOf(...features: unknown[]): PortalRecord[] {
  const result = indexPortals(collection(features), new Set(["P"]));
  return [...(result.byParcel.get("P") ?? [])];
}

function portal(overrides: Partial<Lod1Portal> = {}): Lod1Portal {
  return {
    nom_tip_vi: "CALLE",
    nom_via: "UNO",
    etiqueta: null,
    num_por_de: 1,
    ext_desde: null,
    portal: null,
    bloque: null,
    txt_app: null,
    cod_postal: null,
    seccion_ce: null,
    nom_nucleo: null,
    fecha_real: null,
    id_vial: 10,
    ...overrides,
  };
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }
  return value;
}

describe("indexPortals", () => {
  it("une solo por clave exacta de refcatparc y descarta el resto", () => {
    const result = indexPortals(
      collection([
        portalFeature("P", [0.5, 0.5], { num_por_de: 1 }),
        portalFeature("P", [0.5, 0.5], { num_por_de: 3 }),
        portalFeature("p", [0.5, 0.5]),
        portalFeature(" P", [0.5, 0.5]),
        portalFeature("OTRA", [0.5, 0.5]),
      ]),
      new Set(["P", "Q"]),
    );

    expect([...result.byParcel.keys()]).toEqual(["P"]);
    expect(result.byParcel.get("P")).toHaveLength(2);
    expect(result.scanned).toBe(5);
    expect(result.linked).toBe(2);
    expect(result.withoutParcel).toBe(0);
  });

  it("ignora los portales sin refcatparc o con un tipo inesperado", () => {
    const result = indexPortals(
      collection([
        portalFeature(null),
        portalFeature(undefined),
        portalFeature(""),
        portalFeature(14_000_000),
        portalFeature("P"),
        null,
        "texto",
        { type: "Feature", geometry: null },
      ]),
      new Set(["P"]),
    );

    expect(result.linked).toBe(1);
    expect(result.withoutParcel).toBe(7);
    expect(result.scanned).toBe(8);
  });

  it("conserva los 13 atributos y degrada a null los de tipo inesperado", () => {
    const [record] = recordsOf(
      portalFeature("P", [0.5, 0.5], {
        num_por_de: "4",
        id_vial: Number.NaN,
        cod_postal: 14001,
        portal: "2",
        bloque: "B",
        txt_app: "Local",
        ext_desde: "A",
        etiqueta: "4-A",
        nom_via: undefined,
        extra: "no se copia",
      }),
    );

    expect(Object.keys(record?.portal ?? {})).toHaveLength(13);
    expect(record?.portal).toEqual({
      nom_tip_vi: "CALLE",
      nom_via: null,
      etiqueta: "4-A",
      num_por_de: null,
      ext_desde: "A",
      portal: "2",
      bloque: "B",
      txt_app: "Local",
      cod_postal: null,
      seccion_ce: "01001",
      nom_nucleo: "Córdoba",
      fecha_real: "2000-01-01",
      id_vial: null,
    });
  });

  it("mantiene el portal vinculado aunque su geometría sea inválida", () => {
    const result = indexPortals(
      collection([
        portalFeature("P", [Number.NaN, 1]),
        portalFeature("P", "no"),
        portalFeature("P", [1]),
        {
          type: "Feature",
          geometry: { type: "LineString", coordinates: [] },
          properties: { refcatparc: "P" },
        },
      ]),
      new Set(["P"]),
    );

    expect(result.byParcel.get("P")?.map((record) => record.point)).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it("lanza si el GeoJSON no es una colección de entidades", () => {
    expect(() => indexPortals(null, new Set())).toThrow();
    expect(() => indexPortals({ type: "Feature" }, new Set())).toThrow();
    expect(() =>
      indexPortals({ type: "FeatureCollection", features: {} }, new Set()),
    ).toThrow();
    expect(() => indexPortals("{", new Set())).toThrow();
  });
});

describe("parseBarrios", () => {
  it("ordena por id, admite Polygon y MultiPolygon y calcula el bbox", () => {
    const areas = barrios([
      barrioFeature(9, "Multi", "Norte", {
        type: "MultiPolygon",
        coordinates: [[square(0, 0, 1, 1)], [square(10, 10, 12, 13)]],
      }),
      barrioFeature(4, "Simple", null, polygon(square(2, 2, 3, 3))),
    ]);

    expect(areas.map((area) => area.id)).toEqual([4, 9]);
    expect(areas[1]?.bbox).toEqual([0, 0, 12, 13]);
    expect(areas[0]?.distrito).toBeNull();
  });

  it("cuenta los elementos descartados sin cambiar cuáles se descartan", () => {
    const { areas, discarded } = parseBarriosDetailed(
      collection([
        barrioFeature(1, "Bueno", "X", polygon(square(0, 0, 1, 1))),
        barrioFeature(2, "Anillo roto", "X", polygon(square(0, 0, 1, 1), [[0, 0]])),
        barrioFeature(3, "", "X", polygon(square(0, 0, 1, 1))),
        barrioFeature(4, "Sin geometría", "X", null),
      ]),
    );
    expect(areas.map((area) => area.nombre)).toEqual(["Bueno"]);
    expect(discarded).toBe(3);
    expect(
      parseBarriosDetailed(
        collection([barrioFeature(1, "A", null, polygon(square(0, 0, 1, 1)))]),
      ).discarded,
    ).toBe(0);
  });

  it("ignora las entidades inválidas y exige al menos un barrio válido", () => {
    const areas = barrios([
      barrioFeature(1, "", "X", polygon(square(0, 0, 1, 1))),
      barrioFeature(2, 5, "X", polygon(square(0, 0, 1, 1))),
      barrioFeature(3, "Sin geometría", "X", null),
      barrioFeature(4, "Anillo corto", "X", polygon([[0, 0]])),
      barrioFeature(
        5,
        "NaN",
        "X",
        polygon([
          [0, 0],
          [1, 0],
          [1, Number.NaN],
          [0, 0],
        ]),
      ),
      barrioFeature(6, "Punto", "X", { type: "Point", coordinates: [0, 0] }),
      barrioFeature(7, "Válido", 12, polygon(square(0, 0, 1, 1))),
      null,
    ]);

    expect(areas.map((area) => area.nombre)).toEqual(["Válido"]);
    expect(areas[0]?.distrito).toBeNull();
    expect(() => barrios([null])).toThrow();
    expect(() => parseBarrios({ type: "Feature" })).toThrow();
    expect(() => parseBarrios([])).toThrow();
  });
});

describe("assignBarrio", () => {
  it("asigna el barrio que contiene el punto y null fuera de todos", () => {
    const areas = SIMPLE_BARRIOS();

    expect(assignBarrio([0.5, 0.5], areas)?.nombre).toBe("Alfa");
    expect(assignBarrio([1.5, 0.5], areas)?.nombre).toBe("Beta");
    expect(assignBarrio([5.5, 5.5], areas)?.nombre).toBe("Gamma");
    expect(assignBarrio([3, 3], areas)).toBeNull();
    expect(assignBarrio([0.5, 2], areas)).toBeNull();
  });

  it("devuelve null para puntos ausentes o no finitos", () => {
    const areas = SIMPLE_BARRIOS();

    expect(assignBarrio(null, areas)).toBeNull();
    expect(assignBarrio([Number.NaN, 0.5], areas)).toBeNull();
    expect(assignBarrio([0.5, Number.POSITIVE_INFINITY], areas)).toBeNull();
    expect(assignBarrio([0.5, 0.5], [])).toBeNull();
  });

  it("respeta los huecos: un punto en el hueco queda fuera", () => {
    const areas = barrios([
      barrioFeature(
        1,
        "Anillo",
        "X",
        polygon(square(0, 0, 10, 10), square(4, 4, 6, 6)),
      ),
    ]);

    expect(assignBarrio([1, 1], areas)?.nombre).toBe("Anillo");
    expect(assignBarrio([5, 5], areas)).toBeNull();
    expect(assignBarrio([5, 9], areas)?.nombre).toBe("Anillo");
  });

  it("un punto sobre el borde de un hueco pertenece al polígono", () => {
    const areas = barrios([
      barrioFeature(
        1,
        "Anillo",
        "X",
        polygon(square(0, 0, 10, 10), square(4, 4, 6, 6)),
      ),
    ]);

    expect(assignBarrio([4, 5], areas)?.nombre).toBe("Anillo");
    expect(assignBarrio([6, 6], areas)?.nombre).toBe("Anillo");
  });

  it("soporta MultiPolygon y su bbox no oculta partes alejadas", () => {
    const areas = barrios([
      barrioFeature(1, "Islas", "X", {
        type: "MultiPolygon",
        coordinates: [
          [square(0, 0, 1, 1)],
          [square(10, 10, 12, 12), square(10.5, 10.5, 11, 11)],
        ],
      }),
    ]);

    expect(assignBarrio([0.5, 0.5], areas)?.nombre).toBe("Islas");
    expect(assignBarrio([11.5, 11.5], areas)?.nombre).toBe("Islas");
    expect(assignBarrio([10.7, 10.7], areas)).toBeNull();
    expect(assignBarrio([5, 5], areas)).toBeNull();
  });

  it("asigna un punto sobre el borde compartido al polígono de menor id", () => {
    const areas = SIMPLE_BARRIOS();

    expect(assignBarrio([1, 0.5], areas)?.nombre).toBe("Alfa");
    expect(assignBarrio([1, 0], areas)?.nombre).toBe("Alfa");
    expect(assignBarrio([2, 1], areas)?.nombre).toBe("Beta");
    // El orden de entrada no condiciona el resultado.
    const reversed = barrios([
      barrioFeature(1, "Alfa", "Este", polygon(square(0, 0, 1, 1))),
      barrioFeature(2, "Beta", "Este", polygon(square(1, 0, 2, 1))),
    ]);
    expect(assignBarrio([1, 0.5], reversed)?.nombre).toBe("Alfa");
  });

  it("funciona con polígonos no convexos", () => {
    const areas = barrios([
      barrioFeature(
        1,
        "Ele",
        "X",
        polygon([
          [0, 0],
          [4, 0],
          [4, 1],
          [1, 1],
          [1, 4],
          [0, 4],
          [0, 0],
        ]),
      ),
    ]);

    expect(assignBarrio([0.5, 3], areas)?.nombre).toBe("Ele");
    expect(assignBarrio([3, 0.5], areas)?.nombre).toBe("Ele");
    expect(assignBarrio([3, 3], areas)).toBeNull();
  });
});

describe("comparePortals y buildAddressSummary", () => {
  it("ordena por id_vial, num_por_de, ext_desde, portal y bloque con nulos al final", () => {
    const ordered = [
      portal({ id_vial: 1, num_por_de: 2 }),
      portal({ id_vial: 1, num_por_de: 10, ext_desde: "A" }),
      portal({ id_vial: 1, num_por_de: 10, ext_desde: "B" }),
      portal({ id_vial: 1, num_por_de: 10, ext_desde: null, portal: "1" }),
      portal({ id_vial: 1, num_por_de: 10, ext_desde: null, portal: "2", bloque: "1" }),
      portal({ id_vial: 1, num_por_de: 10, ext_desde: null, portal: "2", bloque: "2" }),
      portal({
        id_vial: 1,
        num_por_de: 10,
        ext_desde: null,
        portal: "2",
        bloque: null,
      }),
      portal({ id_vial: 1, num_por_de: null }),
      portal({ id_vial: 2, num_por_de: 0 }),
      portal({ id_vial: null, num_por_de: 1 }),
    ];
    expect([...ordered].reverse().sort(comparePortals)).toEqual(ordered);
  });

  it("resume vías con rango, S/N y desbordamiento (+N)", () => {
    expect(buildAddressSummary([])).toBeNull();
    expect(buildAddressSummary([portal({ num_por_de: 4 })])).toBe("CALLE UNO 4");
    expect(
      buildAddressSummary([portal({ num_por_de: 2 }), portal({ num_por_de: 10 })]),
    ).toBe("CALLE UNO 2–10");
    expect(buildAddressSummary([portal({ num_por_de: 0 })])).toBe("CALLE UNO S/N");
    expect(buildAddressSummary([portal({ num_por_de: null })])).toBe("CALLE UNO S/N");
    expect(
      buildAddressSummary([portal({ num_por_de: 0 }), portal({ num_por_de: 3 })]),
    ).toBe("CALLE UNO 3");
    expect(
      buildAddressSummary(
        ["A", "B", "C", "D", "E"].map((nom_via, id_vial) =>
          portal({ nom_via, id_vial, num_por_de: 1 }),
        ),
      ),
    ).toBe("CALLE A 1; CALLE B 1; CALLE C 1 (+2)");
    expect(buildAddressSummary([portal({ nom_tip_vi: null, nom_via: null })])).toBe(
      "Vía sin nombre 1",
    );
    expect(buildAddressSummary([portal({ nom_tip_vi: null, nom_via: "X" })])).toBe(
      "X 1",
    );
  });
});

describe("aggregateBuilding", () => {
  it("devuelve una ficha vacía para un edificio sin portales", () => {
    const result = aggregateBuilding([], SIMPLE_BARRIOS());

    expect(result).toEqual({
      portales: [],
      n_portales: 0,
      direccion_resumen: null,
      barrio: null,
      distrito: null,
      barrio_multiple: false,
      barrios: [],
      distritos: [],
    });
  });

  it("deriva barrio y distrito de un único barrio", () => {
    const result = aggregateBuilding(
      recordsOf(portalFeature("P", [0.2, 0.2]), portalFeature("P", [0.8, 0.8])),
      SIMPLE_BARRIOS(),
    );

    expect(result.n_portales).toBe(2);
    expect(result.barrio).toBe("Alfa");
    expect(result.distrito).toBe("Este");
    expect(result.barrio_multiple).toBe(false);
    expect(result.barrios).toEqual(["Alfa"]);
    expect(result.distritos).toEqual(["Este"]);
  });

  it("con varios barrios toma el más frecuente y marca barrio_multiple", () => {
    const result = aggregateBuilding(
      recordsOf(
        portalFeature("P", [1.2, 0.5]),
        portalFeature("P", [1.4, 0.5]),
        portalFeature("P", [0.5, 0.5]),
      ),
      SIMPLE_BARRIOS(),
    );

    expect(result.barrio).toBe("Beta");
    expect(result.barrio_multiple).toBe(true);
    expect(result.barrios).toEqual(["Alfa", "Beta"]);
    expect(result.distrito).toBe("Este");
    expect(result.distritos).toEqual(["Este"]);
  });

  it("en caso de empate elige el barrio por orden alfabético", () => {
    const result = aggregateBuilding(
      recordsOf(portalFeature("P", [1.5, 0.5]), portalFeature("P", [0.5, 0.5])),
      SIMPLE_BARRIOS(),
    );

    expect(result.barrio).toBe("Alfa");
    expect(result.barrios).toEqual(["Alfa", "Beta"]);
  });

  it("calcula el distrito más frecuente de forma independiente del barrio", () => {
    const result = aggregateBuilding(
      recordsOf(
        portalFeature("P", [0.5, 0.5]),
        portalFeature("P", [1.5, 0.5]),
        portalFeature("P", [5.5, 5.5]),
        portalFeature("P", [5.6, 5.6]),
      ),
      SIMPLE_BARRIOS(),
    );

    expect(result.distritos).toEqual(["Este", "Oeste"]);
    // Distrito en empate (2 y 2): alfabético; barrio: Gamma (2 portales).
    expect(result.distrito).toBe("Este");
    expect(result.barrio).toBe("Gamma");
    expect(result.barrios).toEqual(["Alfa", "Beta", "Gamma"]);
  });

  it("deja barrio y distrito en null si ningún portal cae en un barrio, sin inferirlo", () => {
    const result = aggregateBuilding(
      recordsOf(portalFeature("P", [9, 9]), portalFeature("P", ["x", "y"])),
      SIMPLE_BARRIOS(),
    );

    expect(result.n_portales).toBe(2);
    expect(result.barrio).toBeNull();
    expect(result.distrito).toBeNull();
    expect(result.barrio_multiple).toBe(false);
    expect(result.barrios).toEqual([]);
    expect(result.direccion_resumen).toBe("CALLE UNO 1");
  });

  it("ignora los portales sin barrio al contar frecuencias", () => {
    const result = aggregateBuilding(
      recordsOf(
        portalFeature("P", [9, 9]),
        portalFeature("P", [9, 9]),
        portalFeature("P", [1.5, 0.5]),
      ),
      SIMPLE_BARRIOS(),
    );

    expect(result.barrio).toBe("Beta");
    expect(result.barrio_multiple).toBe(false);
  });

  it("ordena la lista de portales de forma estable y no muta los registros", () => {
    const records = recordsOf(
      portalFeature("P", [0.5, 0.5], { id_vial: 2, num_por_de: 1, etiqueta: "b" }),
      portalFeature("P", [0.5, 0.5], { id_vial: 1, num_por_de: 5, etiqueta: "c" }),
      portalFeature("P", [0.5, 0.5], { id_vial: 1, num_por_de: 5, etiqueta: "d" }),
      portalFeature("P", [0.5, 0.5], { id_vial: 1, num_por_de: 3, etiqueta: "a" }),
    );
    const before = JSON.stringify(records);

    const result = aggregateBuilding(records, SIMPLE_BARRIOS());

    expect(result.portales.map((item) => item.etiqueta)).toEqual(["a", "c", "d", "b"]);
    expect(JSON.stringify(records)).toBe(before);
    expect(result.portales[0]).not.toBe(records[3]?.portal);
  });
});

describe("enrichCollection", () => {
  const features = [
    {
      type: "Feature",
      geometry: { type: "Polygon" },
      properties: { building_id: "P" },
    },
    {
      type: "Feature",
      geometry: { type: "Polygon" },
      properties: { building_id: "Q" },
    },
  ] as const;

  it("enriquece los edificios con portal y deja vacíos los demás", () => {
    const { byParcel } = indexPortals(
      collection([portalFeature("P", [1.5, 0.5]), portalFeature("OTRA")]),
      new Set(["P", "Q"]),
    );

    const enriched = enrichCollection(features, byParcel, SIMPLE_BARRIOS());

    expect(enriched[0]?.properties.n_portales).toBe(1);
    expect(enriched[0]?.properties.barrio).toBe("Beta");
    expect(enriched[1]?.properties.n_portales).toBe(0);
    expect(enriched[1]?.properties.barrio).toBeNull();
    expect(enriched[1]?.properties.direccion_resumen).toBeNull();
    expect(
      summarizeEnrichment(enriched.map(({ properties }) => ({ properties }))),
    ).toEqual({
      buildings: 2,
      enriched: 1,
      withoutPortal: 1,
      portals: 1,
      multipleBarrio: 0,
      multipleDistrito: 0,
    });
    expect(countPortalsWithoutBarrio(byParcel, SIMPLE_BARRIOS())).toBe(0);
  });

  it("no muta la entrada ni comparte propiedades con la salida", () => {
    const { byParcel } = indexPortals(
      collection([portalFeature("P", [0.5, 0.5])]),
      new Set(["P"]),
    );
    const input = deepFreeze(structuredClone(features)) as typeof features;
    const frozenIndex = deepFreeze(byParcel);
    const frozenBarrios = deepFreeze(SIMPLE_BARRIOS());

    const enriched = enrichCollection(input, frozenIndex, frozenBarrios);

    expect(input[0].properties).toEqual({ building_id: "P" });
    expect(enriched[0]?.properties).not.toBe(input[0].properties);
    expect(enriched[0]?.geometry).toBe(input[0].geometry);
    expect(enriched).toHaveLength(2);
  });

  it("es idempotente ante una nueva unión sobre los mismos datos", () => {
    const { byParcel } = indexPortals(
      collection([portalFeature("P", [0.5, 0.5])]),
      new Set(["P"]),
    );

    const first = enrichCollection(features, byParcel, SIMPLE_BARRIOS());
    const second = enrichCollection(first, byParcel, SIMPLE_BARRIOS());

    expect(second.map((item) => item.properties)).toEqual(
      first.map((item) => item.properties),
    );
  });
});

describe("formatAddressText", () => {
  it("pasa a mayúscula inicial y respeta partículas, números y S/N", () => {
    expect(formatAddressText("CALLE CRUCERO BALEARES S/N")).toBe(
      "Calle Crucero Baleares S/N",
    );
    expect(formatAddressText("AVENIDA MEDITERRANEO (DEL) 2–10")).toBe(
      "Avenida Mediterraneo (del) 2–10",
    );
    expect(formatAddressText("CALLE ANTONIO DE LA TORRE Y DEL CERRO 4")).toBe(
      "Calle Antonio de la Torre y del Cerro 4",
    );
    expect(formatAddressText("CALLE ALFONSO XIII 3; PLAZA ÁNGEL (LOS) 1 (+2)")).toBe(
      "Calle Alfonso XIII 3; Plaza Ángel (los) 1 (+2)",
    );
  });

  it("capitaliza una partícula al inicio y tras cada vía", () => {
    expect(formatAddressText("DE LA PAZ 1; EL CID 2")).toBe("De la Paz 1; El Cid 2");
  });

  it("deja intactos los textos sin letras y no falla con vacíos", () => {
    expect(formatAddressText("")).toBe("");
    expect(formatAddressText("12–14")).toBe("12–14");
  });
});

type FixtureBuilding = {
  n_portales: number;
  barrio: string | null;
  distrito: string | null;
  barrio_multiple: boolean;
  barrios: string[];
  distritos: string[];
  direccion_resumen: string | null;
};

type FixtureExpected = {
  summary: {
    buildings: number;
    enriched: number;
    without_portal: number;
    portals_linked: number;
    portals_without_barrio: number;
    multiple_barrio: number;
    multiple_distrito: number;
  };
  buildings: Record<string, FixtureBuilding>;
};

describe("comparación con el cálculo de referencia (geopandas)", () => {
  const dir = resolve(process.cwd(), "data-pipeline/tests/fixtures/lod1-enrichment");
  const read = (name: string): unknown =>
    JSON.parse(readFileSync(resolve(dir, name), "utf8")) as unknown;
  const expected = read("resultado-esperado.json") as FixtureExpected;
  const edificios = read("lod1-edificios.geojson") as {
    features: { properties: { building_id: string } }[];
  };

  it("coincide edificio a edificio con el resultado esperado del fixture", () => {
    const features = edificios.features;
    const ids = new Set(features.map((feature) => feature.properties.building_id));
    const { byParcel, linked } = indexPortals(
      read("portalpk-subconjunto.geojson"),
      ids,
    );
    const areas = parseBarrios(read("barrios-subconjunto.geojson"));

    const enriched = enrichCollection(features, byParcel, areas);

    expect(enriched).toHaveLength(Object.keys(expected.buildings).length);
    for (const feature of enriched) {
      const id = feature.properties.building_id;
      const want = expected.buildings[id];
      const got = feature.properties;
      expect(want, id).toBeDefined();
      expect(
        {
          n_portales: got.n_portales,
          barrio: got.barrio,
          distrito: got.distrito,
          barrio_multiple: got.barrio_multiple,
          barrios: got.barrios,
          distritos: got.distritos,
          direccion_resumen: got.direccion_resumen,
        },
        id,
      ).toEqual(want);
    }

    const summary = summarizeEnrichment(enriched);
    expect(summary.buildings).toBe(expected.summary.buildings);
    expect(summary.enriched).toBe(expected.summary.enriched);
    expect(summary.withoutPortal).toBe(expected.summary.without_portal);
    expect(summary.multipleBarrio).toBe(expected.summary.multiple_barrio);
    expect(summary.multipleDistrito).toBe(expected.summary.multiple_distrito);
    expect(linked).toBe(expected.summary.portals_linked);
    expect(countPortalsWithoutBarrio(byParcel, areas)).toBe(
      expected.summary.portals_without_barrio,
    );
  });

  it("el fixture cubre los casos relevantes", () => {
    const values = Object.values(expected.buildings);

    expect(values.filter((item) => item.barrio_multiple)).toHaveLength(2);
    expect(values.filter((item) => item.n_portales === 0).length).toBeGreaterThan(0);
    expect(values.some((item) => item.direccion_resumen?.includes("(+"))).toBe(true);
    expect(values.some((item) => item.direccion_resumen?.includes("S/N"))).toBe(true);
  });
});
