/**
 * Geometría plana en ETRS89 / UTM 30N (EPSG:25830), común a Mediciones y a la zona
 * dibujada del Gemelo urbano. Lógica pura, sin DOM ni mapa.
 */
export type MeasurementCoordinate = [number, number];

export type ProjectedCoordinate = { x: number; y: number };

const WGS84_A = 6_378_137;
const GRS80_F = 1 / 298.257222101;
const GRS80_E2 = GRS80_F * (2 - GRS80_F);
const GRS80_EP2 = GRS80_E2 / (1 - GRS80_E2);
// ETRS89 / UTM zone 30N (EPSG:25830), using the GRS80 ellipsoid.
// MapLibre WGS84 coordinates are treated as ETRS89 at urban visor scale.
// This transform is intentionally limited to the Córdoba UTM30 working area.
const UTM30_CENTRAL_MERIDIAN = (-3 * Math.PI) / 180;
const UTM_SCALE_FACTOR = 0.9996;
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

export function planarDistance(
  start: ProjectedCoordinate,
  end: ProjectedCoordinate,
): number {
  return Math.hypot(end.x - start.x, end.y - start.y);
}

export function projectCoordinates(
  coordinates: MeasurementCoordinate[],
): ProjectedCoordinate[] {
  return coordinates.map(projectToUtm30);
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

/** Polígono o multipolígono GeoJSON: anillo exterior primero y huecos después. */
export type GeometriaPoligonal =
  | { type: "Polygon"; coordinates: readonly MeasurementCoordinate[][] }
  | { type: "MultiPolygon"; coordinates: readonly MeasurementCoordinate[][][] };

/**
 * Centroide ponderado por área, con los huecos restados y todas las partes, como
 * `centroid` en el pipeline. No es el centro del rectángulo envolvente. Las
 * coordenadas se restan a un origen local para no perder precisión.
 */
export function centroideUtm30(geometry: GeometriaPoligonal): ProjectedCoordinate {
  const poligonos =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const origen = projectToUtm30(poligonos[0]![0]![0]!);
  let area = 0;
  let momentoX = 0;
  let momentoY = 0;
  for (const anillos of poligonos) {
    anillos.forEach((anillo, indice) => {
      const puntos = projectCoordinates([...anillo]).map(({ x, y }) => ({
        x: x - origen.x,
        y: y - origen.y,
      }));
      let dobleArea = 0;
      let x = 0;
      let y = 0;
      puntos.forEach((actual, i) => {
        const siguiente = puntos[(i + 1) % puntos.length]!;
        const cruz = actual.x * siguiente.y - siguiente.x * actual.y;
        dobleArea += cruz;
        x += (actual.x + siguiente.x) * cruz;
        y += (actual.y + siguiente.y) * cruz;
      });
      // El exterior suma y los huecos restan, sea cual sea el sentido del anillo.
      const signo = (dobleArea < 0 ? -1 : 1) * (indice === 0 ? 1 : -1);
      area += (signo * dobleArea) / 2;
      momentoX += (signo * x) / 6;
      momentoY += (signo * y) / 6;
    });
  }
  return area === 0
    ? origen
    : { x: origen.x + momentoX / area, y: origen.y + momentoY / area };
}

/** Punto dentro de un polígono sin huecos, por cruce de lados. */
export function puntoEnPoligono(
  punto: ProjectedCoordinate,
  vertices: readonly ProjectedCoordinate[],
): boolean {
  let dentro = false;
  vertices.forEach((a, indice) => {
    const b = vertices[(indice + 1) % vertices.length]!;
    if (
      a.y > punto.y !== b.y > punto.y &&
      punto.x < a.x + ((punto.y - a.y) / (b.y - a.y)) * (b.x - a.x)
    ) {
      dentro = !dentro;
    }
  });
  return dentro;
}
