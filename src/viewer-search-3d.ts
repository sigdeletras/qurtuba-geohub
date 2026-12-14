import type { Layer } from "@deck.gl/core";
import { PathLayer, PolygonLayer, ScatterplotLayer } from "@deck.gl/layers";
import type { GeoSearchResult, SearchCoordinate } from "./geosearch";

export const SEARCH_HIGHLIGHT_LAYER_IDS = [
  "geosearch-3d-polygons",
  "geosearch-3d-lines",
  "geosearch-3d-points",
] as const;

const RESULT_COLOR: [number, number, number] = [11, 122, 75];
const RESULT_FILL: [number, number, number, number] = [11, 122, 75, 48];
const RESULT_POINT_FILL: [number, number, number, number] = [11, 122, 75, 255];
const WHITE: [number, number, number] = [255, 255, 255];
const QUERY_POINT_FILL: [number, number, number, number] = [255, 255, 255, 255];
const QUERY_POINT_STROKE: [number, number, number] = [7, 94, 57];

/**
 * Las teselas PNOA 3D ocultan las capas de MapLibre a ras de suelo. El
 * resaltado se dibuja con deck.gl después de la capa de teselas y sin prueba
 * de profundidad para que siga siendo visible sobre la composición 3D.
 */
const ABOVE_TILES = {
  depthCompare: "always" as const,
  depthWriteEnabled: false,
};

type HighlightRole = "result" | "query";

function deckPosition(position: GeoJSON.Position): [number, number] {
  return [position[0], position[1]];
}

export type SearchHighlightData = {
  polygons: GeoJSON.Feature<GeoJSON.Polygon>[];
  lines: GeoJSON.Feature<GeoJSON.LineString>[];
  points: GeoJSON.Feature<GeoJSON.Point>[];
};

function validCoordinate(
  coordinate: SearchCoordinate | null,
): coordinate is SearchCoordinate {
  return (
    coordinate !== null &&
    Number.isFinite(coordinate.longitude) &&
    Number.isFinite(coordinate.latitude) &&
    coordinate.longitude >= -180 &&
    coordinate.longitude <= 180 &&
    coordinate.latitude >= -90 &&
    coordinate.latitude <= 90
  );
}

function validPosition(position: GeoJSON.Position): boolean {
  return (
    Array.isArray(position) &&
    position.length >= 2 &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1]) &&
    position[0] >= -180 &&
    position[0] <= 180 &&
    position[1] >= -90 &&
    position[1] <= 90
  );
}

function pointFeature(
  role: HighlightRole,
  coordinate: SearchCoordinate,
): GeoJSON.Feature<GeoJSON.Point> {
  return {
    type: "Feature",
    properties: { role },
    geometry: {
      type: "Point",
      coordinates: [coordinate.longitude, coordinate.latitude],
    },
  };
}

function pushPoint(
  data: SearchHighlightData,
  role: HighlightRole,
  position: GeoJSON.Position,
): void {
  if (!validPosition(position)) return;
  data.points.push({
    type: "Feature",
    properties: { role },
    geometry: { type: "Point", coordinates: position },
  });
}

function pushLine(data: SearchHighlightData, coordinates: GeoJSON.Position[]): void {
  if (
    coordinates.length < 2 ||
    !coordinates.every((position) => validPosition(position))
  ) {
    return;
  }
  data.lines.push({
    type: "Feature",
    properties: { role: "result" },
    geometry: { type: "LineString", coordinates },
  });
}

function pushPolygon(
  data: SearchHighlightData,
  coordinates: GeoJSON.Position[][],
): void {
  if (
    coordinates.length === 0 ||
    coordinates.some(
      (ring) => ring.length < 3 || !ring.every((position) => validPosition(position)),
    )
  ) {
    return;
  }
  data.polygons.push({
    type: "Feature",
    properties: { role: "result" },
    geometry: { type: "Polygon", coordinates },
  });
}

function pushGeometry(
  data: SearchHighlightData,
  geometry: GeoJSON.Geometry,
  role: HighlightRole,
): void {
  switch (geometry.type) {
    case "Point":
      pushPoint(data, role, geometry.coordinates);
      return;
    case "MultiPoint":
      for (const position of geometry.coordinates) {
        pushPoint(data, role, position);
      }
      return;
    case "LineString":
      pushLine(data, geometry.coordinates);
      return;
    case "MultiLineString":
      for (const coordinates of geometry.coordinates) {
        pushLine(data, coordinates);
      }
      return;
    case "Polygon":
      pushPolygon(data, geometry.coordinates);
      return;
    case "MultiPolygon":
      for (const coordinates of geometry.coordinates) {
        pushPolygon(data, coordinates);
      }
      return;
    case "GeometryCollection":
      for (const child of geometry.geometries) {
        pushGeometry(data, child, role);
      }
      return;
  }
}

/**
 * Convierte el resultado seleccionado en geometrías simples de deck.gl,
 * incluida la geometría compuesta y el punto consultado en geocodificación
 * inversa.
 */
export function searchHighlightData(
  result: GeoSearchResult | null,
): SearchHighlightData {
  const data: SearchHighlightData = {
    polygons: [],
    lines: [],
    points: [],
  };
  if (!result) return data;

  if (result.geometry) {
    pushGeometry(data, result.geometry, "result");
  }
  if (
    data.polygons.length === 0 &&
    data.lines.length === 0 &&
    data.points.length === 0 &&
    validCoordinate(result.coordinate)
  ) {
    data.points.push(pointFeature("result", result.coordinate));
  }
  if (validCoordinate(result.queryCoordinate)) {
    data.points.push(pointFeature("query", result.queryCoordinate));
  }
  return data;
}

/**
 * Capas deck.gl que representan el resultado del buscador sobre las teselas
 * 3D. No son seleccionables para no interferir con el picking PNOA.
 */
export function createSearchHighlightLayers(result: GeoSearchResult | null): Layer[] {
  const data = searchHighlightData(result);
  const layers: Layer[] = [];

  if (data.polygons.length > 0) {
    layers.push(
      new PolygonLayer<GeoJSON.Feature<GeoJSON.Polygon>>({
        id: SEARCH_HIGHLIGHT_LAYER_IDS[0],
        data: data.polygons,
        pickable: false,
        filled: true,
        stroked: true,
        getPolygon: (feature) => feature.geometry.coordinates,
        getFillColor: RESULT_FILL,
        getLineColor: RESULT_COLOR,
        getLineWidth: 3,
        lineWidthUnits: "pixels",
        parameters: ABOVE_TILES,
      }),
    );
  }

  if (data.lines.length > 0) {
    layers.push(
      new PathLayer<GeoJSON.Feature<GeoJSON.LineString>>({
        id: SEARCH_HIGHLIGHT_LAYER_IDS[1],
        data: data.lines,
        pickable: false,
        getPath: (feature) => feature.geometry.coordinates.map(deckPosition),
        getColor: RESULT_COLOR,
        getWidth: 3,
        widthUnits: "pixels",
        parameters: ABOVE_TILES,
      }),
    );
  }

  if (data.points.length > 0) {
    layers.push(
      new ScatterplotLayer<GeoJSON.Feature<GeoJSON.Point>>({
        id: SEARCH_HIGHLIGHT_LAYER_IDS[2],
        data: data.points,
        pickable: false,
        billboard: true,
        radiusUnits: "pixels",
        stroked: true,
        lineWidthUnits: "pixels",
        getPosition: (feature) => deckPosition(feature.geometry.coordinates),
        getRadius: (feature) => (feature.properties?.role === "query" ? 6 : 7),
        getFillColor: (feature) =>
          feature.properties?.role === "query" ? QUERY_POINT_FILL : RESULT_POINT_FILL,
        getLineColor: (feature) =>
          feature.properties?.role === "query" ? QUERY_POINT_STROKE : WHITE,
        getLineWidth: (feature) => (feature.properties?.role === "query" ? 3 : 2),
        parameters: ABOVE_TILES,
      }),
    );
  }

  return layers;
}
