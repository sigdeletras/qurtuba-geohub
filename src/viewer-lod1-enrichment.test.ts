import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { renderViewerLayout } from "./viewer";
import { crearEstadoVisor } from "./viewer-capabilities";
import { parseAmbitosRegistry, toAmbitoRef } from "./lod1-ambitos";
import type { Lod1Portal } from "./lod1-enrichment";
import {
  LOD1_ADDRESS_PENDING_MESSAGE,
  LOD1_BARRIOS_REF,
  LOD1_NO_ADDRESS_MESSAGE,
  LOD1_PORTALES_REF,
  createLod1EnrichmentController,
  createLod1SelectionPanel,
  describeLod1Address,
  describeLod1Building,
  formatLod1AddressRows,
  formatLod1Attributes,
  lod1AdditionalInfo,
  loadLod1Enrichment,
  resolveLod1EnrichmentAttributions,
  resolveLod1EnrichmentSources,
  type Lod1AddressDetails,
  type Lod1BuildingFeature,
  type Lod1Collection,
  type Lod1EnrichmentResult,
  type Lod1EnrichmentState,
} from "./viewer-lod1";
import { GEMELO } from "./viewer-test-support";

const FIXTURES = resolve(process.cwd(), "data-pipeline/tests/fixtures/lod1-enrichment");
const readFixture = (name: string): string =>
  readFileSync(resolve(FIXTURES, name), "utf8");

function portal(overrides: Partial<Lod1Portal> = {}): Lod1Portal {
  return {
    nom_tip_vi: "CALLE",
    nom_via: "CRUCERO BALEARES",
    etiqueta: "2-A",
    num_por_de: 2,
    ext_desde: "A",
    portal: null,
    bloque: null,
    txt_app: null,
    cod_postal: "14012",
    seccion_ce: "06023",
    nom_nucleo: "Córdoba",
    fecha_real: "2000-01-01",
    id_vial: 167000319,
    ...overrides,
  };
}

function feature(
  buildingId: string,
  extra: Record<string, unknown> = {},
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
      ],
    },
    properties: {
      building_id: buildingId,
      gml_id: `ES.SDGC.BU.${buildingId}`,
      use: "residential",
      use_label: "Residencial",
      condition: "functional",
      floors: 2,
      height_m: 8,
      base_z: 100,
      top_z: 108,
      height_quality: "baja",
      footprint_m2: 96,
      gross_area_m2: 300,
      dwellings: 4,
      units: 5,
      parts: 2,
      volume_m3: 768,
      construction_year: 1969,
      cadastre_url: null,
      facade_image_url: null,
      ...extra,
    } as Lod1BuildingFeature["properties"],
  };
}

function enrichedFeature(
  buildingId: string,
  portales: Lod1Portal[],
  extra: Record<string, unknown> = {},
): Lod1BuildingFeature {
  return feature(buildingId, {
    portales,
    n_portales: portales.length,
    direccion_resumen: portales.length > 0 ? "CALLE CRUCERO BALEARES 2" : null,
    barrio: portales.length > 0 ? "Parque Figueroa" : null,
    distrito: portales.length > 0 ? "Norte Centro" : null,
    barrio_multiple: false,
    barrios: portales.length > 0 ? ["Parque Figueroa"] : [],
    distritos: portales.length > 0 ? ["Norte Centro"] : [],
    ...extra,
  });
}

function ready(selection: ReturnType<typeof describeLod1Building>): Lod1AddressDetails {
  if (selection.address.status !== "ready") {
    throw new Error("La dirección debería estar lista.");
  }
  return selection.address;
}

function mountPanel() {
  const root = document.createElement("div");
  renderViewerLayout(
    root,
    crearEstadoVisor({ vista: "3d", capaActiva: { "lod1-noroeste": true } }),
    GEMELO,
  );
  const panel = createLod1SelectionPanel(root, { onClose: vi.fn() });
  panel.setEnabled(true);
  return { root, panel };
}

describe("datos de dirección de la ficha", () => {
  it("distingue edificio sin enriquecer, sin portal y con portales", () => {
    expect(describeLod1Address(feature("A").properties)).toEqual({ status: "pending" });
    expect(describeLod1Address(feature("A").properties, "unavailable")).toEqual({
      status: "unavailable",
    });
    const without = describeLod1Address(enrichedFeature("A", []).properties);
    expect(without).toMatchObject({ status: "ready", count: 0, barrio: null });

    const details = describeLod1Address(
      enrichedFeature("A", [
        portal({ cod_postal: "14012", seccion_ce: "06023" }),
        portal({ cod_postal: "14003", seccion_ce: "06023", num_por_de: 4 }),
        portal({ cod_postal: null, seccion_ce: null }),
      ]).properties,
    );
    expect(details).toMatchObject({
      status: "ready",
      count: 3,
      postalCodes: ["14003", "14012"],
      sections: ["06023"],
      barrio: "Parque Figueroa",
      distrito: "Norte Centro",
    });
  });

  it("describeLod1Building conserva los 11 atributos y añade el ámbito (12)", () => {
    const selection = describeLod1Building(enrichedFeature("A", [portal()]));

    expect(formatLod1Attributes(selection)).toHaveLength(12);
    expect(selection.address.status).toBe("ready");
  });

  it("formatea dirección, barrio y distrito con su origen DERA", () => {
    const address = ready(
      describeLod1Building(
        enrichedFeature("A", [portal(), portal({ num_por_de: 6 })], {
          direccion_resumen: "CALLE CRUCERO BALEARES 2–6; PLAZA ABADES (DE) S/N",
        }),
      ),
    );
    const rows = formatLod1AddressRows(address);

    expect(rows).toEqual([
      {
        label: "Direcciones",
        value: "Calle Crucero Baleares 2–6; Plaza Abades (de) S/N",
      },
      { label: "Barrio (DERA)", value: "Parque Figueroa" },
      { label: "Distrito (DERA)", value: "Norte Centro" },
      { label: "Código postal", value: "14012" },
      { label: "Sección censal", value: "06023" },
    ]);
  });

  it("indica los barrios múltiples y los valores ausentes sin ocultarlos", () => {
    const multiple = ready(
      describeLod1Building(
        enrichedFeature("A", [portal(), portal()], {
          barrio: "Huerta de Santa Isabel",
          barrio_multiple: true,
          barrios: ["Huerta de Santa Isabel", "Parque Figueroa"],
        }),
      ),
    );
    const rows = formatLod1AddressRows(multiple);
    expect(rows.map((row) => row.label)).toContain("Barrios de sus portales (DERA)");
    expect(rows.find((row) => row.label === "Barrio (DERA)")?.value).toBe(
      "Huerta de Santa Isabel",
    );
    expect(
      rows.find((row) => row.label === "Barrios de sus portales (DERA)")?.value,
    ).toBe("Huerta de Santa Isabel, Parque Figueroa");

    const missing = ready(
      describeLod1Building(
        enrichedFeature("A", [portal({ cod_postal: null, seccion_ce: null })], {
          barrio: null,
          distrito: null,
          direccion_resumen: null,
        }),
      ),
    );
    const values = Object.fromEntries(
      formatLod1AddressRows(missing).map((row) => [row.label, row.value]),
    );
    expect(values["Barrio (DERA)"]).toBe("Sin barrio en DERA");
    expect(values["Distrito (DERA)"]).toBe("Sin distrito en DERA");
    expect(values["Código postal"]).toBe("No disponible");
    expect(values["Dirección"]).toBe("No disponible");
  });

  it("deriva la información adicional de los portales sin duplicados ni vacíos", () => {
    expect(lod1AdditionalInfo([portal(), portal({ txt_app: null })])).toBeNull();
    expect(
      lod1AdditionalInfo([portal({ txt_app: "" }), portal({ txt_app: "  " })]),
    ).toBeNull();
    expect(lod1AdditionalInfo([portal({ txt_app: ' "EDIFICIO SOL" ' })])).toBe(
      '"EDIFICIO SOL"',
    );
    expect(
      lod1AdditionalInfo([
        portal({ txt_app: "EDIFICIO SOL" }),
        portal({ txt_app: "Bloque B" }),
        portal({ txt_app: " EDIFICIO SOL " }),
        portal({ txt_app: "edificio sol" }),
      ]),
    ).toBe("EDIFICIO SOL · Bloque B · edificio sol");
  });

  it("coloca «Información adicional» tras la dirección y antes del barrio", () => {
    const address = ready(
      describeLod1Building(enrichedFeature("A", [portal({ txt_app: "EDIFICIO SOL" })])),
    );
    expect(formatLod1AddressRows(address).map((row) => row.label)).toEqual([
      "Dirección",
      "Información adicional",
      "Barrio (DERA)",
      "Distrito (DERA)",
      "Código postal",
      "Sección censal",
    ]);
  });

  it("el modelo conserva los 13 campos de cada portal", () => {
    const address = ready(describeLod1Building(enrichedFeature("A", [portal()])));
    expect(Object.keys(address.portals[0] ?? {})).toHaveLength(13);
    expect(address.count).toBe(1);
  });
});

/** Texto de las filas de dirección (las que se insertan tras la carga diferida). */
function addressText(root: HTMLElement): string {
  return Array.from(root.querySelectorAll("#lod1-selection-fields [data-lod1-async]"))
    .map((node) => node.textContent)
    .join(" | ");
}

function sectionTitles(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll("#lod1-selection-fields h3")).map(
    (node) => node.textContent ?? "",
  );
}

describe("ficha del edificio con direcciones", () => {
  it("agrupa la ficha con la dirección encabezándola y el resto en «Más datos»", () => {
    const { root, panel } = mountPanel();
    panel.show(describeLod1Building(enrichedFeature("A", [portal()])));

    expect(root.querySelector("#lod1-selection-kicker")?.textContent).toBe("Dirección");
    expect(root.querySelector("#lod1-selection-heading")?.textContent).toContain(
      "Calle Crucero Baleares 2",
    );
    expect(sectionTitles(root)).toEqual([
      "Dirección",
      "Datos del edificio",
      "Dirección postal",
      "Barrio y distrito",
      "Otros datos",
    ]);
    const labels = (id: string): string[] =>
      Array.from(
        root.querySelectorAll(`[data-lod1-section="${id}"] dt`),
        (node) =>
          node.querySelector(".lod1-help-trigger")?.textContent ??
          node.textContent ??
          "",
      );
    expect(labels("address")).toEqual([]);
    expect(labels("building")).toEqual([
      "Referencia catastral",
      "Uso prioritario",
      "Fecha de construcción",
      "Altura",
      "Plantas sobre rasante",
      "Inmuebles residenciales",
    ]);
    expect(labels("postal")).toEqual(["Código postal", "Sección censal"]);
    expect(labels("dera")).toEqual(["Barrio (DERA)", "Distrito (DERA)"]);
    expect(labels("other")).toEqual([
      "Ámbito",
      "Inmuebles",
      "Superficie de huella",
      "Superficie construida",
      "Imagen de fachada",
      "Partes agregadas",
    ]);
    const mas = root.querySelector<HTMLDetailsElement>("details.gemelo-ficha-mas")!;
    expect(mas.open).toBe(false);
    for (const id of ["postal", "dera", "other"]) {
      expect(mas.querySelector(`[data-lod1-section="${id}"]`)).not.toBeNull();
    }
    for (const dl of root.querySelectorAll("#lod1-selection-fields dl")) {
      expect(dl.getAttribute("aria-labelledby")).toMatch(/^lod1-section-/);
    }
  });

  it.each([
    [
      "santa-cruz",
      "Santa Cruz · núcleo secundario",
      "Fuente: DERA T07_07_NucleosUrbanos_pol",
    ],
    [
      "las-quemadas",
      "Pol. Ind. Las Quemadas · polígono industrial",
      "Fuente: DERA T07_01_Poblaciones",
    ],
    [
      "noroeste",
      "Noroeste (zona piloto) · distrito de la cabecera",
      "Fuente: Delimitación manual del piloto (no es el límite oficial del distrito)",
    ],
  ])("muestra el ámbito de %s con su fuente del registro", (id, nombre, fuente) => {
    const registro = parseAmbitosRegistry(
      JSON.parse(readFileSync(resolve("public/data/lod1/ambitos.json"), "utf8")),
    );
    const ambito = registro?.find((item) => item.id === id);
    if (!ambito) {
      throw new Error(`Falta el ámbito ${id} en el registro.`);
    }
    const feature = enrichedFeature("A", [portal()]);
    const { root, panel } = mountPanel();
    panel.show(
      describeLod1Building({
        ...feature,
        properties: { ...feature.properties, ambito: toAmbitoRef(ambito) },
      }),
    );

    const fila = root.querySelector('[data-lod1-section="other"] dd');
    expect(fila?.textContent).toBe(`${nombre} ${fuente}`);
    expect(fila?.querySelector(".lod1-attribute-note")?.textContent).toBe(fuente);
  });

  it("no incluye desplegable ni tabla de portales", () => {
    const { root, panel } = mountPanel();
    panel.show(
      describeLod1Building(
        enrichedFeature("1234567AB1234A", [portal(), portal({ ext_desde: null })]),
      ),
    );

    const section = root.querySelector<HTMLElement>("#lod1-selection-fields");
    // El único desplegable es «Más datos».
    expect(
      Array.from(
        section!.querySelectorAll("details summary"),
        (node) => node.textContent,
      ),
    ).toEqual(["Más datos"]);
    expect(section?.querySelector("table")).toBeNull();
    expect(section?.textContent).not.toContain("Ver los portales");
    expect(addressText(root)).toContain("Barrio (DERA)");
    expect(root.querySelector("#lod1-selection-heading")?.textContent).toContain(
      "Calle Crucero Baleares 2",
    );
    expect(root.querySelectorAll("#lod1-selection-fields dt")).toHaveLength(16);
  });

  function additionalValue(root: HTMLElement): string | undefined {
    const terms = Array.from(root.querySelectorAll("#lod1-selection-fields dt"));
    const term = terms.find((item) => item.textContent === "Información adicional");
    return term?.nextElementSibling?.textContent ?? undefined;
  }

  it("muestra «Información adicional» con uno o varios valores distintos", () => {
    const { root, panel } = mountPanel();
    panel.show(
      describeLod1Building(
        enrichedFeature("A", [
          portal({ txt_app: '"EDIFICIO SOL"' }),
          portal({ txt_app: '"EDIFICIO SOL"' }),
          portal({ txt_app: "Bloque B" }),
        ]),
      ),
    );
    expect(additionalValue(root)).toBe('"EDIFICIO SOL" · Bloque B');

    panel.show(
      describeLod1Building(enrichedFeature("B", [portal({ txt_app: "SOLO" })])),
    );
    expect(additionalValue(root)).toBe("SOLO");
  });

  it("no muestra la fila si ningún portal tiene texto adicional", () => {
    const { root, panel } = mountPanel();
    for (const txt_app of [null, "", "   "]) {
      panel.show(describeLod1Building(enrichedFeature("A", [portal({ txt_app })])));
      expect(additionalValue(root)).toBeUndefined();
      expect(addressText(root)).not.toContain("Información adicional");
    }
  });

  it("no interpreta HTML del texto adicional y sobrevive a update", () => {
    const { root, panel } = mountPanel();
    panel.show(describeLod1Building(feature("A")));
    expect(additionalValue(root)).toBeUndefined();

    panel.update(
      describeLod1Building(enrichedFeature("A", [portal({ txt_app: "<b>x</b>" })])),
    );
    expect(additionalValue(root)).toBe("<b>x</b>");
    expect(root.querySelector("#lod1-selection-fields b")).toBeNull();
  });

  it("indica «Sin dirección en el CDAU» para un edificio sin portal, sin tabla", () => {
    const { root, panel } = mountPanel();
    panel.show(describeLod1Building(enrichedFeature("A", [])));

    const section = root.querySelector("#lod1-selection-fields");
    expect(addressText(root)).toContain(LOD1_NO_ADDRESS_MESSAGE);
    expect(LOD1_NO_ADDRESS_MESSAGE).toBe("Sin dirección en el CDAU");
    expect(section?.querySelector("table")).toBeNull();
    expect(addressText(root)).not.toContain("Barrio");
  });

  it("muestra el estado pendiente y actualiza la ficha abierta cuando llegan los datos", () => {
    const { root, panel } = mountPanel();
    panel.show(describeLod1Building(feature("A")));
    expect(addressText(root)).toContain(LOD1_ADDRESS_PENDING_MESSAGE);

    panel.update(describeLod1Building(enrichedFeature("A", [portal()])));
    expect(addressText(root)).toContain("Barrio (DERA)");
    expect(addressText(root)).not.toContain(LOD1_ADDRESS_PENDING_MESSAGE);
    expect(panel.isOpen()).toBe(true);

    panel.update(describeLod1Building(enrichedFeature("OTRO", [])));
    expect(addressText(root)).toContain("Barrio (DERA)");
  });

  it("conserva las ayudas de «Uso prioritario» y «Altura» (estado y foco) al actualizar la dirección", () => {
    const { root, panel } = mountPanel();
    document.body.append(root);
    panel.show(describeLod1Building(feature("A")));
    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".lod1-help-trigger"),
    );
    expect(triggers.map((button) => button.textContent)).toEqual([
      "Uso prioritario",
      "Altura",
    ]);
    const trigger = triggers[1];
    trigger?.focus();
    const tooltips = Array.from(
      root.querySelectorAll<HTMLElement>(".lod1-help-tooltip"),
    );
    expect(tooltips[1]?.hidden).toBe(false);
    expect(tooltips[0]?.hidden).toBe(true);

    panel.update(describeLod1Building(enrichedFeature("A", [portal()])));
    expect(Array.from(root.querySelectorAll(".lod1-help-trigger"))).toEqual(triggers);
    expect(Array.from(root.querySelectorAll(".lod1-help-tooltip"))).toEqual(tooltips);
    expect(tooltips[1]?.hidden).toBe(false);
    expect(document.activeElement).toBe(trigger);
    root.remove();
  });

  it("indica en texto la fuente de cada grupo", () => {
    const { root, panel } = mountPanel();
    panel.show(describeLod1Building(enrichedFeature("A", [portal()])));

    expect(
      Array.from(
        root.querySelectorAll("#lod1-selection-fields .gemelo-fuente"),
        (node) => node.textContent,
      ),
    ).toEqual([
      "Fuente: CDAU",
      "Fuente: Catastro y altimetría",
      "Fuente: CDAU",
      "Fuente: DERA",
      "Fuente: Catastro y registro de ámbitos",
    ]);
  });

  it("al llegar los datos solo se reconstruye el bloque de dirección y se conserva el foco", () => {
    const { root, panel } = mountPanel();
    document.body.append(root);
    panel.show(describeLod1Building(feature("A")));
    const fields = root.querySelector<HTMLElement>("#lod1-selection-fields");
    const dt = fields?.querySelector(
      '[data-lod1-section="building"] dl dt:last-of-type',
    );
    const anchor = fields?.querySelector<HTMLAnchorElement>("a");
    const focusable = anchor ?? root.querySelector<HTMLButtonElement>("button");
    expect(focusable).not.toBeNull();
    focusable?.focus();
    expect(document.activeElement).toBe(focusable);

    panel.update(describeLod1Building(enrichedFeature("A", [portal()])));
    expect(document.activeElement).toBe(focusable);
    expect(
      fields?.querySelector('[data-lod1-section="building"] dl dt:last-of-type'),
    ).toBe(dt);
    expect(addressText(root)).toContain("Barrio (DERA)");
    root.remove();
  });

  it("avisa con discreción cuando los datos de dirección no están disponibles", () => {
    const { root, panel } = mountPanel();
    const notice = root.querySelector<HTMLElement>("#lod1-address-notice");
    expect(notice?.hidden).toBe(true);
    expect(notice?.getAttribute("role")).toBe("status");

    panel.setAddressStatus("unavailable");
    expect(notice?.hidden).toBe(false);
    expect(notice?.textContent).toBe("Datos de dirección no disponibles.");

    panel.show(describeLod1Building(feature("A"), "unavailable"));
    expect(addressText(root)).toContain("Datos de dirección no disponibles");
    expect(
      root.querySelector("#lod1-selection-fields")?.querySelectorAll("dt"),
    ).toHaveLength(12);

    panel.setAddressStatus("ready");
    expect(notice?.hidden).toBe(true);
    panel.clear();
    expect(root.querySelector("#lod1-selection-fields")?.children).toHaveLength(0);
  });
});

const INDEX = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as unknown;

type MockCatalog = { datasets: { id: string; recursos: Record<string, unknown>[] }[] };

function mockIndex(
  mutate: (catalog: MockCatalog) => void = () => undefined,
): MockCatalog {
  const catalog = structuredClone(INDEX) as MockCatalog;
  mutate(catalog);
  return catalog;
}

describe("resolveLod1EnrichmentSources", () => {
  it("resuelve las rutas por identificador desde el índice con la versión sha256", () => {
    const sources = resolveLod1EnrichmentSources(INDEX);
    const catalog = INDEX as MockCatalog;
    const find = (ref: string): Record<string, string> => {
      const [datasetId, resourceId] = ref.split("/");
      const resource = catalog.datasets
        .find((dataset) => dataset.id === datasetId)
        ?.recursos.find((item) => item.id === resourceId);
      return resource as unknown as Record<string, string>;
    };

    const portales = find(LOD1_PORTALES_REF);
    const barrios = find(LOD1_BARRIOS_REF);
    expect(sources.portalsUrl).toBe(`./${portales?.archivo}?v=${portales?.sha256}`);
    expect(sources.barriosUrl).toBe(`./${barrios?.archivo}?v=${barrios?.sha256}`);
    expect(sources.portalsUrl).toMatch(/\?v=[0-9a-f]{64}$/);
  });

  it("sigue una ruta sustituida en el catálogo y omite la versión si falta el hash", () => {
    const catalog = mockIndex((current) => {
      const resource = current.datasets
        .find((dataset) => dataset.id === "cdau-callejero")
        ?.recursos.find((item) => item.id === "portalpk");
      if (resource) {
        resource.archivo = "data/otro/portalpk-v2.geojson";
        resource.sha256 = "";
      }
    });

    expect(resolveLod1EnrichmentSources(catalog).portalsUrl).toBe(
      "./data/otro/portalpk-v2.geojson",
    );
  });

  it("rechaza índices incompletos o rutas peligrosas", () => {
    expect(() => resolveLod1EnrichmentSources(null)).toThrow();
    expect(() => resolveLod1EnrichmentSources({ datasets: {} })).toThrow();
    expect(() => resolveLod1EnrichmentSources({ datasets: [] })).toThrow(/catálogo/);
    for (const archivo of [
      "../secreto.geojson",
      "/abs/portalpk.geojson",
      "https://x.test/a.geojson",
      "data/a b.geojson",
      7,
    ]) {
      const catalog = mockIndex((current) => {
        const resource = current.datasets
          .find((dataset) => dataset.id === "cdau-callejero")
          ?.recursos.find((item) => item.id === "portalpk");
        if (resource) {
          resource.archivo = archivo;
        }
      });
      expect(() => resolveLod1EnrichmentSources(catalog)).toThrow();
    }
  });
});

function fixtureCollection(): Lod1Collection {
  const ids = (
    JSON.parse(readFixture("lod1-edificios.geojson")) as {
      features: { properties: { building_id: string } }[];
    }
  ).features.map((item) => item.properties.building_id);
  return { type: "FeatureCollection", features: ids.map((id) => feature(id)) };
}

function fixtureFetch(
  overrides: Record<string, () => Response | Promise<Response>> = {},
): { fetchImpl: typeof fetch; calls: string[] } {
  const catalog = mockIndex((current) => {
    for (const [datasetId, resourceId, archivo] of [
      ["cdau-callejero", "portalpk", "data/test/portalpk.geojson"],
      [
        "dera-limites-administrativos",
        "t13-24-barriourbano",
        "data/test/barrios.geojson",
      ],
    ] as const) {
      const resource = current.datasets
        .find((dataset) => dataset.id === datasetId)
        ?.recursos.find((item) => item.id === resourceId);
      if (resource) {
        resource.archivo = archivo;
      }
    }
  });
  const responses: Record<string, () => Response | Promise<Response>> = {
    "./data/catalogo/index.json": () => new Response(JSON.stringify(catalog)),
    "./data/test/portalpk.geojson": () =>
      new Response(readFixture("portalpk-subconjunto.geojson")),
    "./data/test/barrios.geojson": () =>
      new Response(readFixture("barrios-subconjunto.geojson")),
    ...overrides,
  };
  const calls: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    const key = url.split("?")[0] ?? url;
    const handler = responses[key];
    return handler ? handler() : new Response("no encontrado", { status: 404 });
  }) as typeof fetch;
  return { fetchImpl, calls };
}

function licencia(datasetId: string): string {
  const dataset = (
    INDEX as { datasets: { id: string; licencia: { id: string } }[] }
  ).datasets.find((item) => item.id === datasetId);
  return dataset?.licencia.id ?? "";
}

describe("resolveLod1EnrichmentAttributions", () => {
  it("lee del índice las atribuciones de CDAU y DERA sin duplicarlas", () => {
    const fuentes = resolveLod1EnrichmentAttributions(INDEX);
    expect(fuentes).toHaveLength(2);
    expect(fuentes[0]).toContain(
      "Fuente: Callejero Digital de Andalucía Unificado (CDAU)",
    );
    expect(fuentes[1]).toContain(
      "Fuente: Instituto de Estadística y Cartografía de Andalucía",
    );
  });
});

describe("loadLod1Enrichment", () => {
  it("informa una sola vez de los barrios descartados", async () => {
    const barrios = JSON.parse(readFixture("barrios-subconjunto.geojson")) as {
      features: unknown[];
    };
    barrios.features.push({
      type: "Feature",
      properties: { id: 9999, nombre: "Roto", distrito: null },
      geometry: { type: "Polygon", coordinates: [[[0, 0]]] },
    });
    const { fetchImpl } = fixtureFetch({
      "./data/test/barrios.geojson": () => new Response(JSON.stringify(barrios)),
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const result = await loadLod1Enrichment(fixtureCollection(), { fetchImpl });
      expect(result.barriosDiscarded).toBe(1);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it("enriquece el LOD1 sin mutar la colección original (Scenario 1 y 2)", async () => {
    const original = fixtureCollection();
    const snapshot = JSON.stringify(original);
    const { fetchImpl, calls } = fixtureFetch();

    const result = await loadLod1Enrichment(original, { fetchImpl });

    expect(JSON.stringify(original)).toBe(snapshot);
    expect(result.collection).not.toBe(original);
    expect(result.collection.features).toHaveLength(original.features.length);
    expect(result.summary).toMatchObject({
      buildings: 19,
      enriched: 15,
      withoutPortal: 4,
      portals: 105,
      multipleBarrio: 2,
      multipleDistrito: 0,
    });
    expect(result.portalsWithoutBarrio).toBe(0);
    expect(result.barriosDiscarded).toBe(0);
    expect(result.attributions).toEqual([
      "Fuente: Callejero Digital de Andalucía Unificado (CDAU) (" +
        licencia("cdau-callejero") +
        ")",
      "Fuente: Instituto de Estadística y Cartografía de Andalucía (" +
        licencia("dera-limites-administrativos") +
        ")",
    ]);
    expect(result.timings.totalMs).toBeGreaterThanOrEqual(0);
    expect(calls[0]).toBe("./data/catalogo/index.json");
    expect(calls.slice(1).every((url) => /\?v=[0-9a-f]{64}$/.test(url))).toBe(true);
    const multi = result.collection.features.find(
      (item) => item.properties.building_id === "1651201UG4915S",
    );
    expect(multi?.properties.barrio_multiple).toBe(true);
    expect(multi?.properties.barrios).toEqual([
      "Huerta de Santa Isabel",
      "Parque Figueroa",
    ]);
  });

  const failures: [string, Record<string, () => Response | Promise<Response>>][] = [
    [
      "falla la descarga de portalpk",
      { "./data/test/portalpk.geojson": () => new Response("x", { status: 500 }) },
    ],
    [
      "falla la descarga de los barrios",
      { "./data/test/barrios.geojson": () => new Response("x", { status: 404 }) },
    ],
    [
      "portalpk no es JSON",
      { "./data/test/portalpk.geojson": () => new Response("<html>") },
    ],
    [
      "portalpk no es una FeatureCollection",
      { "./data/test/portalpk.geojson": () => new Response('{"type":"Topology"}') },
    ],
    [
      "los barrios no tienen estructura válida",
      { "./data/test/barrios.geojson": () => new Response('{"features":3}') },
    ],
    [
      "los barrios no contienen ningún polígono válido",
      {
        "./data/test/barrios.geojson": () =>
          new Response('{"type":"FeatureCollection","features":[]}'),
      },
    ],
    [
      "falla la red",
      {
        "./data/test/portalpk.geojson": () => Promise.reject(new TypeError("offline")),
      },
    ],
    [
      "el índice del catálogo es inválido",
      { "./data/catalogo/index.json": () => new Response("{") },
    ],
    [
      "el índice del catálogo no se puede descargar",
      { "./data/catalogo/index.json": () => new Response("x", { status: 503 }) },
    ],
  ];

  it.each(failures)(
    "rechaza de forma controlada si %s y deja intacta la colección (Scenario 4)",
    async (_name, overrides) => {
      const original = fixtureCollection();
      const snapshot = JSON.stringify(original);
      const { fetchImpl } = fixtureFetch(overrides);

      await expect(loadLod1Enrichment(original, { fetchImpl })).rejects.toThrow();
      expect(JSON.stringify(original)).toBe(snapshot);
    },
  );

  it("recalcula la unión si el catálogo sirve otros portales sin cambiar el LOD1", async () => {
    const original = fixtureCollection();
    const empty = '{"type":"FeatureCollection","features":[]}';
    const { fetchImpl } = fixtureFetch({
      "./data/test/portalpk.geojson": () => new Response(empty),
    });

    const result = await loadLod1Enrichment(original, { fetchImpl });

    expect(result.summary.enriched).toBe(0);
    expect(result.summary.withoutPortal).toBe(original.features.length);
  });
});

describe("createLod1EnrichmentController", () => {
  function fakeResult(collection: Lod1Collection): Lod1EnrichmentResult {
    return {
      collection,
      summary: {
        buildings: 0,
        enriched: 0,
        withoutPortal: 0,
        portals: 0,
        multipleBarrio: 0,
        multipleDistrito: 0,
      },
      portalsWithoutBarrio: 0,
      barriosDiscarded: 0,
      attributions: [],
      timings: { downloadMs: 0, parseMs: 0, joinMs: 0, totalMs: 0 },
    };
  }

  it("no espera: arranca en pending y entrega el resultado al terminar", async () => {
    const base = fixtureCollection();
    const enriched = { ...base };
    let release: (value: Lod1EnrichmentResult) => void = () => undefined;
    const states: Lod1EnrichmentState[] = [];
    const onResult = vi.fn();
    const controller = createLod1EnrichmentController({
      getCollection: () => base,
      onResult,
      onStateChange: (state) => states.push(state),
      load: () => new Promise((resolveLoad) => (release = resolveLoad)),
    });

    expect(controller.state()).toBe("idle");
    controller.start();
    expect(controller.state()).toBe("pending");
    expect(onResult).not.toHaveBeenCalled();
    controller.start();
    release(fakeResult(enriched));
    await vi.waitFor(() => expect(controller.state()).toBe("ready"));

    expect(states).toEqual(["pending", "ready"]);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult.mock.calls[0]?.[0].collection).toBe(enriched);
    controller.start();
    expect(states).toEqual(["pending", "ready"]);
  });

  it("degrada a unavailable sin propagar el error y permite reintentar", async () => {
    const base = fixtureCollection();
    const onError = vi.fn();
    const onResult = vi.fn();
    const load = vi
      .fn<(collection: Lod1Collection) => Promise<Lod1EnrichmentResult>>()
      .mockRejectedValueOnce(new Error("sin red"))
      .mockResolvedValueOnce(fakeResult(base));
    const controller = createLod1EnrichmentController({
      getCollection: () => base,
      onResult,
      onStateChange: () => undefined,
      onError,
      load,
    });

    controller.start();
    await vi.waitFor(() => expect(controller.state()).toBe("unavailable"));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onResult).not.toHaveBeenCalled();

    controller.start();
    await vi.waitFor(() => expect(controller.state()).toBe("ready"));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("pasa a unavailable y avisa si onResult o onStateChange lanzan", async () => {
    const base = fixtureCollection();
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const states: Lod1EnrichmentState[] = [];
      const onError = vi.fn();
      const fromResult = createLod1EnrichmentController({
        getCollection: () => base,
        onResult: () => {
          throw new Error("onResult roto");
        },
        onStateChange: (state) => states.push(state),
        onError,
        load: async () => fakeResult(base),
      });
      fromResult.start();
      await vi.waitFor(() => expect(fromResult.state()).toBe("unavailable"));
      expect(states).toEqual(["pending", "unavailable"]);
      expect(onError).toHaveBeenCalledTimes(1);

      const onError2 = vi.fn();
      const fromState = createLod1EnrichmentController({
        getCollection: () => base,
        onResult: vi.fn(),
        onStateChange: (state) => {
          if (state === "ready") {
            throw new Error("onStateChange roto");
          }
        },
        onError: onError2,
        load: async () => fakeResult(base),
      });
      fromState.start();
      await vi.waitFor(() => expect(fromState.state()).toBe("unavailable"));
      expect(onError2).toHaveBeenCalledTimes(1);
      await new Promise((resolveWait) => setTimeout(resolveWait, 10));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  it("descarta el resultado si la colección base ha cambiado", async () => {
    let current: Lod1Collection | undefined = fixtureCollection();
    const onResult = vi.fn();
    const controller = createLod1EnrichmentController({
      getCollection: () => current,
      onResult,
      onStateChange: () => undefined,
      load: async (collection) => {
        current = fixtureCollection();
        return fakeResult(collection);
      },
    });

    controller.start();
    await vi.waitFor(() => expect(controller.state()).toBe("idle"));
    expect(onResult).not.toHaveBeenCalled();
  });

  it("no hace nada si todavía no hay colección", () => {
    const load = vi.fn();
    const controller = createLod1EnrichmentController({
      getCollection: () => undefined,
      onResult: vi.fn(),
      onStateChange: vi.fn(),
      load,
    });

    controller.start();
    expect(load).not.toHaveBeenCalled();
    expect(controller.state()).toBe("idle");
  });
});
