import { describe, expect, it } from "vitest";
import {
  calculateLineLength,
  calculatePolygonArea,
  calculatePolygonPerimeter,
  formatArea,
  formatDistance,
  isValidSimplePolygon,
  describeCoordinate,
  formatUtm30,
  projectToUtm30,
} from "./viewer-measurements-2d";

describe("2D measurement calculations in ETRS89 / UTM zone 30N", () => {
  it("projects WGS84 coordinates to the local UTM30 grid", () => {
    const projected = projectToUtm30([-4.778759449264251, 37.88664412399723]);
    expect(projected.x).toBeCloseTo(343583.3524, 2);
    expect(projected.y).toBeCloseTo(4194729.3765, 2);
  });

  it("formats a coordinate in WGS84 and EPSG:25830 with metres to two decimals", () => {
    const punto: [number, number] = [-4.778759449264251, 37.88664412399723];
    expect(formatUtm30(punto)).toBe("343583,35, 4194729,38");
    expect(describeCoordinate(punto)).toEqual([
      "WGS84 (EPSG:4326): -4,778759, 37,886644",
      "ETRS89 / UTM 30N (EPSG:25830): 343583,35, 4194729,38",
    ]);
  });

  it("omits EPSG:25830 outside the UTM 30N working zone", () => {
    expect(formatUtm30([-7, 37.9])).toBeNull();
    expect(describeCoordinate([-7, 37.9])[1]).toContain("Fuera de la zona UTM 30N");
  });

  it("calculates the distance between two points in metres", () => {
    const distance = calculateLineLength([
      [-4.778759449264251, 37.88664412399723],
      [-4.780137140117291, 37.8865231619514],
    ]);
    expect(distance).toBeCloseTo(121.9215, 1);
  });

  it("calculates line length as the sum of projected segments", () => {
    const length = calculateLineLength([
      [-4.778759449264251, 37.88664412399723],
      [-4.780137140117291, 37.8865231619514],
      [-4.777569774884352, 37.88723913169472],
    ]);
    expect(length).toBeGreaterThan(300);
    expect(length).toBeLessThan(400);
  });

  it("calculates polygon area and closed perimeter in UTM30", () => {
    const square: [number, number][] = [
      [-4.7794, 37.8882],
      [-4.7784, 37.8882],
      [-4.7784, 37.8892],
      [-4.7794, 37.8892],
    ];
    expect(calculatePolygonArea(square)).toBeCloseTo(9761.7, 0);
    expect(calculatePolygonPerimeter(square)).toBeCloseTo(397.88, 1);
    expect(isValidSimplePolygon(square)).toBe(true);
  });

  it("rejects polygons with too few, repeated or self-intersecting vertices", () => {
    const twoPoints: [number, number][] = [
      [-4.7794, 37.8882],
      [-4.7784, 37.8882],
    ];
    const repeatedPoint: [number, number][] = [
      [-4.7794, 37.8882],
      [-4.7784, 37.8882],
      [-4.7784, 37.8882],
    ];
    const bowTie: [number, number][] = [
      [-4.7794, 37.8882],
      [-4.7784, 37.8892],
      [-4.7784, 37.8882],
      [-4.7794, 37.8892],
    ];
    expect(isValidSimplePolygon(twoPoints)).toBe(false);
    expect(isValidSimplePolygon(repeatedPoint)).toBe(false);
    expect(isValidSimplePolygon(bowTie)).toBe(false);
  });

  it("formats metric units according to magnitude", () => {
    expect(formatDistance(1250)).toContain("km");
    expect(formatDistance(250)).toContain("m");
    expect(formatArea(20_000)).toContain("ha");
    expect(formatArea(500)).toContain("m²");
  });
});
