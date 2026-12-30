import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import { enfocarControl } from "./viewer-focus";

export type MeasurementCoordinate = [number, number];
export type MeasurementMode = "coordinate" | "distance" | "line" | "polygon";

type ProjectedCoordinate = { x: number; y: number };

const WGS84_A = 6_378_137;
const GRS80_F = 1 / 298.257222101;
const GRS80_E2 = GRS80_F * (2 - GRS80_F);
const GRS80_EP2 = GRS80_E2 / (1 - GRS80_E2);
// ETRS89 / UTM zone 30N (EPSG:25830), using the GRS80 ellipsoid.
// MapLibre WGS84 coordinates are treated as ETRS89 at urban visor scale.
// This transform is intentionally limited to the Córdoba UTM30 working area.
const UTM30_CENTRAL_MERIDIAN = (-3 * Math.PI) / 180;
const UTM_SCALE_FACTOR = 0.9996;
const SOURCE_ID = "measurement-2d";
const LINE_LAYER_ID = "measurement-2d-line";
const FILL_LAYER_ID = "measurement-2d-fill";
const POINT_LAYER_ID = "measurement-2d-point";

export function projectToUtm30(coordinate: MeasurementCoordinate): ProjectedCoordinate {
  const [longitude, latitude] = coordinate;
  if (longitude < -6 || longitude > 0 || latitude < 0 || latitude > 84) {
    throw new RangeError("La medición planimétrica está limitada a UTM zona 30N.");
  }
  const latitudeRadians = (latitude * Math.PI) / 180;
  const longitudeRadians = (longitude * Math.PI) / 180;
  const sinLatitude = Math.sin(latitudeRadians);
  const cosLatitude = Math.cos(latitudeRadians);
  const tanLatitude = Math.tan(latitudeRadians);
  const radius = WGS84_A / Math.sqrt(1 - GRS80_E2 * sinLatitude * sinLatitude);
  const tangentSquared = tanLatitude * tanLatitude;
  const cosineTerm = GRS80_EP2 * cosLatitude * cosLatitude;
  const deltaLongitude = cosLatitude * (longitudeRadians - UTM30_CENTRAL_MERIDIAN);
  const e4 = GRS80_E2 * GRS80_E2;
  const e6 = e4 * GRS80_E2;

  const meridianArc =
    WGS84_A *
    ((1 - GRS80_E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * latitudeRadians -
      ((3 * GRS80_E2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) *
        Math.sin(2 * latitudeRadians) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * latitudeRadians) -
      ((35 * e6) / 3072) * Math.sin(6 * latitudeRadians));

  const x =
    500_000 +
    UTM_SCALE_FACTOR *
      radius *
      (deltaLongitude +
        ((1 - tangentSquared + cosineTerm) * deltaLongitude ** 3) / 6 +
        ((5 -
          18 * tangentSquared +
          tangentSquared ** 2 +
          72 * cosineTerm -
          58 * GRS80_EP2) *
          deltaLongitude ** 5) /
          120);

  const y =
    UTM_SCALE_FACTOR *
    (meridianArc +
      radius *
        tanLatitude *
        (deltaLongitude ** 2 / 2 +
          ((5 - tangentSquared + 9 * cosineTerm + 4 * cosineTerm ** 2) *
            deltaLongitude ** 4) /
            24 +
          ((61 -
            58 * tangentSquared +
            tangentSquared ** 2 +
            600 * cosineTerm -
            330 * GRS80_EP2) *
            deltaLongitude ** 6) /
            720));

  return { x, y };
}

function planarDistance(start: ProjectedCoordinate, end: ProjectedCoordinate): number {
  return Math.hypot(end.x - start.x, end.y - start.y);
}

function projectCoordinates(
  coordinates: MeasurementCoordinate[],
): ProjectedCoordinate[] {
  return coordinates.map(projectToUtm30);
}

export function calculateLineLength(coordinates: MeasurementCoordinate[]): number {
  const projected = projectCoordinates(coordinates);
  return projected.slice(1).reduce((total, coordinate, index) => {
    return total + planarDistance(projected[index], coordinate);
  }, 0);
}

export function calculatePolygonPerimeter(
  coordinates: MeasurementCoordinate[],
): number {
  if (coordinates.length < 3) {
    return 0;
  }
  const projected = projectCoordinates(coordinates);
  return (
    calculateLineLength(coordinates) +
    planarDistance(projected[projected.length - 1], projected[0])
  );
}

export function calculatePolygonArea(coordinates: MeasurementCoordinate[]): number {
  if (coordinates.length < 3) {
    return 0;
  }
  const projected = projectCoordinates(coordinates);
  let twiceArea = 0;
  for (let index = 0; index < projected.length; index += 1) {
    const current = projected[index];
    const next = projected[(index + 1) % projected.length];
    twiceArea += current.x * next.y - next.x * current.y;
  }
  return Math.abs(twiceArea) / 2;
}

function orientation(
  a: ProjectedCoordinate,
  b: ProjectedCoordinate,
  c: ProjectedCoordinate,
): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(
  a: ProjectedCoordinate,
  b: ProjectedCoordinate,
  point: ProjectedCoordinate,
): boolean {
  const epsilon = 0.001;
  return (
    point.x >= Math.min(a.x, b.x) - epsilon &&
    point.x <= Math.max(a.x, b.x) + epsilon &&
    point.y >= Math.min(a.y, b.y) - epsilon &&
    point.y <= Math.max(a.y, b.y) + epsilon
  );
}

function segmentsIntersect(
  a: ProjectedCoordinate,
  b: ProjectedCoordinate,
  c: ProjectedCoordinate,
  d: ProjectedCoordinate,
): boolean {
  const epsilon = 0.001;
  const first = orientation(a, b, c);
  const second = orientation(a, b, d);
  const third = orientation(c, d, a);
  const fourth = orientation(c, d, b);

  if (first * second < 0 && third * fourth < 0) {
    return true;
  }
  return (
    (Math.abs(first) <= epsilon && onSegment(a, b, c)) ||
    (Math.abs(second) <= epsilon && onSegment(a, b, d)) ||
    (Math.abs(third) <= epsilon && onSegment(c, d, a)) ||
    (Math.abs(fourth) <= epsilon && onSegment(c, d, b))
  );
}

export function isValidSimplePolygon(coordinates: MeasurementCoordinate[]): boolean {
  if (coordinates.length < 3) {
    return false;
  }

  const projected = projectCoordinates(coordinates);
  const distinct = new Set(
    projected.map(({ x, y }) => `${x.toFixed(3)},${y.toFixed(3)}`),
  );
  if (distinct.size < 3) {
    return false;
  }

  for (let index = 0; index < projected.length; index += 1) {
    const next = (index + 1) % projected.length;
    if (planarDistance(projected[index], projected[next]) < 0.001) {
      return false;
    }
  }

  for (let first = 0; first < projected.length; first += 1) {
    const firstNext = (first + 1) % projected.length;
    for (let second = first + 1; second < projected.length; second += 1) {
      const secondNext = (second + 1) % projected.length;
      if (first === second || firstNext === second || secondNext === first) {
        continue;
      }
      if (
        segmentsIntersect(
          projected[first],
          projected[firstNext],
          projected[second],
          projected[secondNext],
        )
      ) {
        return false;
      }
    }
  }

  return calculatePolygonArea(coordinates) > 0.01;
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

/** Metros con dos decimales y sin separador de millares (X e Y de UTM). */
function formatMetres(value: number): string {
  return new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(value);
}

/** «X, Y» en ETRS89 / UTM 30N (EPSG:25830); `null` fuera de la zona de trabajo. */
export function formatUtm30(coordinate: MeasurementCoordinate): string | null {
  try {
    const { x, y } = projectToUtm30(coordinate);
    return `${formatMetres(x)}, ${formatMetres(y)}`;
  } catch {
    return null;
  }
}

function formatVerticesUtm30(coordinates: MeasurementCoordinate[]): string | null {
  const vertices = coordinates.map(formatUtm30);
  return vertices.every((vertex) => vertex !== null) ? vertices.join("; ") : null;
}

/** Línea «Vértices» en WGS84 y, si procede, en EPSG:25830. */
function describeVertices(coordinates: MeasurementCoordinate[]): string {
  const utm = formatVerticesUtm30(coordinates);
  return [
    `Vértices (WGS84): ${formatVertices(coordinates)}.`,
    ...(utm ? [`Vértices (EPSG:25830): ${utm}.`] : []),
  ].join("\n");
}

/** Texto de una coordenada en WGS84 y EPSG:25830, para el resultado y el portapapeles. */
export function describeCoordinate(coordinate: MeasurementCoordinate): string[] {
  const utm = formatUtm30(coordinate);
  return [
    `WGS84 (EPSG:4326): ${formatNumber(coordinate[0], 6)}, ${formatNumber(coordinate[1], 6)}`,
    utm
      ? `ETRS89 / UTM 30N (EPSG:25830): ${utm}`
      : "Fuera de la zona UTM 30N: sin coordenadas EPSG:25830.",
  ];
}

type MeasurementGeometry =
  | { type: "Point"; coordinates: MeasurementCoordinate }
  | { type: "LineString"; coordinates: MeasurementCoordinate[] }
  | { type: "Polygon"; coordinates: MeasurementCoordinate[][] };

type MeasurementFeature = {
  type: "Feature";
  properties: { kind: string };
  geometry: MeasurementGeometry;
};

function makeFeature(geometry: MeasurementGeometry, kind: string): MeasurementFeature {
  return { type: "Feature", properties: { kind }, geometry };
}

export function createMeasurementTools(
  map: MapLibreMap,
  root: HTMLElement,
): { setEnabled: (enabled: boolean) => void; isActive: () => boolean } {
  const toolsGroup = root.querySelector<HTMLElement>("#measurement-tools-2d");
  const context = root.querySelector<HTMLElement>("#measurement-context");
  const result = root.querySelector<HTMLElement>("#measurement-result");
  const finishButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="finish"]',
  );
  const undoButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="undo"]',
  );
  const cancelButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="cancel"]',
  );
  const clearButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="clear"]',
  );
  const copyButton = root.querySelector<HTMLButtonElement>(
    '[data-measure-action="copy"]',
  );

  if (
    !toolsGroup ||
    !context ||
    !result ||
    !finishButton ||
    !undoButton ||
    !cancelButton ||
    !clearButton ||
    !copyButton
  ) {
    throw new Error("No se encontró el control de mediciones 2D.");
  }

  let enabled = true;
  let mode: MeasurementMode | null = null;
  let currentCoordinates: MeasurementCoordinate[] = [];
  let completedFeatures: MeasurementFeature[] = [];
  let lastCoordinate: MeasurementCoordinate | null = null;

  const updateContextVisibility = (): void => {
    const hasContext =
      mode !== null || completedFeatures.length > 0 || lastCoordinate !== null;
    context.hidden = !enabled || !hasContext;
  };

  /**
   * Al operar con el panel, este puede ocultarse o el botón pulsado deshabilitarse con
   * el foco dentro: vuelve al botón que abre el menú. Si el foco está en otro sitio (por ejemplo, el mapa), no se mueve.
   */
  const devolverFoco = (focoPrevio: Element | null): void => {
    const perdido =
      !focoPrevio ||
      focoPrevio === document.body ||
      (focoPrevio instanceof HTMLButtonElement && focoPrevio.disabled) ||
      (context.hidden && context.contains(focoPrevio));
    if (perdido) {
      enfocarControl(root, root.querySelector<HTMLElement>("[data-measure-mode]"));
    }
  };

  const updateSource = (): void => {
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    if (!source) {
      return;
    }

    const currentFeatures: MeasurementFeature[] = [];
    if (currentCoordinates.length > 0) {
      currentFeatures.push(
        ...currentCoordinates.map((coordinate) =>
          makeFeature({ type: "Point", coordinates: coordinate }, "vertex"),
        ),
      );
    }
    if ((mode === "line" || mode === "distance") && currentCoordinates.length >= 2) {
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

  const updateFinishState = (): void => {
    finishButton.disabled =
      !mode ||
      mode === "coordinate" ||
      (mode === "line" && currentCoordinates.length < 2) ||
      (mode === "polygon" && currentCoordinates.length < 3) ||
      mode === "distance";
    undoButton.disabled = currentCoordinates.length === 0;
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
    updateFinishState();
    updateSource();
    updateContextVisibility();
  };

  const setMode = (nextMode: MeasurementMode): void => {
    if (!enabled) {
      return;
    }
    if (mode === nextMode) {
      resetDrawing();
      result.textContent = "Medición cancelada.";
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
    map.doubleClickZoom.disable();
    map.getCanvas().style.cursor = "crosshair";
    updateFinishState();
    result.textContent =
      nextMode === "coordinate"
        ? "Selecciona un punto para consultar sus coordenadas WGS84."
        : nextMode === "distance"
          ? "Selecciona dos puntos para medir la distancia."
          : nextMode === "line"
            ? "Añade dos o más vértices y pulsa Terminar."
            : "Añade al menos tres vértices y pulsa Terminar.";
    updateSource();
    updateContextVisibility();
  };

  const finish = (): void => {
    if (mode === "distance" && currentCoordinates.length === 2) {
      const distance = calculateLineLength(currentCoordinates);
      completedFeatures.push(
        makeFeature(
          { type: "LineString", coordinates: [...currentCoordinates] },
          "distance",
        ),
      );
      result.textContent = `Distancia: ${formatDistance(distance)}\n${describeVertices(currentCoordinates)}`;
    } else if (mode === "line" && currentCoordinates.length >= 2) {
      const length = calculateLineLength(currentCoordinates);
      completedFeatures.push(
        makeFeature(
          { type: "LineString", coordinates: [...currentCoordinates] },
          "line",
        ),
      );
      result.textContent = `Longitud: ${formatDistance(length)}\n${describeVertices(currentCoordinates)}`;
    } else if (mode === "polygon" && currentCoordinates.length >= 3) {
      if (!isValidSimplePolygon(currentCoordinates)) {
        result.textContent =
          "Polígono no válido: revisa vértices repetidos o cruces entre lados.";
        return;
      }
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
        describeVertices(currentCoordinates),
      ].join("\n");
    } else {
      result.textContent = "La geometría no tiene suficientes vértices.";
      return;
    }
    resetDrawing();
  };

  const undo = (): void => {
    if (!mode || currentCoordinates.length === 0) {
      return;
    }
    currentCoordinates.pop();
    updateFinishState();
    updateSource();
    result.textContent = `Último vértice eliminado. ${currentCoordinates.length} vértices restantes.`;
  };

  const handleMapClick = (event: MapMouseEvent): void => {
    if (!enabled || !mode) {
      return;
    }
    const coordinate: MeasurementCoordinate = [event.lngLat.lng, event.lngLat.lat];
    if (mode === "coordinate") {
      lastCoordinate = coordinate;
      copyButton.disabled = false;
      result.textContent = describeCoordinate(coordinate).join("\n");
      completedFeatures.push(
        makeFeature({ type: "Point", coordinates: coordinate }, "coordinate"),
      );
      resetDrawing();
      return;
    }
    try {
      projectToUtm30(coordinate);
    } catch {
      result.textContent =
        "Las mediciones métricas están limitadas al ámbito UTM zona 30N.";
      return;
    }
    currentCoordinates.push(coordinate);
    updateFinishState();
    updateSource();
    if (mode === "distance" && currentCoordinates.length === 2) {
      finish();
      return;
    }
    result.textContent = `${currentCoordinates.length} vértices añadidos.`;
  };

  /**
   * Intro y Retroceso son atajos del mapa: si el foco está en otro control, la tecla es
   * suya. El botón del menú es la excepción, porque retiene el foco al elegir herramienta.
   */
  const teclaDeOtroControl = (event: KeyboardEvent): boolean => {
    const control =
      event.target instanceof Element
        ? event.target.closest(
            "button, a, input, select, textarea, summary, [contenteditable]",
          )
        : null;
    return control !== null && !control.matches('[aria-controls="menu-mediciones"]');
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (!mode) {
      return;
    }
    if (event.key === "Escape") {
      const focoPrevio = document.activeElement;
      resetDrawing();
      result.textContent = "Medición cancelada.";
      devolverFoco(focoPrevio);
    } else if (teclaDeOtroControl(event)) {
      return;
    } else if (event.key === "Backspace") {
      event.preventDefault();
      undo();
    } else if (event.key === "Enter" && !finishButton.disabled) {
      // El foco sigue en el botón del menú: Intro termina la medida, no lo reabre.
      event.preventDefault();
      finish();
    }
  };

  map.on("load", ensureLayers);
  map.on("click", handleMapClick);
  document.addEventListener("keydown", handleKeyDown);

  for (const button of root.querySelectorAll<HTMLButtonElement>(
    "[data-measure-mode]",
  )) {
    button.addEventListener("click", () => {
      const nextMode = button.dataset.measureMode;
      if (
        nextMode === "coordinate" ||
        nextMode === "distance" ||
        nextMode === "line" ||
        nextMode === "polygon"
      ) {
        setMode(nextMode);
      }
    });
  }

  finishButton.addEventListener("click", () => {
    const focoPrevio = document.activeElement;
    finish();
    devolverFoco(focoPrevio);
  });
  undoButton.addEventListener("click", () => {
    const focoPrevio = document.activeElement;
    undo();
    devolverFoco(focoPrevio);
  });
  cancelButton.addEventListener("click", () => {
    const focoPrevio = document.activeElement;
    resetDrawing();
    result.textContent = "Medición cancelada.";
    devolverFoco(focoPrevio);
  });
  clearButton.addEventListener("click", () => {
    const focoPrevio = document.activeElement;
    resetDrawing();
    completedFeatures = [];
    lastCoordinate = null;
    copyButton.disabled = true;
    updateSource();
    updateContextVisibility();
    result.textContent = "Mediciones eliminadas.";
    devolverFoco(focoPrevio);
  });
  copyButton.addEventListener("click", () => {
    if (!lastCoordinate) {
      return;
    }
    const text = describeCoordinate(lastCoordinate).join("\n");
    if (!navigator.clipboard?.writeText) {
      result.textContent = "El portapapeles no está disponible en este contexto.";
      return;
    }
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        result.textContent = "Coordenadas copiadas al portapapeles.";
      })
      .catch(() => {
        result.textContent = "No se pudieron copiar las coordenadas.";
      });
  });

  updateFinishState();
  updateContextVisibility();

  return {
    /** Verdadero mientras hay una herramienta de medición que consume el clic. */
    isActive: (): boolean => enabled && mode !== null,
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      toolsGroup.hidden = !nextEnabled;
      if (!nextEnabled) {
        resetDrawing();
        context.hidden = true;
      } else {
        updateContextVisibility();
      }
    },
  };
}
