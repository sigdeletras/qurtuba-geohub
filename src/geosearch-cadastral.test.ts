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
  it("keeps exact matches for portal and refcatastral candidates", async () => {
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
      "cadastral-1",
    ]);
    expect(candidates.map((candidate) => candidate.type)).toEqual([
      "portal",
      "refcatastral",
    ]);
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
    expect(findUrl.searchParams.get("id")).toBe(
      "01.14.MUN_140210037585",
    );
    expect(findUrl.searchParams.get("type")).toBe("portal");
    expect(findUrl.searchParams.get("outputformat")).toBe("geojson");
    expect(result.source).toBe("cadastral");
    expect(result.geometry?.type).toBe("Point");
    expect(result.countryCode).toBe("011");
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
});
