/**
 * Red a pie derivada de los tramos del CDAU: carga, localización de puntos sobre las
 * aristas y distancias recorriendo calles (`public/data/red/cdau-peatonal.json`).
 *
 * Módulo puro, sin DOM ni MapLibre, apto para un Web Worker: los resultados son datos
 * planos que se pueden transferir. Trabaja en metros en EPSG:25830. Ningún resultado
 * usa la línea recta como sustituto de la red; solo el acceso (≤ 50 m) entre el punto
 * y su arista más cercana es recto.
 */
import { projectToUtm30, type MeasurementCoordinate } from "./viewer-measurements-2d";

export const RED_PEATONAL_URL = "./data/red/cdau-peatonal.json";
export const RED_SCHEMA_VERSION = 1;
export const RED_CRS = "EPSG:25830";
/** Distancia máxima (m) entre un punto y la red para poder enlazarlo. */
export const RED_MAX_ACCESS_M = 50;

const DM_PER_M = 10;
const CELL_M = 100;

/** Red en memoria. Coordenadas y longitudes en metros. */
export type RedPeatonal = {
  atribucion: string;
  fechaDatos: string;
  nodeCount: number;
  edgeCount: number;
  /** Componente conexo de cada nodo; 0 es el principal. */
  nodeComponent: Int32Array;
  edgeFrom: Int32Array;
  edgeTo: Int32Array;
  edgeLength: Float64Array;
  edgeTramo: Float64Array;
  /** Vértices de la arista `e`: posiciones `[vertexStart[e], vertexStart[e + 1])`. */
  vertexStart: Int32Array;
  vertexX: Float64Array;
  vertexY: Float64Array;
  vertexEdge: Int32Array;
  /** Aristas incidentes en el nodo `n`: `adjacency[adjacencyStart[n]...]`. */
  adjacencyStart: Int32Array;
  adjacency: Int32Array;
  grid: SegmentGrid;
};

/** Rejilla regular; cada celda lista los segmentos cuya caja la toca. */
type SegmentGrid = {
  minX: number;
  minY: number;
  columns: number;
  rows: number;
  cellStart: Int32Array;
  segments: Int32Array;
};

/** Punto proyectado sobre la arista más cercana. */
export type RedLocation = {
  edge: number;
  /** Metros recorridos por la arista desde su nodo inicial. */
  alongM: number;
  /** Acceso en línea recta entre el punto y la arista. */
  accessM: number;
  x: number;
  y: number;
};

/** Parte de una arista alcanzada, en metros desde su nodo inicial. */
export type RedStretch = {
  edge: number;
  idTramo: number;
  fromM: number;
  toM: number;
  complete: boolean;
};

export type RedReach =
  | { estado: "sin-red-cercana" }
  | {
      estado: "calculado";
      origin: RedLocation;
      maxM: number;
      /** Distancia desde el origen, acceso incluido; `Infinity` si no se alcanza. */
      nodeDistance: Float64Array;
      stretches: RedStretch[];
    };

export type RedDistance =
  | {
      estado: "alcanzable";
      /** Total: acceso del origen + recorrido por la red + acceso del destino. */
      distanceM: number;
      originAccessM: number;
      destinationAccessM: number;
    }
  | { estado: "sin-red-cercana"; extremo: "origen" | "destino" }
  /** El destino está en un componente no conectado con el origen. */
  | { estado: "no-alcanzable" }
  /** Conectado, pero a más de la distancia máxima del cálculo. */
  | { estado: "fuera-de-limite" };

// ---------------------------------------------------------------------------
// Carga y validación
// ---------------------------------------------------------------------------

function fail(reason: string): never {
  throw new Error(`Red a pie no válida: ${reason}`);
}

function record(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(`falta «${name}».`);
  }
  return value as Record<string, unknown>;
}

function integers(
  group: Record<string, unknown>,
  name: string,
  length?: number,
): number[] {
  const values = group[name];
  if (!Array.isArray(values) || !values.every(Number.isSafeInteger)) {
    fail(`«${name}» debe ser un array de enteros.`);
  }
  if (length !== undefined && values.length !== length) {
    fail(`«${name}» tiene ${values.length} valores y se esperaban ${length}.`);
  }
  return values as number[];
}

/** Valida el contenido del fichero y construye la red con sus índices. */
export function parseRedPeatonal(data: unknown): RedPeatonal {
  const root = record(data, "raíz");
  if (root.version_esquema !== RED_SCHEMA_VERSION) {
    fail(`versión de esquema ${String(root.version_esquema)} no admitida.`);
  }
  if (root.crs !== RED_CRS) {
    fail(`CRS ${String(root.crs)} distinto de ${RED_CRS}.`);
  }
  if (root.unidad !== "dm") {
    fail(`unidad ${String(root.unidad)} distinta de dm.`);
  }
  if (typeof root.atribucion !== "string" || typeof root.fecha_datos !== "string") {
    fail("faltan la atribución o la fecha de los datos.");
  }
  const [originX, originY] = integers(root, "origen_coordenadas", 2);
  const nodes = record(root.nodos, "nodos");
  const nodeX = integers(nodes, "x");
  const nodeCount = nodeX.length;
  const nodeY = integers(nodes, "y", nodeCount);
  const nodeComponent = Int32Array.from(integers(nodes, "componente", nodeCount));

  const edges = record(root.aristas, "aristas");
  const from = integers(edges, "desde");
  const edgeCount = from.length;
  if (nodeCount === 0 || edgeCount === 0) {
    fail("no tiene nodos o aristas.");
  }
  const to = integers(edges, "hasta", edgeCount);
  const lengths = integers(edges, "longitud", edgeCount);
  const tramos = integers(edges, "id_tramo", edgeCount);
  const innerCounts = integers(edges, "n_intermedios", edgeCount);
  const inner = integers(edges, "intermedios");
  if (innerCounts.some((count) => count < 0)) {
    fail("hay recuentos de vértices negativos.");
  }
  const innerTotal = innerCounts.reduce((total, count) => total + count, 0);
  if (innerTotal * 2 !== inner.length) {
    fail("los vértices intermedios no coinciden con su recuento.");
  }

  const vertexCount = innerTotal + edgeCount * 2;
  const vertexStart = new Int32Array(edgeCount + 1);
  const vertexX = new Float64Array(vertexCount);
  const vertexY = new Float64Array(vertexCount);
  const vertexEdge = new Int32Array(vertexCount);
  const adjacencyStart = new Int32Array(nodeCount + 1);
  let vertex = 0;
  let cursor = 0;
  for (let edge = 0; edge < edgeCount; edge += 1) {
    const start = from[edge];
    const end = to[edge];
    if (start < 0 || start >= nodeCount || end < 0 || end >= nodeCount) {
      fail(`la arista ${edge} usa un nodo inexistente.`);
    }
    if (nodeComponent[start] !== nodeComponent[end]) {
      fail(`la arista ${edge} une dos componentes distintos.`);
    }
    adjacencyStart[start + 1] += 1;
    adjacencyStart[end + 1] += 1;
    vertexStart[edge] = vertex;
    let x = nodeX[start];
    let y = nodeY[start];
    let geometric = 0;
    for (let step = 0; step < innerCounts[edge] + 2; step += 1) {
      const previousX = x;
      const previousY = y;
      if (step === innerCounts[edge] + 1) {
        x = nodeX[end];
        y = nodeY[end];
      } else if (step > 0) {
        x += inner[cursor];
        y += inner[cursor + 1];
        cursor += 2;
      }
      geometric += Math.hypot(x - previousX, y - previousY);
      vertexX[vertex] = (x + originX) / DM_PER_M;
      vertexY[vertex] = (y + originY) / DM_PER_M;
      vertexEdge[vertex] = edge;
      vertex += 1;
    }
    // La longitud publicada es la geométrica redondeada al dm superior.
    const excess = lengths[edge] - geometric;
    if (lengths[edge] <= 0 || excess < -1e-3 || excess > 1.001) {
      fail(`la longitud de la arista ${edge} no corresponde a su geometría.`);
    }
  }
  vertexStart[edgeCount] = vertex;

  for (let node = 0; node < nodeCount; node += 1) {
    adjacencyStart[node + 1] += adjacencyStart[node];
  }
  const adjacency = new Int32Array(edgeCount * 2);
  const next = adjacencyStart.slice();
  for (let edge = 0; edge < edgeCount; edge += 1) {
    adjacency[next[from[edge]]++] = edge;
    adjacency[next[to[edge]]++] = edge;
  }

  return {
    atribucion: root.atribucion,
    fechaDatos: root.fecha_datos,
    nodeCount,
    edgeCount,
    nodeComponent,
    edgeFrom: Int32Array.from(from),
    edgeTo: Int32Array.from(to),
    edgeLength: Float64Array.from(lengths, (length) => length / DM_PER_M),
    edgeTramo: Float64Array.from(tramos),
    vertexStart,
    vertexX,
    vertexY,
    vertexEdge,
    adjacencyStart,
    adjacency,
    grid: buildGrid(vertexX, vertexY, vertexEdge),
  };
}

export async function loadRedPeatonal(
  url: string = RED_PEATONAL_URL,
  fetchImpl: typeof fetch = fetch,
): Promise<RedPeatonal> {
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`No se pudo cargar la red a pie (HTTP ${response.status}).`);
  }
  return parseRedPeatonal(await response.json());
}

function buildGrid(
  vertexX: Float64Array,
  vertexY: Float64Array,
  vertexEdge: Int32Array,
): SegmentGrid {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < vertexX.length; i += 1) {
    minX = Math.min(minX, vertexX[i]);
    minY = Math.min(minY, vertexY[i]);
    maxX = Math.max(maxX, vertexX[i]);
    maxY = Math.max(maxY, vertexY[i]);
  }
  const columns = Math.floor((maxX - minX) / CELL_M) + 1;
  const rows = Math.floor((maxY - minY) / CELL_M) + 1;

  // Segmento = posición de su primer vértice.
  const forEachCell = (visit: (cell: number, segment: number) => void) => {
    for (let i = 0; i + 1 < vertexX.length; i += 1) {
      if (vertexEdge[i] !== vertexEdge[i + 1]) {
        continue;
      }
      const left = Math.floor((Math.min(vertexX[i], vertexX[i + 1]) - minX) / CELL_M);
      const right = Math.floor((Math.max(vertexX[i], vertexX[i + 1]) - minX) / CELL_M);
      const bottom = Math.floor((Math.min(vertexY[i], vertexY[i + 1]) - minY) / CELL_M);
      const top = Math.floor((Math.max(vertexY[i], vertexY[i + 1]) - minY) / CELL_M);
      for (let row = bottom; row <= top; row += 1) {
        for (let column = left; column <= right; column += 1) {
          visit(row * columns + column, i);
        }
      }
    }
  };

  const cellStart = new Int32Array(columns * rows + 1);
  forEachCell((cell) => {
    cellStart[cell + 1] += 1;
  });
  for (let cell = 0; cell < columns * rows; cell += 1) {
    cellStart[cell + 1] += cellStart[cell];
  }
  const segments = new Int32Array(cellStart[columns * rows]);
  const next = cellStart.slice();
  forEachCell((cell, segment) => {
    segments[next[cell]++] = segment;
  });
  return { minX, minY, columns, rows, cellStart, segments };
}

// ---------------------------------------------------------------------------
// Localización de un punto sobre la red
// ---------------------------------------------------------------------------

/**
 * Proyecta un punto WGS84 `[lon, lat]` sobre la arista más cercana. Devuelve `null` si
 * no hay ninguna a 50 m o menos.
 */
export function locateOnRed(
  red: RedPeatonal,
  coordinate: MeasurementCoordinate,
): RedLocation | null {
  if (!coordinate.every(Number.isFinite)) {
    throw new RangeError("Las coordenadas deben ser números finitos.");
  }
  let point: { x: number; y: number };
  try {
    point = projectToUtm30(coordinate);
  } catch (error) {
    if (error instanceof RangeError) {
      return null; // fuera del huso 30N: no puede haber red cerca
    }
    throw error;
  }
  const { grid, vertexX, vertexY, vertexEdge, vertexStart } = red;
  const column = (x: number) => Math.floor((x - grid.minX) / CELL_M);
  const row = (y: number) => Math.floor((y - grid.minY) / CELL_M);
  const left = Math.max(0, column(point.x - RED_MAX_ACCESS_M));
  const right = Math.min(grid.columns - 1, column(point.x + RED_MAX_ACCESS_M));
  const bottom = Math.max(0, row(point.y - RED_MAX_ACCESS_M));
  const top = Math.min(grid.rows - 1, row(point.y + RED_MAX_ACCESS_M));

  let bestDistance = Infinity;
  let bestSegment = -1;
  let bestX = 0;
  let bestY = 0;
  for (let r = bottom; r <= top; r += 1) {
    for (let c = left; c <= right; c += 1) {
      const cell = r * grid.columns + c;
      for (let k = grid.cellStart[cell]; k < grid.cellStart[cell + 1]; k += 1) {
        const segment = grid.segments[k];
        const ax = vertexX[segment];
        const ay = vertexY[segment];
        const dx = vertexX[segment + 1] - ax;
        const dy = vertexY[segment + 1] - ay;
        const squared = dx * dx + dy * dy;
        const t =
          squared === 0
            ? 0
            : Math.min(
                1,
                Math.max(0, ((point.x - ax) * dx + (point.y - ay) * dy) / squared),
              );
        const x = ax + t * dx;
        const y = ay + t * dy;
        const distance = Math.hypot(point.x - x, point.y - y);
        if (
          distance < bestDistance ||
          (distance === bestDistance && segment < bestSegment)
        ) {
          bestDistance = distance;
          bestSegment = segment;
          bestX = x;
          bestY = y;
        }
      }
    }
  }
  if (bestSegment < 0 || bestDistance > RED_MAX_ACCESS_M) {
    return null;
  }
  const edge = vertexEdge[bestSegment];
  let alongM = Math.hypot(bestX - vertexX[bestSegment], bestY - vertexY[bestSegment]);
  for (let i = vertexStart[edge]; i < bestSegment; i += 1) {
    alongM += Math.hypot(vertexX[i + 1] - vertexX[i], vertexY[i + 1] - vertexY[i]);
  }
  return {
    edge,
    alongM: Math.min(alongM, red.edgeLength[edge]),
    accessM: bestDistance,
    x: bestX,
    y: bestY,
  };
}

// ---------------------------------------------------------------------------
// Dijkstra
// ---------------------------------------------------------------------------

/** Cola de prioridad mínima (montículo binario) de pares distancia-nodo. */
class MinQueue {
  private readonly keys: number[] = [];
  private readonly values: number[] = [];

  get size(): number {
    return this.keys.length;
  }

  push(key: number, value: number): void {
    const { keys, values } = this;
    let index = keys.length;
    keys.push(key);
    values.push(value);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (keys[parent] <= key) {
        break;
      }
      keys[index] = keys[parent];
      values[index] = values[parent];
      index = parent;
    }
    keys[index] = key;
    values[index] = value;
  }

  pop(): { key: number; value: number } {
    const { keys, values } = this;
    const top = { key: keys[0], value: values[0] };
    const key = keys.pop() as number;
    const value = values.pop() as number;
    const size = keys.length;
    if (size > 0) {
      let index = 0;
      for (;;) {
        let child = 2 * index + 1;
        if (child >= size) {
          break;
        }
        if (child + 1 < size && keys[child + 1] < keys[child]) {
          child += 1;
        }
        if (keys[child] >= key) {
          break;
        }
        keys[index] = keys[child];
        values[index] = values[child];
        index = child;
      }
      keys[index] = key;
      values[index] = value;
    }
    return top;
  }
}

/**
 * Distancias por la red desde un punto WGS84 hasta `maxM` metros. El límite incluye el
 * acceso en línea recta del origen.
 */
export function computeRedReach(
  red: RedPeatonal,
  coordinate: MeasurementCoordinate,
  maxM = Infinity,
): RedReach {
  if (Number.isNaN(maxM) || maxM < 0) {
    throw new RangeError("La distancia máxima debe ser un número no negativo.");
  }
  const origin = locateOnRed(red, coordinate);
  if (!origin) {
    return { estado: "sin-red-cercana" };
  }
  const { edgeFrom, edgeTo, edgeLength, adjacencyStart, adjacency } = red;
  const distance = new Float64Array(red.nodeCount).fill(Infinity);
  const queue = new MinQueue();
  const relax = (node: number, candidate: number) => {
    if (candidate <= maxM && candidate < distance[node]) {
      distance[node] = candidate;
      queue.push(candidate, node);
    }
  };
  relax(edgeFrom[origin.edge], origin.accessM + origin.alongM);
  relax(edgeTo[origin.edge], origin.accessM + edgeLength[origin.edge] - origin.alongM);
  const reached = new Set<number>([origin.edge]);
  while (queue.size > 0) {
    const { key, value: node } = queue.pop();
    if (key > distance[node]) {
      continue;
    }
    for (let k = adjacencyStart[node]; k < adjacencyStart[node + 1]; k += 1) {
      const edge = adjacency[k];
      reached.add(edge);
      const other = edgeFrom[edge] === node ? edgeTo[edge] : edgeFrom[edge];
      relax(other, key + edgeLength[edge]);
    }
  }
  return {
    estado: "calculado",
    origin,
    maxM,
    nodeDistance: distance,
    stretches: [...reached]
      .sort((a, b) => a - b)
      .flatMap((edge) => edgeStretches(red, edge, origin, distance, maxM)),
  };
}

/** Partes de una arista alcanzables desde sus extremos o desde el propio origen. */
function edgeStretches(
  red: RedPeatonal,
  edge: number,
  origin: RedLocation,
  distance: Float64Array,
  maxM: number,
): RedStretch[] {
  const length = red.edgeLength[edge];
  const intervals: [number, number][] = [];
  const fromStart = maxM - distance[red.edgeFrom[edge]];
  if (fromStart > 0) {
    intervals.push([0, Math.min(length, fromStart)]);
  }
  if (edge === origin.edge && maxM > origin.accessM) {
    const radius = maxM - origin.accessM;
    intervals.push([
      Math.max(0, origin.alongM - radius),
      Math.min(length, origin.alongM + radius),
    ]);
  }
  const fromEnd = maxM - distance[red.edgeTo[edge]];
  if (fromEnd > 0) {
    intervals.push([Math.max(0, length - fromEnd), length]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const [start, end] of intervals) {
    const last = merged.at(-1);
    if (last && start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged.map(([fromM, toM]) => ({
    edge,
    idTramo: red.edgeTramo[edge],
    fromM,
    toM,
    complete: fromM === 0 && toM === length,
  }));
}

/** Distancia por la red desde el origen de `reach` hasta un punto WGS84. */
export function redDistanceTo(
  red: RedPeatonal,
  reach: RedReach,
  coordinate: MeasurementCoordinate,
): RedDistance {
  if (reach.estado === "sin-red-cercana") {
    return { estado: "sin-red-cercana", extremo: "origen" };
  }
  const destination = locateOnRed(red, coordinate);
  if (!destination) {
    return { estado: "sin-red-cercana", extremo: "destino" };
  }
  const { origin, nodeDistance, maxM } = reach;
  const { edge, alongM, accessM } = destination;
  const component = (e: number) => red.nodeComponent[red.edgeFrom[e]];
  if (component(edge) !== component(origin.edge)) {
    return { estado: "no-alcanzable" };
  }
  let toEdge = Math.min(
    nodeDistance[red.edgeFrom[edge]] + alongM,
    nodeDistance[red.edgeTo[edge]] + red.edgeLength[edge] - alongM,
  );
  if (edge === origin.edge) {
    toEdge = Math.min(toEdge, origin.accessM + Math.abs(alongM - origin.alongM));
  }
  const distanceM = toEdge + accessM;
  if (distanceM > maxM || distanceM === Infinity) {
    return { estado: "fuera-de-limite" };
  }
  return {
    estado: "alcanzable",
    distanceM,
    originAccessM: origin.accessM,
    destinationAccessM: accessM,
  };
}
