import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveCartoCandidate, searchCartoCiudad } from "./geosearch";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/geo+json" },
  });
}

describe("cadastral CartoCiudad resolution", () => {
  it("prefers the exact portal over an exact refcatastral candidate", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse([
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
          label: "Sin referencia",
          muni: "Córdoba",
          muniCode: "14021",
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("6250102UG4965S");

    expect(candidates.map((candidate) => candidate.id)).toEqual([
      "01.14.MUN_140210037585",
    ]);
    expect(candidates.map((candidate) => candidate.type)).toEqual(["portal"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestUrl.searchParams.get("q")).toBe("6250102UG4965S");
  });

  it("uses the first 14 characters of a full reference in candidates", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    await searchCartoCiudad("6250102UG4965S0001AB");

    const requestUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestUrl.searchParams.get("q")).toBe("6250102UG4965S");
  });

  it("sends q, id, type and GeoJSON output to find", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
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
    expect(result.geometry?.type).toBe("Point");
    expect(result.countryCode).toBe("011");
    expect(result.meta).toBe("Portal · Córdoba · Ref. catastral 6250102UG4965S");
    expect(result.properties).toMatchObject({
      refCatastral: "6250102UG4965S",
      countrycode: "011",
    });
  });

  it("resolves the documented refcatastral candidate type", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {
              id: "cadastral-1",
              type: "refcatastral",
            },
            geometry: {
              type: "Point",
              coordinates: [-4.78, 37.88],
            },
          },
        ],
      }),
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
    const findUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(findUrl.searchParams.get("type")).toBe("refcatastral");
  });

  it("rejects malformed references before calling find", async () => {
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

  it("rejects Point geometries outside the official BBOX", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        type: "Feature",
        properties: {
          id: "candidate-1",
          type: "portal",
          lng: -4.78,
          lat: 37.88,
        },
        geometry: {
          type: "Point",
          coordinates: [-5.01, 37.88],
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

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

  it("finds the exact portal through the refcatastral address label", async () => {
    const refcatastral = {
      id: "6250102UG4965S",
      type: "refcatastral",
      address: "6250102UG4965S",
      muni: null,
      muniCode: null,
      lat: 37.8878673296057,
      lng: -4.75031283741495,
      geom: "POINT (-4.75031283741495 37.8878673296057)",
      refCatastral: "CL PLATA 2 CORDOBA (CÓRDOBA)",
      countryCode: "011",
    };
    const exactPortal = {
      id: "01.14.MUN_140210037585",
      type: "portal",
      address: "CALLE PLATA 2, Córdoba",
      muni: "Córdoba",
      muniCode: "14021",
      lat: 37.887908053261654,
      lng: -4.750339640005234,
      portalNumber: 2,
      refCatastral: "6250102UG4965S",
      countryCode: "011",
    };
    const otherPortal = {
      id: "01.14.MUN_140210037588",
      type: "portal",
      address: "CALLE PLATA 1, Córdoba",
      muni: "Córdoba",
      muniCode: "14021",
      refCatastral: "6250101UG4965S",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([refcatastral]))
      .mockResolvedValueOnce(jsonResponse([otherPortal, exactPortal]));
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("6250102UG4965S");

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      id: "01.14.MUN_140210037585",
      type: "portal",
      label: "CALLE PLATA 2, Córdoba",
      cadastralReference: "6250102UG4965S",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const referenceUrl = new URL(String(fetchMock.mock.calls[0][0]));
    const addressUrl = new URL(String(fetchMock.mock.calls[1][0]));
    expect(referenceUrl.searchParams.get("q")).toBe("6250102UG4965S");
    expect(addressUrl.searchParams.get("q")).toBe("CL PLATA 2 CORDOBA (CÓRDOBA)");
    expect(referenceUrl.searchParams.get("municipio_filter")).toBe("Córdoba");
    expect(addressUrl.searchParams.get("municipio_filter")).toBe("Córdoba");
  });

  it("keeps the exact refcatastral candidate when no portal is returned", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: "6250102UG4965S",
            type: "refcatastral",
            address: "6250102UG4965S",
            muni: null,
            muniCode: null,
            lat: 37.8878673296057,
            lng: -4.75031283741495,
            refCatastral: "CL PLATA 2 CORDOBA (CÓRDOBA)",
          },
        ]),
      )
      .mockResolvedValueOnce(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("6250102UG4965S");

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      id: "6250102UG4965S",
      type: "refcatastral",
      cadastralReference: "6250102UG4965S",
      cadastralAddress: "CL PLATA 2 CORDOBA (CÓRDOBA)",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects a refcatastral candidate outside the BBOX when it has no municipality", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse([
        {
          id: "6250102UG4965S",
          type: "refcatastral",
          address: "6250102UG4965S",
          muni: null,
          muniCode: null,
          lat: 40.4168,
          lng: -3.7038,
          geom: "POINT (-3.7038 40.4168)",
          refCatastral: "CL PLATA 2 CORDOBA (CÓRDOBA)",
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const candidates = await searchCartoCiudad("6250102UG4965S");

    expect(candidates).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to a valid Point geometry when property coordinates are outside", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        type: "Feature",
        properties: {
          id: "01.14.MUN_140210037585",
          type: "portal",
          muni: "Córdoba",
          muniCode: "14021",
          lat: 40.4168,
          lng: -3.7038,
        },
        geometry: {
          type: "Point",
          coordinates: [-4.7503, 37.8879],
        },
      }),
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
      "6250102UG4965S",
    );

    expect(result.coordinate).toEqual({
      longitude: -4.7503,
      latitude: 37.8879,
    });
    expect(result.geometry?.type).toBe("Point");
  });

  it("keeps the most complete label and the real reference in the result", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {
              id: "01.14.MUN_140210037585",
              type: "portal",
              address: "PLATA",
              muni: "Córdoba",
              muniCode: "14021",
              lat: 37.887908053261654,
              lng: -4.750339640005234,
              refCatastral: "6250102UG4965S",
            },
            geometry: {
              type: "Point",
              coordinates: [-4.7503, 37.8879],
            },
          },
        ],
      }),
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
      "6250102UG4965S",
    );

    expect(result.label).toBe("CALLE PLATA 2, Córdoba");
    expect(result.cadastralReference).toBe("6250102UG4965S");
  });

  it("does not expose the refcatastral address label as a cadastral reference", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {
              id: "6250102UG4965S",
              type: "refcatastral",
              address: "6250102UG4965S",
              muni: null,
              muniCode: null,
              lat: 37.8878673296057,
              lng: -4.75031283741495,
              refCatastral: "CL PLATA 2 CORDOBA (CÓRDOBA)",
            },
            geometry: {
              type: "Point",
              coordinates: [-4.7503, 37.8879],
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveCartoCandidate(
      {
        id: "6250102UG4965S",
        type: "refcatastral",
        label: "6250102UG4965S",
        detail: "Córdoba",
        municipality: "Córdoba",
        cadastralReference: "6250102UG4965S",
        cadastralAddress: "CL PLATA 2 CORDOBA (CÓRDOBA)",
      },
      "cadastral",
      undefined,
      "6250102UG4965S",
    );

    expect(result.cadastralReference).toBe("6250102UG4965S");
    expect(result.label).toBe("6250102UG4965S");
  });
});
