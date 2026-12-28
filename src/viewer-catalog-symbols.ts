/**
 * Simbología de las capas del catálogo: imágenes de tramas y formas de punto y
 * datos de las etiquetas. Funciones puras, sin canvas ni mapa.
 */
import { textoAtributo } from "./viewer-catalog-text";

export const FORMAS_PUNTO = [
  { id: "circulo", nombre: "Círculo" },
  { id: "cuadrado", nombre: "Cuadrado" },
  { id: "triangulo", nombre: "Triángulo" },
  { id: "rombo", nombre: "Rombo" },
] as const;
export type FormaPunto = (typeof FORMAS_PUNTO)[number]["id"];

export const TRAMAS = [
  { id: "solido", nombre: "Sólido" },
  { id: "diagonal-derecha", nombre: "Diagonal derecha" },
  { id: "diagonal-izquierda", nombre: "Diagonal izquierda" },
  { id: "horizontal", nombre: "Horizontal" },
  { id: "vertical", nombre: "Vertical" },
  { id: "cruzada", nombre: "Cruzada" },
  { id: "puntos", nombre: "Puntos" },
] as const;
export type Trama = (typeof TRAMAS)[number]["id"];

export const TAMANO_PUNTO = { min: 3, max: 16, defecto: 5 } as const;
export const TAMANO_ETIQUETA = { min: 10, max: 24, defecto: 12 } as const;
export const MAX_CARACTERES_ETIQUETA = 60;
/** Densidad de las imágenes generadas (píxeles de imagen por píxel CSS). */
export const PIXEL_RATIO = 2;
export const ANCHO_BORDE_PUNTO = 1.5;
/**
 * MapLibre falla con más de 32 768 símbolos en una tesela. En capas de puntos
 * mayores, formas y etiquetas solo se dibujan de cerca.
 */
export const MAX_PUNTOS_SIN_ZOOM_MINIMO = 30000;
export const ZOOM_MINIMO_FORMA = 13;
export const ZOOM_MINIMO_ETIQUETA = 14;

export type Imagen = { width: number; height: number; data: Uint8Array };

type Rgb = [number, number, number];

const rgb = (hex: string): Rgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const PERIODO = 16;
const GROSOR = 3;
const modulo = (n: number): number => ((n % PERIODO) + PERIODO) % PERIODO;

function enTrama(trama: Trama, x: number, y: number): boolean {
  switch (trama) {
    case "diagonal-derecha":
      return modulo(x + y) < GROSOR;
    case "diagonal-izquierda":
      return modulo(x - y) < GROSOR;
    case "horizontal":
      return modulo(y) < GROSOR;
    case "vertical":
      return modulo(x) < GROSOR;
    case "cruzada":
      return modulo(x + y) < GROSOR || modulo(x - y) < GROSOR;
    case "puntos":
      return Math.hypot(x + 0.5 - PERIODO / 2, y + 0.5 - PERIODO / 2) <= 3.5;
    default:
      return true;
  }
}

/** Mosaico repetible de una trama; la transparencia la aplica la capa. */
export function imagenTrama(trama: Trama, color: string): Imagen {
  const data = new Uint8Array(PERIODO * PERIODO * 4);
  const [r, g, b] = rgb(color);
  for (let y = 0; y < PERIODO; y += 1) {
    for (let x = 0; x < PERIODO; x += 1) {
      if (enTrama(trama, x, y)) data.set([r, g, b, 255], (y * PERIODO + x) * 4);
    }
  }
  return { width: PERIODO, height: PERIODO, data };
}

type Punto = [number, number];

/** Vértices (centrados en el origen) de una forma del «radio» indicado. */
function vertices(forma: FormaPunto, radio: number): Punto[] | null {
  if (forma === "cuadrado") {
    const l = radio * 0.9;
    return [
      [-l, -l],
      [l, -l],
      [l, l],
      [-l, l],
    ];
  }
  if (forma === "rombo") {
    const d = radio * 1.25;
    return [
      [0, -d],
      [d, 0],
      [0, d],
      [-d, 0],
    ];
  }
  if (forma === "triangulo") {
    const d = radio * 1.3;
    return [
      [0, -d],
      [d * 0.866, d * 0.5],
      [-d * 0.866, d * 0.5],
    ];
  }
  return null;
}

function distanciaSegmento(p: Punto, a: Punto, b: Punto): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const largo = dx * dx + dy * dy;
  const t =
    largo === 0
      ? 0
      : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / largo));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Regla par-impar sobre todos los anillos. */
function dentroDe(p: Punto, anillos: Punto[][]): boolean {
  let dentro = false;
  for (const anillo of anillos) {
    for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i, i += 1) {
      const a = anillo[i] as Punto;
      const b = anillo[j] as Punto;
      if (
        a[1] > p[1] !== b[1] > p[1] &&
        p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
      ) {
        dentro = !dentro;
      }
    }
  }
  return dentro;
}

/** Distancia al borde; deja de medir en cuanto no puede superar `umbral`. */
function distanciaBorde(p: Punto, anillos: Punto[][], umbral = -1): number {
  let minima = Infinity;
  for (const anillo of anillos) {
    for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i, i += 1) {
      minima = Math.min(
        minima,
        distanciaSegmento(p, anillo[i] as Punto, anillo[j] as Punto),
      );
      if (minima <= umbral) return minima;
    }
  }
  return minima;
}

/** Distancia con signo a los anillos: positiva dentro. */
function distanciaAnillos(p: Punto, anillos: Punto[][]): number {
  const distancia = distanciaBorde(p, anillos);
  return dentroDe(p, anillos) ? distancia : -distancia;
}

export type EstiloPunto = {
  forma: FormaPunto;
  radio: number;
  relleno: string;
  contorno: string;
  opacidadRelleno: number;
  opacidadContorno: number;
};

/** Icono de punto con relleno y borde exterior, suavizado por supermuestreo. */
export function imagenPunto(estilo: EstiloPunto): Imagen {
  const extremo = estilo.radio * 1.3 + ANCHO_BORDE_PUNTO + 1;
  const lado = Math.ceil(extremo * 2 * PIXEL_RATIO);
  const data = new Uint8Array(lado * lado * 4);
  const poligono = vertices(estilo.forma, estilo.radio);
  const relleno = rgb(estilo.relleno);
  const contorno = rgb(estilo.contorno);
  const MUESTRAS = 3;
  for (let y = 0; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      let alfa = 0;
      const color: Rgb = [0, 0, 0];
      for (let i = 0; i < MUESTRAS * MUESTRAS; i += 1) {
        const p: Punto = [
          (x + ((i % MUESTRAS) + 0.5) / MUESTRAS - lado / 2) / PIXEL_RATIO,
          (y + (Math.floor(i / MUESTRAS) + 0.5) / MUESTRAS - lado / 2) / PIXEL_RATIO,
        ];
        const distancia = poligono
          ? distanciaAnillos(p, [poligono])
          : estilo.radio - Math.hypot(p[0], p[1]);
        if (distancia < -ANCHO_BORDE_PUNTO) continue;
        const interior = distancia >= 0;
        const a = interior ? estilo.opacidadRelleno : estilo.opacidadContorno;
        const c = interior ? relleno : contorno;
        alfa += a;
        color[0] += c[0] * a;
        color[1] += c[1] * a;
        color[2] += c[2] * a;
      }
      if (alfa === 0) continue;
      data.set(
        [
          Math.round(color[0] / alfa),
          Math.round(color[1] / alfa),
          Math.round(color[2] / alfa),
          Math.round((alfa / (MUESTRAS * MUESTRAS)) * 255),
        ],
        (y * lado + x) * 4,
      );
    }
  }
  return { width: lado, height: lado, data };
}

// ---- Punto de etiqueta ------------------------------------------------------

function areaAnillo(anillo: Punto[]): number {
  let suma = 0;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i, i += 1) {
    const a = anillo[j] as Punto;
    const b = anillo[i] as Punto;
    suma += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(suma) / 2;
}

const areaPoligono = (anillos: Punto[][]): number =>
  anillos.reduce((total, anillo, i) => total + (i ? -1 : 1) * areaAnillo(anillo), 0);

/**
 * Punto interior alejado de los bordes (aproximación del polo de inaccesibilidad)
 * de un polígono. Solo sirve para colocar la etiqueta.
 */
function puntoInteriorPoligono(coordenadas: GeoJSON.Position[][]): Punto | null {
  const exterior = coordenadas[0];
  if (!exterior || exterior.length < 3) return null;
  // Se corrige la longitud para que las distancias sean comparables en ambos ejes.
  const factor = Math.cos(((exterior[0]?.[1] ?? 0) * Math.PI) / 180) || 1;
  const anillos = coordenadas.map((anillo) =>
    anillo.map((c): Punto => [(c[0] as number) * factor, c[1] as number]),
  );
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of anillos[0] as Punto[]) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  let mejor: Punto = [(minX + maxX) / 2, (minY + maxY) / 2];
  let distancia = distanciaAnillos(mejor, anillos);
  const probar = (p: Punto): void => {
    // Fuera del polígono no hay mejora posible si ya se tiene un punto interior.
    const dentro = dentroDe(p, anillos);
    if (!dentro && distancia > 0) return;
    const borde = distanciaBorde(p, anillos, dentro ? distancia : -1);
    const d = dentro ? borde : -borde;
    if (d > distancia) {
      mejor = p;
      distancia = d;
    }
  };
  const REJILLA = 12;
  let pasoX = (maxX - minX) / REJILLA;
  let pasoY = (maxY - minY) / REJILLA;
  for (let i = 0; i < REJILLA; i += 1) {
    for (let j = 0; j < REJILLA; j += 1) {
      probar([minX + (i + 0.5) * pasoX, minY + (j + 0.5) * pasoY]);
    }
  }
  // Polígonos muy finos pueden escapar a la rejilla: centros de los tramos
  // interiores de unas líneas horizontales.
  if (distancia <= 0) {
    for (let j = 0; j < REJILLA; j += 1) {
      const y = minY + (j + 0.5) * pasoY;
      const cortes: number[] = [];
      for (const anillo of anillos) {
        for (let i = 0, k = anillo.length - 1; i < anillo.length; k = i, i += 1) {
          const a = anillo[i] as Punto;
          const b = anillo[k] as Punto;
          if (a[1] > y !== b[1] > y) {
            cortes.push(((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]);
          }
        }
      }
      cortes.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cortes.length; i += 2) {
        probar([((cortes[i] as number) + (cortes[i + 1] as number)) / 2, y]);
      }
    }
  }
  for (let vuelta = 0; vuelta < 5; vuelta += 1) {
    pasoX /= 2;
    pasoY /= 2;
    const [cx, cy] = mejor;
    for (const dx of [-1, 0, 1]) {
      for (const dy of [-1, 0, 1]) probar([cx + dx * pasoX, cy + dy * pasoY]);
    }
  }
  return [mejor[0] / factor, mejor[1]];
}

/** Los puntos no dependen del campo: se calculan una vez por geometría. */
const puntosCalculados = new WeakMap<GeoJSON.Geometry, [number, number] | null>();

/** Punto interior de la parte de mayor superficie de un (multi)polígono. */
export function puntoInterior(
  geometria: GeoJSON.Polygon | GeoJSON.MultiPolygon,
): [number, number] | null {
  let punto = puntosCalculados.get(geometria);
  if (punto === undefined) {
    punto = calcularPuntoInterior(geometria);
    puntosCalculados.set(geometria, punto);
  }
  return punto;
}

function calcularPuntoInterior(
  geometria: GeoJSON.Polygon | GeoJSON.MultiPolygon,
): [number, number] | null {
  if (geometria.type === "Polygon") return puntoInteriorPoligono(geometria.coordinates);
  let mayor: GeoJSON.Position[][] | null = null;
  let area = -Infinity;
  for (const parte of geometria.coordinates) {
    const a = areaPoligono(parte as Punto[][]);
    if (a > area) {
      mayor = parte;
      area = a;
    }
  }
  return mayor ? puntoInteriorPoligono(mayor) : null;
}

export type TipoEtiqueta = "punto" | "area" | "linea";

function textoEtiqueta(valor: unknown): string {
  if (valor === null || valor === undefined || !String(valor).trim()) return "";
  // Los GeoJSON traen la envoltura HTML de KML como objeto, no como cadena.
  const crudo = typeof valor === "object" ? JSON.stringify(valor) : valor;
  const texto = textoAtributo(crudo, true).replace(/\s+/g, " ").trim();
  return texto.length > MAX_CARACTERES_ETIQUETA
    ? `${texto.slice(0, MAX_CARACTERES_ETIQUETA)}…`
    : texto;
}

/**
 * Datos de la fuente de etiquetas: una entidad por cada una con valor. Las líneas
 * y los puntos conservan su geometría; los polígonos se reducen a un punto interior.
 */
export function datosEtiquetas(
  datos: GeoJSON.GeoJSON,
  campo: string,
): GeoJSON.FeatureCollection {
  const entidades =
    datos.type === "FeatureCollection"
      ? datos.features
      : datos.type === "Feature"
        ? [datos]
        : [];
  const features: GeoJSON.Feature[] = [];
  for (const entidad of entidades) {
    const texto = textoEtiqueta(entidad.properties?.[campo]);
    const geometria = entidad.geometry;
    if (!texto || !geometria) continue;
    let destino: GeoJSON.Geometry = geometria;
    let tipo: TipoEtiqueta = "linea";
    if (geometria.type === "Point" || geometria.type === "MultiPoint") {
      tipo = "punto";
    } else if (geometria.type === "Polygon" || geometria.type === "MultiPolygon") {
      const punto = puntoInterior(geometria);
      if (!punto) continue;
      destino = { type: "Point", coordinates: punto };
      tipo = "area";
    } else if (geometria.type === "GeometryCollection") {
      continue;
    }
    features.push({
      type: "Feature",
      properties: { _etiqueta: texto, _tipo: tipo },
      geometry: destino,
    });
  }
  return { type: "FeatureCollection", features };
}
