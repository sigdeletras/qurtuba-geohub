import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isCadastralReference,
  isCoordinateInput,
  isWithinCordobaBbox,
  parseCoordinates,
  reverseGeocode,
  resolveCartoCandidate,
  searchCartoCiudad,
} from "./geosearch";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseCoordinates", () => {
  it("accepts longitude, latitude in WGS84", () => {
    expect(parseCoordinates("-4.7794, 37.8847")).toEqual({
      longitude: -4.7794,
      latitude: 37.8847,
    });
  });

  it("accepts decimal comma and rejects out-of-range values", () => {
    expect(parseCoordinates("-4,7794 37,8847")?.longitude).toBeCloseTo(-4.7794);
    expect(parseCoordinates("181, 37")).toBeNull();
    expect(parseCoordinates("not coordinates")).toBeNull();
  });

  it("transforms ETRS89 / UTM zone 30N coordinates to WGS84", () => {
    const coordinate = parseCoordinates("343522.9051, 4194514.7248");
    expect(coordinate?.longitude).toBeCloseTo(-4.7794, 5);
    expect(coordinate?.latitude).toBeCloseTo(37.8847, 5);
  });

  it("rejects invalid UTM ranges and does not silently swap axes", () => {
    expect(parseCoordinates("4194514.7248, 343522.9051")).toBeNull();
    expect(parseCoordinates("900000, 4194514")).toBeNull();
    expect(parseCoordinates("343522, 9999999")).toBeNull();
  });

  it("recognizes invalid coordinate-like input", () => {
    expect(isCoordinateInput("4194514.7, 343522.9")).toBe(true);
    expect(isCoordinateInput("-4.7794,")).toBe(true);
    expect(isCoordinateInput("1, 2, 3")).toBe(true);
    expect(isCoordinateInput("calle plata 2")).toBe(false);
    expect(isCoordinateInput("plaza 2, Córdoba")).toBe(false);
  });
});

describe("isWithinCordobaBbox", () => {
  it("accepts points inside and on the BBOX boundary", () => {
    expect(isWithinCordobaBbox(-4.7794, 37.8847)).toBe(true);
    expect(isWithinCordobaBbox(-4.99859939, 37.66562577)).toBe(true);
    expect(isWithinCordobaBbox(-4.351428328, 38.031517133)).toBe(true);
  });

  it("rejects points outside and non-finite coordinates", () => {
    expect(isWithinCordobaBbox(-5.01, 37.8847)).toBe(false);
    expect(isWithinCordobaBbox(-4.7794, 38.04)).toBe(false);
    expect(isWithinCordobaBbox(Number.NaN, 37.88)).toBe(false);
    expect(isWithinCordobaBbox(-4.78, Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe("query classification", () => {
  it("recognizes cadastral references without treating ordinary text as one", () => {
    expect(isCadastralReference("8128701YJ2782G")).toBe(true);
    expect(isCadastralReference("Plaza de las Tendillas")).toBe(false);
    expect(isCadastralReference("12345678901234")).toBe(false);
    expect(isCadastralReference("ABCDEFGHIJKLMN")).toBe(false);
    expect(isCadastralReference("1234567890123A")).toBe(true);
    expect(isCadastralReference("8128701YJ2782G0001AB")).toBe(true);
    expect(isCadastralReference("123456789012345678901")).toBe(false);
    expect(isCadastralReference("8128701-YJ2782G")).toBe(false);
  });
});

describe("CartoCiudad client", () => {
  it("requests candidates filtered to Córdoba and rejects unverifiable municipalities", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              id: "1",
              type: "portal",
              label: "Plaza de las Tendillas",
              muni: "Córdoba",
              muniCode: "14021",
            },
            {
              id: "2",
              type: "portal",
              label: "Otra ciudad",
              muni: "Sevilla",
              muniCode: "41091",
            },
            { id: "3", type: "portal", label: "Sin municipio" },
            {
              id: "4",
              type: "portal",
              label: "Falso positivo por nombre",
              muni: "Córdoba",
              muniCode: "41091",
            },
            {
              id: "5",
              type: "portal",
              label: "Falso positivo por código",
              muni: "Sevilla",
              muniCode: "14021",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("Tendillas");

    expect(candidates).toHaveLength(1);
    expect(candidates[0].label).toBe("Plaza de las Tendillas");
    const requestedUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestedUrl.searchParams.get("municipio_filter")).toBe("Córdoba");
  });

  it("resolves a candidate to GeoJSON only when its municipality is verifiable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  label: "Plaza de las Tendillas",
                  muni: "Córdoba",
                  muniCode: "14021",
                },
                geometry: { type: "Point", coordinates: [-4.78, 37.88] },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      ),
    );
    const result = await resolveCartoCandidate({
      id: "candidate-1",
      type: "toponym",
      label: "Plaza de las Tendillas",
      detail: "Córdoba",
      municipality: "Córdoba",
    });
    expect(result.geometry?.type).toBe("Point");
    expect(result.label).toBe("Plaza de las Tendillas");
  });

  it("normalizes the flat candidates array and its countryCode field", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([
            {
              id: "140210002233",
              type: "callejero",
              address: "PLAZA TENDILLAS (DE LAS), Córdoba",
              muni: "Córdoba",
              muniCode: "14021",
              countryCode: "011",
              lat: 0,
              lng: 0,
              geom: null,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const candidates = await searchCartoCiudad("Plaza de las Tendillas");

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      id: "140210002233",
      type: "callejero",
      countryCode: "011",
    });
  });

  it("uses find properties lat/lng for callejero and accepts a MultiLineString axis", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  address: "TENDILLAS (DE LAS)",
                  muni: "Córdoba",
                  muniCode: "14021",
                  countrycode: "011",
                  lat: 37.88448447867089,
                  lng: -4.779548814873295,
                },
                geometry: {
                  type: "MultiLineString",
                  coordinates: [
                    [
                      [-4.78, 37.884],
                      [-4.779, 37.885],
                    ],
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const result = await resolveCartoCandidate({
      id: "140210002233",
      type: "callejero",
      label: "PLAZA TENDILLAS (DE LAS), Córdoba",
      detail: "Córdoba",
      municipality: "Córdoba",
      countryCode: "011",
    });

    expect(result.geometry?.type).toBe("MultiLineString");
    expect(result.coordinate).toEqual({
      longitude: -4.779548814873295,
      latitude: 37.88448447867089,
    });
    expect(result.countryCode).toBe("011");
  });

  it("resolves a callejero candidate with its portal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: "140210009876",
              type: "callejero",
              address: "CALLE PLATA",
              muni: "Córdoba",
              muniCode: "14021",
              portalNumber: 2,
              countryCode: "011",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  id: "140210009876",
                  type: "callejero",
                  address: "CALLE PLATA",
                  muni: "Córdoba",
                  portalNumber: 2,
                },
                geometry: { type: "Point", coordinates: [-4.78, 37.88] },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("calle plata 2");
    expect(candidates).toHaveLength(1);
    expect(candidates[0].portalNumber).toBe("2");

    const result = await resolveCartoCandidate(candidates[0]);
    expect(result.label).toBe("CALLE PLATA");
    expect(result.geometry?.type).toBe("Point");

    const findUrl = new URL(String(fetchMock.mock.calls[1][0]));
    expect(findUrl.searchParams.get("id")).toBe("140210009876");
    expect(findUrl.searchParams.get("type")).toBe("callejero");
    expect(findUrl.searchParams.get("portal")).toBe("2");
  });

  it(
    "filters cadastral candidates by exact refCatastral, including portal and refcatastral types",
    async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([
            {
              id: "01.14.MUN_140210037585",
              type: "portal",
              address: "CALLE PLATA 2, Córdoba",
              muni: "Córdoba",
              muniCode: "14021",
              refCatastral: "6250102UG4965S",
            },
            {
              id: "cadastral-1",
              type: "refcatastral",
              label: "Referencia catastral",
              muni: "Córdoba",
              muniCode: "14021",
              refCatastral: "6250102UG4965S",
            },
            {
              id: "different-reference",
              type: "portal",
              address: "Otro portal",
              muni: "Córdoba",
              muniCode: "14021",
              refCatastral: "6250103UG4965S",
            },
            {
              id: "false-positive",
              type: "toponimo",
              label: "Resultado sin referencia",
              muni: "Córdoba",
              muniCode: "14021",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const candidates = await searchCartoCiudad("6250102UG4965S");

      expect(
        candidates.map(({ id, type, cadastralReference }) => ({
          id,
          type,
          cadastralReference,
        })),
      ).toEqual([
        {
          id: "01.14.MUN_140210037585",
          type: "portal",
          cadastralReference: "6250102UG4965S",
        },
        {
          id: "cadastral-1",
          type: "refcatastral",
          cadastralReference: "6250102UG4965S",
        },
      ]);
      expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get("q")).toBe(
        "6250102UG4965S",
      );
    },
  );

  it("uses the first 14 characters of a valid full cadastral reference", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await searchCartoCiudad("6250102UG4965S0001AB");

    expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get("q")).toBe(
      "6250102UG4965S",
    );
  });

  it("resolves cadastral portal candidates with q, id, type and GeoJSON output", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {
                id: "01.14.MUN_140210037585",
                type: "portal",
                muniCode: "14021",
                refCatastral: "6250102UG4965S",
                countrycode: "011",
              },
              geometry: {
                type: "Point",
                coordinates: [-4.7503, 37.8879],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/geo+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveCartoCandidate(
      {
        id: "01.14.MUN_140210037585",
        type: "portal",
        label: "CALLE PLATA 2, Córdoba",
        detail: "Córdoba",
        municipality: "Córdoba",
        cadastralReference: "6250102UG4965S",
      },
      "cadastral",
      undefined,
      "6250102UG4965S0001AB",
    );

    const findUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(findUrl.searchParams.get("q")).toBe("6250102UG4965S");
    expect(findUrl.searchParams.get("id")).toBe("01.14.MUN_140210037585");
    expect(findUrl.searchParams.get("type")).toBe("portal");
    expect(findUrl.searchParams.get("outputformat")).toBe("geojson");
    expect(result.source).toBe("cadastral");
    expect(result.geometry).toEqual({
      type: "Point",
      coordinates: [-4.7503, 37.8879],
    });
    expect(result.countryCode).toBe("011");
  });

  it("resolves the documented refcatastral candidate type", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: { id: "cadastral-1", type: "refcatastral" },
              geometry: { type: "Point", coordinates: [-4.78, 37.88] },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/geo+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveCartoCandidate(
      {
        id: "cadastral-1",
        type: "refcatastral",
        label: "6250102UG4965S",
        detail: "Córdoba",
        municipality: "Córdoba",
        cadastralReference: "6250102UG4965S",
      },
      "cadastral",
      undefined,
      "6250102UG4965S",
    );

    expect(result.geometry?.type).toBe("Point");
    expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get("type")).toBe(
      "refcatastral",
    );
  });

  it("rejects an invalid cadastral query before constructing find parameters", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      resolveCartoCandidate(
        {
          id: "candidate",
          type: "portal",
          label: "Portal",
          detail: "",
          municipality: "",
        },
        "cadastral",
        undefined,
        "6250102-UG4965S",
      ),
    ).rejects.toThrow("formato");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a Point geometry outside the BBOX even when properties are inside", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "Feature",
            properties: { id: "candidate-1", type: "portal", lng: -4.78, lat: 37.88 },
            geometry: { type: "Point", coordinates: [-5.01, 37.88] },
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      ),
    );

    await expect(
      resolveCartoCandidate({
        id: "candidate-1",
        type: "portal",
        label: "Resultado",
        detail: "",
        municipality: "",
      }),
    ).rejects.toThrow("geometría");
  });

  it("preserves portal type with cadastral reference", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: "01.14.MUN_140210037585",
              type: "portal",
              address: "CALLE PLATA 2, Córdoba",
              muni: "Córdoba",
              muniCode: "14021",
              lat: 37.887908053261654,
              lng: -4.750339640005234,
              portalNumber: 2,
              refCatastral: "6250102UG4965S",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  id: "01.14.MUN_140210037585",
                  type: "portal",
                  address: "CALLE PLATA 2, Córdoba",
                  muni: "Córdoba",
                  muniCode: "14021",
                  lat: 37.887908053261654,
                  lng: -4.750339640005234,
                },
                geometry: {
                  type: "Point",
                  coordinates: [-4.750339640005234, 37.887908053261654],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("calle plata 2");
    expect(candidates).toHaveLength(1);
    expect(candidates[0].type).toBe("portal");
    expect(candidates[0].portalNumber).toBe("2");

    const result = await resolveCartoCandidate(candidates[0]);
    expect(result.geometry?.type).toBe("Point");
    expect(result.coordinate).toEqual({
      longitude: -4.750339640005234,
      latitude: 37.887908053261654,
    });

    const findUrl = new URL(String(fetchMock.mock.calls[1][0]));
    expect(findUrl.searchParams.get("id")).toBe("01.14.MUN_140210037585");
    expect(findUrl.searchParams.get("type")).toBe("portal");
    expect(findUrl.searchParams.has("portal")).toBe(false);
  });

  it("rejects a find result for a different entity", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "Feature",
            properties: {
              id: "another-entity",
              type: "portal",
              muni: "Córdoba",
              muniCode: "14021",
            },
            geometry: { type: "Point", coordinates: [-4.78, 37.88] },
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      ),
    );

    await expect(
      resolveCartoCandidate({
        id: "candidate-1",
        type: "callejero",
        label: "CALLE PLATA",
        detail: "Córdoba",
        municipality: "Córdoba",
      }),
    ).rejects.toThrow("entidad distinta");
  });

  it("rejects find results outside BBOX", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "Feature",
            properties: {
              id: "candidate-1",
              type: "portal",
              lat: 37.8847,
              lng: -5.01,
            },
            geometry: { type: "Point", coordinates: [-5.01, 37.8847] },
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      ),
    );
    await expect(
      resolveCartoCandidate({
        id: "candidate-1",
        type: "portal",
        label: "Resultado fuera de Córdoba",
        detail: "",
        municipality: "",
      }),
    ).rejects.toThrow("bounding box");
  });

  it("accepts find inside BBOX without municipality attributes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "Feature",
            properties: { id: "candidate-1", type: "portal" },
            geometry: { type: "Point", coordinates: [-4.78, 37.88] },
          }),
          { status: 200, headers: { "Content-Type": "application/geo+json" } },
        ),
      ),
    );

    const result = await resolveCartoCandidate({
      id: "candidate-1",
      type: "portal",
      label: "CALLE PLATA 2",
      detail: "",
      municipality: "",
    });

    expect(result.coordinate).toEqual({ longitude: -4.78, latitude: 37.88 });
  });

  it("rejects outside input before calling CartoCiudad", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      reverseGeocode({ longitude: -5.01, latitude: 37.8847 }),
    ).rejects.toThrow("bounding box");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a reverseGeocode result outside the BBOX", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            label: "Resultado fuera de Córdoba",
            muni: "Córdoba",
            muniCode: "14021",
            lng: -5.01,
            lat: 37.8847,
            geom: "POINT (-5.01 37.8847)",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    await expect(
      reverseGeocode({ longitude: -4.7794, latitude: 37.8847 }),
    ).rejects.toThrow("bounding box");
  });

  it("normalizes reverseGeocode WKT, countryCode and cadastral reference", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            id: "01.14.MUN_140210024524",
            type: "portal",
            address: "DIEGO DE LEON",
            portalNumber: 4,
            muni: "Córdoba",
            muniCode: "14021",
            countryCode: "011",
            geom: "POINT(-4.77905044823347 37.8851150152229)",
            lat: 37.88511501522293,
            lng: -4.779050448233472,
            refCatastral: "3647620UG4934N",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const result = await reverseGeocode({
      longitude: -4.779,
      latitude: 37.885,
    });

    expect(result.geometry).toEqual({
      type: "Point",
      coordinates: [-4.77905044823347, 37.8851150152229],
    });
    expect(result.countryCode).toBe("011");
    expect(result.cadastralReference).toBe("3647620UG4934N");
  });

  it("keeps the original coordinate separate from the nearest reverse-geocoded result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            label: "Plaza de las Tendillas",
            type: "toponym",
            muni: "Córdoba",
            muniCode: "14021",
            lng: -4.779,
            lat: 37.885,
            geom: "POINT (-4.779 37.885)",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const result = await reverseGeocode({ longitude: -4.78, latitude: 37.884 });

    expect(result.queryCoordinate).toEqual({ longitude: -4.78, latitude: 37.884 });
    expect(result.coordinate).toEqual({ longitude: -4.779, latitude: 37.885 });
    expect(result.source).toBe("reverse");
  });
});
