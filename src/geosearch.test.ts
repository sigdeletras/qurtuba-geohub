import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isCadastralReference,
  parseCoordinates,
  reverseGeocode,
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
});

describe("query classification", () => {
  it("recognizes cadastral references without treating ordinary text as one", () => {
    expect(isCadastralReference("8128701YJ2782G")).toBe(true);
    expect(isCadastralReference("Plaza de las Tendillas")).toBe(false);
  });
});

describe("CartoCiudad client", () => {
  it("requests candidates filtered to Córdoba and rejects unverifiable municipalities", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            { id: "1", type: "portal", label: "Plaza de las Tendillas", muni: "Córdoba", muniCode: "14021" },
            { id: "2", type: "portal", label: "Otra ciudad", muni: "Sevilla", muniCode: "41091" },
            { id: "3", type: "portal", label: "Sin municipio" },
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
            lon: -4.779,
            lat: 37.885,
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
