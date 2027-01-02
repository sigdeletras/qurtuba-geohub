import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { enrichCollection } from "./lod1-enrichment";
import { getFichaAplicacion } from "./fichas-aplicaciones";
import {
  LOD1_AMBITO_NOROESTE,
  formatAmbito,
  parseAmbitosRegistry,
} from "./lod1-ambitos";
import {
  describeLod1Building,
  formatLod1Attributes,
  loadLod1Ambitos,
  parseLod1Collection,
} from "./viewer-lod1";

const REGISTRY_URL = "./data/lod1/ambitos.json";

function entry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "a",
    nombre: "Ámbito A",
    tipo: "nucleo-secundario",
    fuente: "DERA",
    geojson: "a.geojson",
    manifest: "a.manifest.json",
    bbox: [-4.7, 37.7, -4.6, 37.8],
    edificios: 1,
    ...overrides,
  };
}

function building(id: string): Record<string, unknown> {
  return {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [-4.7, 37.7],
          [-4.69, 37.7],
          [-4.69, 37.71],
          [-4.7, 37.7],
        ],
      ],
    },
    properties: {
      building_id: id,
      gml_id: `gml-${id}`,
      use: "residential",
      use_label: "Residencial",
      condition: "functional",
      floors: 2,
      height_m: 6,
      base_z: 100,
      top_z: 106,
      height_quality: "suficiente",
      footprint_m2: 50,
      gross_area_m2: 100,
      dwellings: 1,
      units: 1,
      parts: 1,
      volume_m3: 300,
      construction_year: 1990,
      cadastre_url: null,
      facade_image_url: null,
    },
  };
}

function geojson(ids: string[]): unknown {
  return { type: "FeatureCollection", features: ids.map(building) };
}

function fakeFetch(routes: Record<string, unknown | number>): typeof fetch {
  return ((input: RequestInfo | URL) => {
    const url = String(input);
    const body = routes[url];
    if (body === undefined || typeof body === "number") {
      return Promise.resolve(
        new Response("", { status: typeof body === "number" ? body : 404 }),
      );
    }
    return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
  }) as typeof fetch;
}

describe("registro de ámbitos", () => {
  it("valida el registro y resuelve las rutas respecto a su URL", () => {
    const ambitos = parseAmbitosRegistry({ ambitos: [entry()] }, REGISTRY_URL);

    expect(ambitos).toHaveLength(1);
    expect(ambitos?.[0]?.geojson).toBe("./data/lod1/a.geojson");
    expect(ambitos?.[0]?.manifest).toBe("./data/lod1/a.manifest.json");
  });

  it.each([
    ["sin ámbitos", { ambitos: [] }],
    ["sin lista", {}],
    ["tipo desconocido", { ambitos: [entry({ tipo: "barrio" })] }],
    ["caja invertida", { ambitos: [entry({ bbox: [-4.6, 37.7, -4.7, 37.8] })] }],
    ["caja con 3 valores", { ambitos: [entry({ bbox: [-4.7, 37.7, -4.6] })] }],
    ["sin nombre", { ambitos: [entry({ nombre: "" })] }],
    ["id repetido", { ambitos: [entry(), entry()] }],
  ])("rechaza un registro inválido: %s", (_caso, registro) => {
    expect(parseAmbitosRegistry(registro, REGISTRY_URL)).toBeNull();
  });

  it("lee `excluidos` y lo deja ausente si falta o no es válido", () => {
    const leer = (overrides: Record<string, unknown>) =>
      parseAmbitosRegistry({ ambitos: [entry(overrides)] }, REGISTRY_URL)?.[0];

    expect(leer({ excluidos: 3 })?.excluidos).toBe(3);
    expect(leer({ excluidos: 0 })?.excluidos).toBe(0);
    expect(leer({})).not.toHaveProperty("excluidos");
    expect(leer({ excluidos: -1 })).not.toHaveProperty("excluidos");
  });

  it("formatea el ámbito con su tipo", () => {
    expect(formatAmbito({ nombre: "Santa Cruz", tipo: "nucleo-secundario" })).toBe(
      "Santa Cruz · núcleo secundario",
    );
    expect(
      formatAmbito({ nombre: "Pol. Ind. Las Quemadas", tipo: "poligono-industrial" }),
    ).toBe("Pol. Ind. Las Quemadas · polígono industrial");
  });
});

describe("carga combinada de ámbitos", () => {
  const registry = {
    ambitos: [
      entry({ id: "a", nombre: "A", geojson: "a.geojson" }),
      entry({
        id: "b",
        nombre: "B",
        tipo: "poligono-industrial",
        geojson: "b.geojson",
      }),
    ],
  };

  it("une los ficheros y asigna el ámbito de cada uno a sus edificios", async () => {
    const load = await loadLod1Ambitos(
      REGISTRY_URL,
      fakeFetch({
        [REGISTRY_URL]: registry,
        "./data/lod1/a.geojson": geojson(["A1", "A2"]),
        "./data/lod1/b.geojson": geojson(["B1"]),
      }),
    );

    expect(load.collection.features).toHaveLength(3);
    expect(load.ambitos.map((ambito) => ambito.id)).toEqual(["a", "b"]);
    expect(load.unavailable).toEqual([]);
    const ids = load.collection.features.map(
      (feature) => `${feature.properties.building_id}:${feature.properties.ambito?.id}`,
    );
    expect(ids).toEqual(["A1:a", "A2:a", "B1:b"]);
    const selection = describeLod1Building(load.collection.features[2]!);
    expect(formatLod1Attributes(selection)).toContainEqual({
      label: "Ámbito",
      value: "B · polígono industrial",
      note: "Fuente: DERA",
    });
  });

  it("descarta los edificios repetidos entre ficheros y los cuenta", async () => {
    const load = await loadLod1Ambitos(
      REGISTRY_URL,
      fakeFetch({
        [REGISTRY_URL]: registry,
        "./data/lod1/a.geojson": geojson(["X", "A2"]),
        "./data/lod1/b.geojson": geojson(["X", "B1"]),
      }),
    );

    expect(load.collection.features).toHaveLength(3);
    expect(load.duplicates).toBe(1);
  });

  it("dibuja los ámbitos disponibles si falla uno y lo comunica", async () => {
    const load = await loadLod1Ambitos(
      REGISTRY_URL,
      fakeFetch({
        [REGISTRY_URL]: registry,
        "./data/lod1/a.geojson": geojson(["A1"]),
        "./data/lod1/b.geojson": 500,
      }),
    );

    expect(load.collection.features).toHaveLength(1);
    expect(load.unavailable.map((ambito) => ambito.id)).toEqual(["b"]);
    expect(load.primero).toBe("a");
  });

  it("lanza el error si fallan todos los ficheros", async () => {
    await expect(
      loadLod1Ambitos(
        REGISTRY_URL,
        fakeFetch({
          [REGISTRY_URL]: registry,
          "./data/lod1/a.geojson": 500,
          "./data/lod1/b.geojson": 404,
        }),
      ),
    ).rejects.toThrow();
  });

  it.each([
    ["no existe", undefined],
    ["falla con 500", 500],
    ["es inválido", { ambitos: "no" }],
  ])("cae al piloto Noroeste si el registro %s", async (_caso, registro) => {
    const routes: Record<string, unknown> = {
      [LOD1_AMBITO_NOROESTE.geojson]: geojson(["N1", "N2"]),
    };
    if (registro !== undefined) {
      routes[REGISTRY_URL] = registro;
    }
    const load = await loadLod1Ambitos(REGISTRY_URL, fakeFetch(routes));

    expect(load.ambitos.map((ambito) => ambito.id)).toEqual(["noroeste"]);
    expect(load.collection.features).toHaveLength(2);
  });
});

describe("registro publicado", () => {
  const dir = resolve(process.cwd(), "public/data/lod1");
  const registry = JSON.parse(readFileSync(resolve(dir, "ambitos.json"), "utf8")) as {
    ambitos: unknown[];
  };

  it("es válido y lista Noroeste, Santa Cruz y Las Quemadas", () => {
    const ambitos = parseAmbitosRegistry(registry, REGISTRY_URL);

    expect(ambitos?.map((ambito) => ambito.id)).toEqual([
      "noroeste",
      "santa-cruz",
      "las-quemadas",
    ]);
    expect(ambitos?.map((ambito) => ambito.tipo)).toEqual([
      "cabecera-distrito",
      "nucleo-secundario",
      "poligono-industrial",
    ]);
  });

  it("coincide con los ficheros y manifiestos publicados", () => {
    const ambitos = parseAmbitosRegistry(registry, REGISTRY_URL) ?? [];
    for (const ambito of ambitos) {
      const file = resolve(dir, ambito.geojson.replace("./data/lod1/", ""));
      const manifest = JSON.parse(
        readFileSync(resolve(dir, ambito.manifest.replace("./data/lod1/", "")), "utf8"),
      ) as {
        files: { geojson: { features: number; sha256: string } };
        counts: { buildings: { eligible: number; excluded: number } };
      };
      const content = readFileSync(file);
      const collection = parseLod1Collection(JSON.parse(content.toString("utf8")));

      expect(collection?.features).toHaveLength(ambito.edificios);
      expect(manifest.files.geojson.features).toBe(ambito.edificios);
      expect(manifest.counts.buildings.eligible).toBe(ambito.edificios);
      expect(manifest.counts.buildings.excluded).toBe(ambito.excluidos);
      expect(createHash("sha256").update(content).digest("hex")).toBe(
        manifest.files.geojson.sha256,
      );
    }
  });

  it("los tres manifiestos registran la evidencia de licencia y la atribución", () => {
    const ambitos = parseAmbitosRegistry(registry, REGISTRY_URL) ?? [];
    expect(ambitos).toHaveLength(3);
    for (const ambito of ambitos) {
      const manifest = JSON.parse(
        readFileSync(resolve(dir, ambito.manifest.replace("./data/lod1/", "")), "utf8"),
      ) as {
        license_status: string;
        attribution: string;
        license: {
          checked_at: string;
          sources: {
            catastro: { url: string };
            mdt02: { attribution_derived_work: string };
          };
        };
      };

      expect(manifest.license_status).toBe("accepted_by_maintainer");
      expect(manifest.license.sources.catastro.url).toContain(
        "catastro.hacienda.gob.es/webinspire/documentos/Licencia.pdf",
      );
      expect(manifest.license.sources.mdt02.attribution_derived_work).toBe(
        "Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es",
      );
      expect(manifest.attribution).toContain(
        manifest.license.sources.mdt02.attribution_derived_work,
      );
      expect(manifest.license.checked_at).toBe("2026-12-27");
    }
  });

  it("la caja de cada ámbito contiene todas sus huellas", () => {
    const ambitos = parseAmbitosRegistry(registry, REGISTRY_URL) ?? [];
    for (const ambito of ambitos) {
      const file = resolve(dir, ambito.geojson.replace("./data/lod1/", ""));
      const collection = parseLod1Collection(JSON.parse(readFileSync(file, "utf8")));
      const [west, south, east, north] = ambito.bbox;
      for (const feature of collection?.features ?? []) {
        const rings =
          feature.geometry.type === "Polygon"
            ? [feature.geometry.coordinates]
            : feature.geometry.coordinates;
        for (const polygon of rings) {
          for (const [lon, lat] of polygon[0] ?? []) {
            expect(lon).toBeGreaterThanOrEqual(west - 1e-6);
            expect(lon).toBeLessThanOrEqual(east + 1e-6);
            expect(lat).toBeGreaterThanOrEqual(south - 1e-6);
            expect(lat).toBeLessThanOrEqual(north + 1e-6);
          }
        }
      }
    }
  });
});

describe("ámbito tras el enriquecimiento", () => {
  it("el enriquecimiento de portales conserva el ámbito de cada edificio", async () => {
    const load = await loadLod1Ambitos(
      REGISTRY_URL,
      fakeFetch({
        [REGISTRY_URL]: { ambitos: [entry({ id: "a", nombre: "A" })] },
        "./data/lod1/a.geojson": geojson(["A1"]),
      }),
    );
    const enriched = enrichCollection(load.collection.features, new Map(), []);

    expect(enriched[0]?.properties.ambito?.id).toBe("a");
  });
});

describe("cifras de la ficha pública del Gemelo urbano", () => {
  const { visible, detalle = [] } = getFichaAplicacion("gemelo-urbano").alcance;
  const alcance = [...visible, ...detalle].join(" ");

  it("no presenta como de toda la capa las cifras solo de Noroeste", () => {
    expect(alcance).not.toContain("sus 6.722 partes enlazadas (5.689");
    expect(alcance).toContain("9.295 partes enlazadas (8.162 con altimetría válida");
    expect(alcance).toContain("2.198 con altimetría válida de 2.210 candidatos");
    expect(alcance).toContain("12 edificios excluidos");
    expect(alcance).toContain("Incluye 2.198 edificios. Faltan 12");
  });
});
