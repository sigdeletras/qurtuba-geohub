import { describe, expect, it } from "vitest";
import { PathLayer, PolygonLayer, ScatterplotLayer } from "@deck.gl/layers";
import type { GeoSearchResult } from "./geosearch";
import {
  createSearchHighlightLayers,
  SEARCH_HIGHLIGHT_LAYER_IDS,
  searchHighlightData,
} from "./viewer-search-3d";

const BASE_RESULT: GeoSearchResult = {
  id: "01.14.MUN_140210037585",
  type: "portal",
  label: "CALLE PLATA 2, Córdoba",
  detail: "Córdoba",
  geometry: null,
  coordinate: { longitude: -4.75034, latitude: 37.88791 },
  queryCoordinate: null,
  source: "text",
};

describe("searchHighlightData", () => {
  it("returns no geometry for an empty selection", () => {
    expect(searchHighlightData(null)).toEqual({
      polygons: [],
      lines: [],
      points: [],
    });
    expect(createSearchHighlightLayers(null)).toEqual([]);
  });

  it("represents a point result as a deck.gl point feature", () => {
    const data = searchHighlightData(BASE_RESULT);

    expect(data.polygons).toEqual([]);
    expect(data.lines).toEqual([]);
    expect(data.points).toHaveLength(1);
    expect(data.points[0].properties?.role).toBe("result");
    expect(data.points[0].geometry.coordinates).toEqual([-4.75034, 37.88791]);
  });

  it("prefers the resolved geometry over the fallback coordinate", () => {
    const data = searchHighlightData({
      ...BASE_RESULT,
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-4.751, 37.887],
            [-4.75, 37.887],
            [-4.75, 37.888],
            [-4.751, 37.887],
          ],
        ],
      },
    });

    expect(data.polygons).toHaveLength(1);
    expect(data.points).toEqual([]);
  });

  it("splits lines and keeps the reverse-geocoding query point", () => {
    const data = searchHighlightData({
      ...BASE_RESULT,
      coordinate: { longitude: -4.75, latitude: 37.887 },
      queryCoordinate: { longitude: -4.751, latitude: 37.888 },
      geometry: {
        type: "LineString",
        coordinates: [
          [-4.752, 37.886],
          [-4.749, 37.889],
        ],
      },
    });

    expect(data.lines).toHaveLength(1);
    expect(data.points).toHaveLength(1);
    expect(data.points[0].properties?.role).toBe("query");
    expect(data.points[0].geometry.coordinates).toEqual([-4.751, 37.888]);
  });

  it("flattens a GeometryCollection into simple geometries", () => {
    const data = searchHighlightData({
      ...BASE_RESULT,
      geometry: {
        type: "GeometryCollection",
        geometries: [
          { type: "Point", coordinates: [-4.75, 37.887] },
          {
            type: "MultiLineString",
            coordinates: [
              [
                [-4.752, 37.886],
                [-4.749, 37.889],
              ],
            ],
          },
          {
            type: "MultiPolygon",
            coordinates: [
              [
                [
                  [-4.751, 37.887],
                  [-4.75, 37.887],
                  [-4.75, 37.888],
                  [-4.751, 37.887],
                ],
              ],
            ],
          },
        ],
      },
    });

    expect(data.points).toHaveLength(1);
    expect(data.lines).toHaveLength(1);
    expect(data.polygons).toHaveLength(1);
  });

  it("falls back to the coordinate when the geometry is empty", () => {
    const data = searchHighlightData({
      ...BASE_RESULT,
      geometry: { type: "Polygon", coordinates: [] },
    });

    expect(data.polygons).toEqual([]);
    expect(data.points).toHaveLength(1);
    expect(data.points[0].properties?.role).toBe("result");
  });

  it("ignores coordinates outside the valid longitude and latitude ranges", () => {
    const data = searchHighlightData({
      ...BASE_RESULT,
      coordinate: { longitude: 181, latitude: 37.887 },
      queryCoordinate: { longitude: -4.75, latitude: Number.NaN },
    });

    expect(data.points).toEqual([]);
  });
});

describe("createSearchHighlightLayers", () => {
  it("draws the search geometry above the 3D tiles without capturing picks", () => {
    const layers = createSearchHighlightLayers({
      ...BASE_RESULT,
      geometry: {
        type: "GeometryCollection",
        geometries: [
          { type: "Point", coordinates: [-4.75, 37.887] },
          {
            type: "LineString",
            coordinates: [
              [-4.752, 37.886],
              [-4.749, 37.889],
            ],
          },
          {
            type: "Polygon",
            coordinates: [
              [
                [-4.751, 37.887],
                [-4.75, 37.887],
                [-4.75, 37.888],
                [-4.751, 37.887],
              ],
            ],
          },
        ],
      },
    });

    expect(layers.map((layer) => layer.id)).toEqual([
      SEARCH_HIGHLIGHT_LAYER_IDS[0],
      SEARCH_HIGHLIGHT_LAYER_IDS[1],
      SEARCH_HIGHLIGHT_LAYER_IDS[2],
    ]);
    expect(layers[0]).toBeInstanceOf(PolygonLayer);
    expect(layers[1]).toBeInstanceOf(PathLayer);
    expect(layers[2]).toBeInstanceOf(ScatterplotLayer);

    for (const layer of layers) {
      expect(layer.props.pickable).toBe(false);
      expect(layer.props.parameters).toEqual({
        depthCompare: "always",
        depthWriteEnabled: false,
      });
    }
  });

  it("only creates the layers needed by the selected geometry", () => {
    const pointLayers = createSearchHighlightLayers(BASE_RESULT);

    expect(pointLayers).toHaveLength(1);
    expect(pointLayers[0]).toBeInstanceOf(ScatterplotLayer);
    expect(pointLayers[0].props.data).toHaveLength(1);

    const polygonLayers = createSearchHighlightLayers({
      ...BASE_RESULT,
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-4.751, 37.887],
            [-4.75, 37.887],
            [-4.75, 37.888],
            [-4.751, 37.887],
          ],
        ],
      },
    });

    expect(polygonLayers).toHaveLength(1);
    expect(polygonLayers[0]).toBeInstanceOf(PolygonLayer);
  });
});
