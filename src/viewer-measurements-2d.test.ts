import { describe, expect, it } from "vitest";
import {
  calculateLineLength,
  calculatePolygonArea,
  calculatePolygonPerimeter,
  formatArea,
  formatDistance,
  haversineDistance,
} from "./viewer-measurements-2d";

describe("2D geodesic measurement calculations", () => {
  it("calculates a one-degree equatorial distance with the haversine method", () => {
    expect(haversineDistance([0, 0], [1, 0])).toBeGreaterThan(111_000);
    expect(haversineDistance([0, 0], [1, 0])).toBeLessThan(111_300);
  });

  it("sums the segments of a line", () => {
    const length = calculateLineLength([
      [0, 0],
      [1, 0],
      [2, 0],
    ]);
    expect(length).toBeGreaterThan(222_000);
    expect(length).toBeLessThan(222_600);
  });

  it("calculates polygon area and closed perimeter", () => {
    const square: [number, number][] = [
      [0, 0],
      [0.001, 0],
      [0.001, 0.001],
      [0, 0.001],
    ];
    expect(calculatePolygonArea(square)).toBeGreaterThan(12_000);
    expect(calculatePolygonArea(square)).toBeLessThan(12_500);
    expect(calculatePolygonPerimeter(square)).toBeGreaterThan(440);
    expect(calculatePolygonPerimeter(square)).toBeLessThan(450);
  });

  it("returns zero for geometries with too few vertices", () => {
    const twoPoints: [number, number][] = [
      [0, 0],
      [1, 0],
    ];
    expect(calculatePolygonArea(twoPoints)).toBe(0);
    expect(calculatePolygonPerimeter(twoPoints)).toBe(0);
  });

  it("formats metric units according to magnitude", () => {
    expect(formatDistance(1250)).toContain("km");
    expect(formatDistance(250)).toContain("m");
    expect(formatArea(20_000)).toContain("ha");
    expect(formatArea(500)).toContain("m²");
  });
});
