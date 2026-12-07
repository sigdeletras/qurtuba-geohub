import type { Feature, Geometry } from "geojson";
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";

export type MeasurementCoordinate = [number, number];
export type MeasurementMode = "coordinate" | "line" | "polygon";

const EARTH_MEAN_RADIUS_METERS = 6_371_008.8;
const SOURCE_ID = "measurement-2d";
const LINE_LAYER_ID = "measurement-2d-line";
const FILL_LAYER_ID = "measurement-2d-fill";
const POINT_LAYER_ID = "measurement-2d-point";

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineDistance(
  start: MeasurementCoordinate,
  end: MeasurementCoordinate,
): number {
  const [longitude1, latitude1] = start;
  const [longitude2, latitude2] = end;
  const deltaLatitude = radians(latitude2 - latitude1);
  const deltaLongitude = radians(longitude2 - longitude1);
  const latitude1Radians = radians(latitude1);
  const latitude2Radians = radians(latitude2);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(latitude1Radians) *
      Math.cos(latitude2Radians) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 2 * EARTH_MEAN_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateLineLength(coordinates: MeasurementCoordinate[]): number {
  return coordinates.slice(1).reduce((total, coordinate, index) => {
    return total + haversineDistance(coordinates[index], coordinate);
  }, 0);
}

export function calculatePolygonPerimeter(
  coordinates: MeasurementCoordinate[],
): number {
  if (coordinates.length < 3) {
    return 0;
  }
  return (
    calculateLineLength(coordinates) +
    haversineDistance(coordinates[coordinates.length - 1], coordinates[0])
  );
}

export function calculatePolygonArea(coordinates: MeasurementCoordinate[]): number {
  if (coordinates.length < 3) {
    return 0;
  }

  let sum = 0;
  for (let index = 0; index < coordinates.length; index += 1) {
    const current = coordinates[index];
    const next = coordinates[(index + 1) % coordinates.length];
    sum +=
      radians(next[0] - current[0]) *
      (2 + Math.sin(radians(current[1])) + Math.sin(radians(next[1])));
  }

  return Math.abs((sum * EARTH_MEAN_RADIUS_METERS ** 2) / 2);
}

function formatNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits,
  }).format(value);
}

export function formatDistance(meters: number): string {
  return meters >= 1000
    ? `${formatNumber(meters / 1000, 3)} km`
    : `${formatNumber(meters, 1)} m`;
}

export function formatArea(squareMeters: number): string {
  return squareMeters >= 10_000
    ? `${formatNumber(squareMeters / 10_000, 3)} ha`
    : `${formatNumber(squareMeters, 1)} m²`;
}

function formatVertices(coordinates: MeasurementCoordinate[]): string {
  return coordinates
    .map(
      ([longitude, latitude]) =>
        `${formatNumber(longitude, 6)}, ${formatNumber(latitude, 6)}`,
    )
    .join("; ");
}

type MeasurementFeature = Feature<Geometry, { kind: string }>;

function makeFeature(geometry: Geometry, kind: string): MeasurementFeature {
  return { type: "Feature", properties: { kind }, geometry };
}

export function createMeasurementTools(
  map: MapLibreMap,
  root: HTMLElement,
): { setEnabled: (enabled: boolean) => void } {
  const widget = root.querySelector<HTMLElement>("#measurement-widget");
  const toggle = root.querySelector<HTMLButtonElement>("#measurement-toggle");
  const panel = root.querySelector<HTMLElement>("#measurement-panel");
  const result = root.querySelector<HTMLElement>("#measurement-result");
  const finishButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="finish"]',
  );
  const cancelButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="cancel"]',
  );
  const clearButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="clear"]',
  );

  if (
    !widget ||
    !toggle ||
    !panel ||
    !result ||
    !finishButton ||
    !cancelButton ||
    !clearButton
  ) {
    throw new Error("No se encontró el control de mediciones 2D.");
  }

  let enabled = true;
  let mode: MeasurementMode | null = null;
  let currentCoordinates: MeasurementCoordinate[] = [];
  let completedFeatures: MeasurementFeature[] = [];

  const updateSource = (): void => {
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    if (!source) {
      return;
    }

    const currentFeatures: MeasurementFeature[] = [];
    if (currentCoordinates.length > 0) {
      currentFeatures.push(
        ...currentCoordinates.map((coordinate) =>
          makeFeature(
            {
              type: "Point",
              coordinates: coordinate,
            },
            "vertex",
          ),
        ),
      );
    }
    if (mode === "line" && currentCoordinates.length >= 2) {
      currentFeatures.push(
        makeFeature({ type: "LineString", coordinates: currentCoordinates }, "line"),
      );
    }
    if (mode === "polygon" && currentCoordinates.length >= 3) {
      currentFeatures.push(
        makeFeature(
          {
            type: "Polygon",
            coordinates: [[...currentCoordinates, currentCoordinates[0]]],
          },
          "polygon",
        ),
      );
    }

    source.setData({
      type: "FeatureCollection",
      features: [...completedFeatures, ...currentFeatures],
    });
  };

  const ensureLayers = (): void => {
    if (!map.getSource(SOURCE_ID)) {
      map.addSource(SOURCE_ID, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
    }
    if (!map.getLayer(FILL_LAYER_ID)) {
      map.addLayer({
        id: FILL_LAYER_ID,
        type: "fill",
        source: SOURCE_ID,
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: {
          "fill-color": "#1c5b4e",
          "fill-opacity": 0.18,
        },
      });
    }
    if (!map.getLayer(LINE_LAYER_ID)) {
      map.addLayer({
        id: LINE_LAYER_ID,
        type: "line",
        source: SOURCE_ID,
        filter: ["==", ["geometry-type"], "LineString"],
        paint: {
          "line-color": "#1c5b4e",
          "line-width": 3,
          "line-dasharray": [2, 1],
        },
      });
    }
    if (!map.getLayer(POINT_LAYER_ID)) {
      map.addLayer({
        id: POINT_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": 5,
          "circle-color": "#ffffff",
          "circle-stroke-color": "#1c5b4e",
          "circle-stroke-width": 2,
        },
      });
    }
    updateSource();
  };

  const resetDrawing = (): void => {
    currentCoordinates = [];
    mode = null;
    for (const button of root.querySelectorAll<HTMLButtonElement>(
      "[data-measure-mode]",
    )) {
      button.setAttribute("aria-pressed", "false");
    }
    map.doubleClickZoom.enable();
    map.getCanvas().style.cursor = "";
    finishButton.disabled = true;
    updateSource();
  };

  const setMode = (nextMode: MeasurementMode): void => {
    if (!enabled) {
      return;
    }
    currentCoordinates = [];
    mode = nextMode;
    for (const button of root.querySelectorAll<HTMLButtonElement>(
      "[data-measure-mode]",
    )) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.measureMode === nextMode),
      );
    }
    finishButton.disabled = true;
    map.doubleClickZoom.disable();
    map.getCanvas().style.cursor = "crosshair";
    result.textContent =
      nextMode === "coordinate"
        ? "Selecciona un punto del mapa para consultar sus coordenadas."
        : nextMode === "line"
          ? "Selecciona al menos dos vértices y pulsa Terminar."
          : "Selecciona al menos tres vértices y pulsa Terminar.";
    updateSource();
  };

  const finish = (): void => {
    if (mode === "line" && currentCoordinates.length >= 2) {
      const length = calculateLineLength(currentCoordinates);
      completedFeatures.push(
        makeFeature(
          { type: "LineString", coordinates: [...currentCoordinates] },
          "line",
        ),
      );
      result.textContent = [
        `Distancia: ${formatDistance(length)}`,
        `Vértices: ${formatVertices(currentCoordinates)}.`,
      ].join(" · ");
    } else if (mode === "polygon" && currentCoordinates.length >= 3) {
      const area = calculatePolygonArea(currentCoordinates);
      const perimeter = calculatePolygonPerimeter(currentCoordinates);
      completedFeatures.push(
        makeFeature(
          {
            type: "Polygon",
            coordinates: [[...currentCoordinates, currentCoordinates[0]]],
          },
          "polygon",
        ),
      );
      result.textContent = [
        `Superficie: ${formatArea(area)}`,
        `Perímetro: ${formatDistance(perimeter)}`,
        `Vértices: ${formatVertices(currentCoordinates)}.`,
      ].join(" · ");
    } else {
      result.textContent = "La geometría no tiene suficientes vértices.";
      return;
    }
    resetDrawing();
  };

  const handleMapClick = (event: MapMouseEvent): void => {
    if (!enabled || !mode) {
      return;
    }
    const coordinate: MeasurementCoordinate = [event.lngLat.lng, event.lngLat.lat];
    if (mode === "coordinate") {
      result.textContent = [
        `Longitud: ${formatNumber(coordinate[0], 6)}`,
        "·",
        `Latitud: ${formatNumber(coordinate[1], 6)} (WGS84).`,
      ].join(" ");
      completedFeatures.push(
        makeFeature({ type: "Point", coordinates: coordinate }, "coordinate"),
      );
      resetDrawing();
      return;
    }
    currentCoordinates.push(coordinate);
    finishButton.disabled =
      (mode === "line" && currentCoordinates.length < 2) ||
      (mode === "polygon" && currentCoordinates.length < 3);
    result.textContent = `${currentCoordinates.length} vértices añadidos.`;
    updateSource();
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && mode) {
      resetDrawing();
      result.textContent = "Medición cancelada.";
    }
  };

  map.on("load", ensureLayers);
  map.on("click", handleMapClick);
  document.addEventListener("keydown", handleKeyDown);

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
  });

  for (const button of root.querySelectorAll<HTMLButtonElement>(
    "[data-measure-mode]",
  )) {
    button.addEventListener("click", () => {
      const nextMode = button.dataset.measureMode;
      if (nextMode === "coordinate" || nextMode === "line" || nextMode === "polygon") {
        setMode(nextMode);
      }
    });
  }

  finishButton.addEventListener("click", finish);
  cancelButton.addEventListener("click", () => {
    resetDrawing();
    result.textContent = "Medición cancelada.";
  });
  clearButton.addEventListener("click", () => {
    resetDrawing();
    completedFeatures = [];
    updateSource();
    result.textContent = "Mediciones eliminadas.";
  });

  return {
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      widget.hidden = !nextEnabled;
      if (!nextEnabled) {
        resetDrawing();
        panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      }
    },
  };
}
