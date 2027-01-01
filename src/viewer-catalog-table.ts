import type { FilterSpecification, Map as MapLibreMap } from "maplibre-gl";
import { escaparHtml as escapar } from "./catalogo-data";
import {
  IDS_CAPAS_RESALTE,
  esPropiedadEstilo,
  type CapaCatalogo,
} from "./viewer-catalog-layers";
import { textoAtributo } from "./viewer-catalog-popup";
import { icono } from "./viewer-icons";

// ---- Lógica pura ----------------------------------------------------------

export const FILAS_POR_PAGINA = 50;

/** Límites `[oeste, sur, este, norte]`. */
export type Limites = [number, number, number, number];

export type FilaAtributos = {
  /** Identificador estable: posición de la entidad en `features`. */
  id: number;
  propiedades: Record<string, unknown>;
  geometria: GeoJSON.Geometry | null;
  limites: Limites | null;
};

export type DatosTabla = {
  filas: FilaAtributos[];
  /** Unión de las claves de todas las entidades, por orden de aparición. */
  columnas: string[];
  /** Columnas no vacías y que no son propiedades de estilo KML. */
  porDefecto: string[];
  numericas: Map<string, boolean>;
};

export type Orden = { columna: string; direccion: "asc" | "desc" } | null;

export type EstadoTabla = {
  consulta: string;
  orden: Orden;
  soloVisible: boolean;
  pagina: number;
};

const colectorLimites = (coordenadas: unknown, acc: Limites): void => {
  if (!Array.isArray(coordenadas)) return;
  if (typeof coordenadas[0] === "number" && typeof coordenadas[1] === "number") {
    const [x, y] = coordenadas as [number, number];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      acc[0] = Math.min(acc[0], x);
      acc[1] = Math.min(acc[1], y);
      acc[2] = Math.max(acc[2], x);
      acc[3] = Math.max(acc[3], y);
    }
    return;
  }
  for (const parte of coordenadas) colectorLimites(parte, acc);
};

/** Caja envolvente de una geometría GeoJSON (`null` si no tiene coordenadas). */
export function limitesGeometria(
  geometria: GeoJSON.Geometry | null | undefined,
): Limites | null {
  if (!geometria) return null;
  const acc: Limites = [Infinity, Infinity, -Infinity, -Infinity];
  if (geometria.type === "GeometryCollection") {
    for (const parte of geometria.geometries) {
      const limites = limitesGeometria(parte);
      if (limites) {
        acc[0] = Math.min(acc[0], limites[0]);
        acc[1] = Math.min(acc[1], limites[1]);
        acc[2] = Math.max(acc[2], limites[2]);
        acc[3] = Math.max(acc[3], limites[3]);
      }
    }
  } else {
    colectorLimites(geometria.coordinates, acc);
  }
  return Number.isFinite(acc[0]) ? acc : null;
}

export function intersectaLimites(a: Limites, b: Limites): boolean {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

/** Punto donde anclar el popup: el propio punto, la mitad de una línea o el centro de la caja. */
export function puntoRepresentativo(
  geometria: GeoJSON.Geometry | null,
  limites: Limites | null,
): [number, number] | null {
  if (geometria?.type === "Point") return geometria.coordinates as [number, number];
  if (geometria?.type === "LineString") {
    const mitad = geometria.coordinates[Math.floor(geometria.coordinates.length / 2)];
    if (mitad) return [mitad[0] as number, mitad[1] as number];
  }
  if (!limites) return null;
  return [(limites[0] + limites[2]) / 2, (limites[1] + limites[3]) / 2];
}

const vacio = (valor: unknown): boolean =>
  valor === null || valor === undefined || (typeof valor === "string" && !valor.trim());

function entidadesDe(datos: GeoJSON.GeoJSON): GeoJSON.Feature[] {
  if (datos.type === "FeatureCollection") return datos.features;
  if (datos.type === "Feature") return [datos];
  return [{ type: "Feature", properties: {}, geometry: datos }];
}

const NUMERO = /^-?\d+(?:[.,]\d+)?$/;

/** Columnas y límites de cada entidad; se calcula una vez por capa. */
export function prepararDatosTabla(datos: GeoJSON.GeoJSON): DatosTabla {
  const columnas: string[] = [];
  const vistas = new Set<string>();
  const conValor = new Set<string>();
  const filas = entidadesDe(datos).map((feature, id): FilaAtributos => {
    const propiedades = (feature.properties ?? {}) as Record<string, unknown>;
    for (const [clave, valor] of Object.entries(propiedades)) {
      if (!vistas.has(clave)) {
        vistas.add(clave);
        columnas.push(clave);
      }
      if (!vacio(valor)) conValor.add(clave);
    }
    const geometria = feature.geometry ?? null;
    return { id, propiedades, geometria, limites: limitesGeometria(geometria) };
  });
  return {
    filas,
    columnas,
    porDefecto: columnas.filter(
      (columna) => conValor.has(columna) && !esPropiedadEstilo(columna),
    ),
    numericas: new Map(),
  };
}

const cacheTexto = new WeakMap<FilaAtributos, Map<string, string>>();

/** Texto de una celda (sin HTML); vacío si el valor no tiene contenido. */
export function textoCelda(fila: FilaAtributos, columna: string): string {
  const valor = fila.propiedades[columna];
  if (vacio(valor)) return "";
  let memo = cacheTexto.get(fila);
  if (!memo) {
    memo = new Map();
    cacheTexto.set(fila, memo);
  }
  let texto = memo.get(columna);
  if (texto === undefined) {
    const calculado = textoAtributo(valor);
    texto = calculado === "—" ? "" : calculado;
    memo.set(columna, texto);
  }
  return texto;
}

/** Texto completo de una celda, sin el recorte de 200 caracteres de la vista de tabla. */
export function textoCompleto(fila: FilaAtributos, columna: string): string {
  const valor = fila.propiedades[columna];
  if (vacio(valor)) return "";
  const texto = textoAtributo(valor, true);
  return texto === "—" ? "" : texto;
}

export const ANCHO_COLUMNA_DEFECTO = 150;
export const ANCHO_COLUMNA_MIN = 56;
export const ANCHO_COLUMNA_MAX = 1200;
export const ANCHO_COLUMNA_PASO = 16;
const ANCHO_COLUMNA_IR = 40;
/** Con pantalla táctil caben el botón de ordenar y el tirador, de 44 px cada uno. */
export const ANCHO_COLUMNA_MIN_TACTIL = 100;
const ALTO_MINIMO_TACTIL = 190;
/** Misma condición que los objetivos táctiles de `style.css`. */
const PANTALLA_TACTIL = "(any-pointer: coarse), (max-width: 768px)";

const esTactil = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(PANTALLA_TACTIL).matches;

const anchoMinimo = (): number =>
  esTactil() ? ANCHO_COLUMNA_MIN_TACTIL : ANCHO_COLUMNA_MIN;

export function limitarAncho(px: number): number {
  return Math.round(Math.min(Math.max(px, anchoMinimo()), ANCHO_COLUMNA_MAX));
}

/** Ancho estimado para que quepa un texto de `caracteres` (mono aproximada de 7 px + margen). */
export function anchoParaTexto(caracteres: number): number {
  return limitarAncho(caracteres * 7 + 28);
}

/** Minúsculas y sin diacríticos, para comparar sin distinguir acentos. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

const cacheBusqueda = new WeakMap<FilaAtributos, string>();

function textoBusqueda(fila: FilaAtributos): string {
  let texto = cacheBusqueda.get(fila);
  if (texto === undefined) {
    texto = normalizar(
      Object.keys(fila.propiedades)
        .map((columna) => textoCelda(fila, columna))
        .filter(Boolean)
        .join("\n"),
    );
    cacheBusqueda.set(fila, texto);
  }
  return texto;
}

/** Filas cuyo texto en cualquier atributo (visible u oculto) contiene la consulta. */
export function buscarFilas(filas: FilaAtributos[], consulta: string): FilaAtributos[] {
  const buscada = normalizar(consulta.trim());
  if (!buscada) return filas;
  return filas.filter((fila) => textoBusqueda(fila).includes(buscada));
}

export function esColumnaNumerica(datos: DatosTabla, columna: string): boolean {
  const memo = datos.numericas.get(columna);
  if (memo !== undefined) return memo;
  let hayValores = false;
  let numerica = true;
  for (const fila of datos.filas) {
    const valor = fila.propiedades[columna];
    if (vacio(valor)) continue;
    hayValores = true;
    const esNumero =
      typeof valor === "number" ||
      (typeof valor === "string" && NUMERO.test(valor.trim()));
    if (!esNumero) {
      numerica = false;
      break;
    }
  }
  const resultado = hayValores && numerica;
  datos.numericas.set(columna, resultado);
  return resultado;
}

const colador = new Intl.Collator("es", { sensitivity: "base", numeric: true });

/** Ordena sin alterar el original; los valores vacíos van siempre al final. */
export function ordenarFilas(
  datos: DatosTabla,
  filas: FilaAtributos[],
  orden: Orden,
): FilaAtributos[] {
  if (!orden) return filas;
  const { columna, direccion } = orden;
  const numerica = esColumnaNumerica(datos, columna);
  const signo = direccion === "asc" ? 1 : -1;
  const claves = new Map<FilaAtributos, number | string | null>();
  for (const fila of filas) {
    const valor = fila.propiedades[columna];
    if (vacio(valor)) claves.set(fila, null);
    else if (numerica) claves.set(fila, Number(String(valor).trim().replace(",", ".")));
    else claves.set(fila, textoCelda(fila, columna));
  }
  return [...filas].sort((a, b) => {
    const ka = claves.get(a) ?? null;
    const kb = claves.get(b) ?? null;
    if (ka === null || kb === null) {
      if (ka === kb) return a.id - b.id;
      return ka === null ? 1 : -1;
    }
    const comparado =
      typeof ka === "number" && typeof kb === "number"
        ? ka - kb
        : colador.compare(String(ka), String(kb));
    return comparado === 0 ? a.id - b.id : comparado * signo;
  });
}

export function filtrarPorVista(
  filas: FilaAtributos[],
  vista: Limites | null,
): FilaAtributos[] {
  if (!vista) return filas;
  return filas.filter((fila) => fila.limites && intersectaLimites(fila.limites, vista));
}

/** Filas resultantes de aplicar vista, búsqueda y orden, en ese orden. */
export function calcularFilas(
  datos: DatosTabla,
  estado: EstadoTabla,
  vista: Limites | null,
): FilaAtributos[] {
  let filas = datos.filas;
  if (estado.soloVisible) filas = filtrarPorVista(filas, vista);
  filas = buscarFilas(filas, estado.consulta);
  return ordenarFilas(datos, filas, estado.orden);
}

export type Paginacion = {
  pagina: number;
  paginas: number;
  desde: number;
  hasta: number;
};

/** `desde` y `hasta` son índices (hasta exclusivo) sobre la lista filtrada. */
export function paginar(
  total: number,
  pagina: number,
  tamano = FILAS_POR_PAGINA,
): Paginacion {
  const paginas = Math.max(1, Math.ceil(total / tamano));
  const actual = Math.min(Math.max(0, Math.trunc(pagina) || 0), paginas - 1);
  return {
    pagina: actual,
    paginas,
    desde: actual * tamano,
    hasta: Math.min(total, (actual + 1) * tamano),
  };
}

/** Siguiente orden de una columna al pulsar su cabecera: asc, desc, sin orden. */
export function siguienteOrden(actual: Orden, columna: string): Orden {
  if (actual?.columna !== columna) return { columna, direccion: "asc" };
  return actual.direccion === "asc" ? { columna, direccion: "desc" } : null;
}

// ---- Resalte en el mapa ---------------------------------------------------

const ID_FUENTE_RESALTE = "catalogo-resalte";
const COLOR_RESALTE = "#8c2340";

export type MapaResalte = Pick<
  MapLibreMap,
  "addSource" | "addLayer" | "getSource" | "getLayer" | "removeLayer" | "removeSource"
>;

export type Resalte = {
  mostrar: (geometria: GeoJSON.Geometry) => void;
  limpiar: () => void;
};

/** Fuente y capas propias para destacar una entidad, siempre por encima de las del catálogo. */
export function crearResalte(map: MapaResalte): Resalte {
  const limpiar = (): void => {
    for (const id of IDS_CAPAS_RESALTE) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource(ID_FUENTE_RESALTE)) map.removeSource(ID_FUENTE_RESALTE);
  };
  const filtro = (tipos: string[]): FilterSpecification =>
    ["in", ["geometry-type"], ["literal", tipos]] as unknown as FilterSpecification;
  return {
    limpiar,
    mostrar(geometria) {
      limpiar();
      const feature: GeoJSON.Feature = {
        type: "Feature",
        properties: {},
        geometry: geometria,
      };
      map.addSource(ID_FUENTE_RESALTE, { type: "geojson", data: feature });
      const poligonos = ["Polygon", "MultiPolygon"];
      const trazos = [...poligonos, "LineString", "MultiLineString"];
      map.addLayer({
        id: "catalogo-resalte:fill",
        type: "fill",
        source: ID_FUENTE_RESALTE,
        filter: filtro(poligonos),
        paint: { "fill-color": COLOR_RESALTE, "fill-opacity": 0.18 },
      });
      map.addLayer({
        id: "catalogo-resalte:halo",
        type: "line",
        source: ID_FUENTE_RESALTE,
        filter: filtro(trazos),
        paint: { "line-color": "#ffffff", "line-width": 7 },
      });
      map.addLayer({
        id: "catalogo-resalte:line",
        type: "line",
        source: ID_FUENTE_RESALTE,
        filter: filtro(trazos),
        paint: { "line-color": COLOR_RESALTE, "line-width": 3.5 },
      });
      map.addLayer({
        id: "catalogo-resalte:circle",
        type: "circle",
        source: ID_FUENTE_RESALTE,
        filter: filtro(["Point", "MultiPoint"]),
        paint: {
          "circle-radius": 10,
          "circle-color": "#ffffff",
          "circle-opacity": 0.35,
          "circle-stroke-color": COLOR_RESALTE,
          "circle-stroke-width": 3.5,
        },
      });
    },
  };
}

// ---- Panel inferior -------------------------------------------------------

const svg = (trazos: string): string =>
  `<svg class="catalog-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${trazos}</svg>`;
const ICONO_LUPA = svg('<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>');
const ICONO_CERRAR = icono("close", "catalog-icon");
const ICONO_AMPLIAR = icono("expand", "catalog-icon");

const ALTO_MINIMO = 120;
const altoMinimo = (): number => (esTactil() ? ALTO_MINIMO_TACTIL : ALTO_MINIMO);
const PASO_ALTO = 24;
const ANCHO_MOVIL = "(max-width: 640px)";

export type DepsTabla = {
  /** Contenedor del mapa (`.viewer-map-area`) donde se inserta el panel. */
  contenedor: HTMLElement;
  obtenerDatos: (ref: string) => GeoJSON.GeoJSON | undefined;
  nombreCapa: (ref: string) => string;
  limitesVista: () => Limites | null;
  /** Suscribe al fin de un movimiento del mapa; devuelve la baja. */
  alMoverMapa: (callback: () => void) => () => void;
  /** Encuadra, resalta y abre el popup de la entidad. `alturaPanel` es el hueco ocupado abajo. */
  irAEntidad: (ref: string, fila: FilaAtributos, alturaPanel: number) => void;
  limpiarResalte: () => void;
  onMensaje: (mensaje: string) => void;
  /** Se llama al abrir o cerrar la tabla (p. ej. para repintar la lista de capas). */
  onCambio?: () => void;
  /** Devuelve el foco al icono de la tabla de esa capa. */
  devolverFoco?: (ref: string) => void;
};

export type ControladorTabla = {
  abrir: (ref: string) => void;
  cerrar: (devolverFoco?: boolean) => void;
  alternar: (ref: string) => void;
  abiertaRef: () => string | null;
  /** Cierra la tabla si su capa se quitó. */
  sincronizar: (capas: CapaCatalogo[]) => void;
};

const flechaOrden = (orden: Orden, columna: string): string =>
  orden?.columna !== columna ? "" : orden.direccion === "asc" ? "▲" : "▼";

export function crearTablaAtributos(deps: DepsTabla): ControladorTabla {
  const cacheDatos = new WeakMap<object, DatosTabla>();
  let refActual: string | null = null;
  let datos: DatosTabla | null = null;
  let estado: EstadoTabla = {
    consulta: "",
    orden: null,
    soloVisible: false,
    pagina: 0,
  };
  let columnasVisibles = new Set<string>();
  let anchos = new Map<string, number>();
  let temporizadorTip: ReturnType<typeof setTimeout> | null = null;
  let tip: { el: HTMLElement; fijo: boolean; origen: HTMLElement | null } | null = null;
  let seleccion: number | null = null;
  let altoPx = 0;
  let ampliada = false;
  let quitarMoveend: (() => void) | null = null;
  let panel: HTMLElement | null = null;

  const consulta = <T extends HTMLElement>(selector: string): T | null =>
    panel?.querySelector<T>(selector) ?? null;

  const alturaContenedor = (): number => deps.contenedor.clientHeight || 600;
  const esMovil = (): boolean =>
    typeof window.matchMedia === "function" && window.matchMedia(ANCHO_MOVIL).matches;

  const limitarAlto = (px: number): number => {
    const maximo = Math.max(altoMinimo(), alturaContenedor() - 96);
    return Math.round(Math.min(Math.max(px, altoMinimo()), maximo));
  };

  const aplicarAlto = (): void => {
    if (!panel) return;
    const alto = ampliada ? alturaContenedor() : altoPx;
    panel.style.height = `${alto}px`;
    deps.contenedor.style.setProperty("--tabla-alto", `${ampliada ? 0 : alto}px`);
    const asa = consulta<HTMLElement>("[data-tabla-asa]");
    asa?.setAttribute("aria-valuenow", String(altoPx));
    asa?.setAttribute(
      "aria-valuemax",
      String(Math.max(altoMinimo(), alturaContenedor() - 96)),
    );
    panel.classList.toggle("is-ampliada", ampliada);
    const boton = consulta<HTMLButtonElement>("[data-tabla-ampliar]");
    if (boton) {
      boton.setAttribute("aria-pressed", String(ampliada));
      boton.title = ampliada ? "Reducir la tabla" : "Ampliar a pantalla completa";
      boton.setAttribute("aria-label", boton.title);
    }
  };

  const columnasMostradas = (): string[] =>
    datos ? datos.columnas.filter((columna) => columnasVisibles.has(columna)) : [];

  const renderColumnas = (): string => {
    if (!datos) return "";
    return datos.columnas
      .map(
        (columna, i) =>
          `<label class="catalog-table-col"><input type="checkbox" data-tabla-columna="${i}"${columnasVisibles.has(columna) ? " checked" : ""} /> <span>${escapar(columna)}</span></label>`,
      )
      .join("");
  };

  let filasActuales: FilaAtributos[] = [];

  const anchoDe = (columna: string): number =>
    anchos.get(columna) ?? ANCHO_COLUMNA_DEFECTO;

  const anchoTabla = (): number =>
    ANCHO_COLUMNA_IR +
    columnasMostradas().reduce((suma, col) => suma + anchoDe(col), 0);

  /** Aplica el ancho a la columna sin repintar la tabla. */
  const aplicarAncho = (columna: string, px: number): void => {
    const ancho = limitarAncho(px);
    anchos.set(columna, ancho);
    const col = panel?.querySelector<HTMLElement>(
      `col[data-col="${CSS.escape(columna)}"]`,
    );
    if (col) col.style.width = `${ancho}px`;
    const tabla = panel?.querySelector<HTMLElement>("table.catalog-table");
    if (tabla) tabla.style.width = `${anchoTabla()}px`;
    const asa = panel?.querySelector<HTMLElement>(
      `[data-tabla-ancho="${CSS.escape(columna)}"]`,
    );
    asa?.setAttribute("aria-valuenow", String(ancho));
  };

  const medidor = ((): CanvasRenderingContext2D | null => {
    try {
      return document.createElement("canvas").getContext("2d");
    } catch {
      return null;
    }
  })();

  /** Ancho que necesita una columna para mostrar su contenido en la página actual. */
  const anchoAjustado = (columna: string): number => {
    const ejemplo = panel?.querySelector<HTMLElement>("table.catalog-table tbody td");
    if (medidor && ejemplo) medidor.font = getComputedStyle(ejemplo).font;
    const medir = (texto: string): number =>
      medidor?.measureText && ejemplo
        ? medidor.measureText(texto).width + 28
        : anchoParaTexto(texto.length);
    let max = medir(columna) + (esTactil() ? 44 : 18);
    for (const fila of filasActuales.slice(0, 200)) {
      const texto = textoCelda(fila, columna);
      const linea = texto
        .split("\n")
        .reduce((a, b) => (b.length > a.length ? b : a), "");
      max = Math.max(max, medir(linea));
    }
    return limitarAncho(max);
  };

  const ocultarTip = (): void => {
    if (temporizadorTip) clearTimeout(temporizadorTip);
    temporizadorTip = null;
    if (!tip) return;
    const { el, origen } = tip;
    const teniaFoco = el.contains(document.activeElement);
    el.remove();
    tip = null;
    if (teniaFoco) origen?.focus();
  };

  /** Muestra el texto completo en un popup junto a `ancla`; `fijo` lo mantiene hasta cerrarlo. */
  const mostrarTip = (
    ancla: HTMLElement,
    titulo: string,
    cuerpo: string | [string, string][],
    fijo: boolean,
    enfocar = false,
  ): void => {
    if (!panel) return;
    ocultarTip();
    const el = document.createElement("div");
    el.className = `catalog-table-tip${fijo ? " is-fijo" : ""}`;
    el.setAttribute("role", fijo ? "group" : "tooltip");
    el.setAttribute("aria-label", `Texto completo: ${titulo}`);
    if (fijo) el.tabIndex = -1;
    const cabecera = document.createElement("div");
    cabecera.className = "catalog-table-tip-head";
    const nombre = document.createElement("strong");
    nombre.textContent = titulo;
    cabecera.append(nombre);
    if (fijo) {
      const cerrarTip = document.createElement("button");
      cerrarTip.type = "button";
      cerrarTip.className = "catalog-icon-button";
      cerrarTip.setAttribute("data-tabla-tip-cerrar", "");
      cerrarTip.setAttribute("aria-label", "Cerrar el texto completo");
      cerrarTip.title = "Cerrar";
      cerrarTip.innerHTML = ICONO_CERRAR;
      cabecera.append(cerrarTip);
    }
    el.append(cabecera);
    const contenido = document.createElement(typeof cuerpo === "string" ? "p" : "dl");
    contenido.className = "catalog-table-tip-body";
    if (typeof cuerpo === "string") contenido.textContent = cuerpo;
    else {
      for (const [clave, valor] of cuerpo) {
        const fila = document.createElement("div");
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = clave;
        dd.textContent = valor || "—";
        fila.append(dt, dd);
        contenido.append(fila);
      }
    }
    el.append(contenido);
    panel.append(el);
    const caja = ancla.getBoundingClientRect();
    const ancho = el.offsetWidth;
    const alto = el.offsetHeight;
    const izquierda = Math.min(Math.max(8, caja.left), window.innerWidth - ancho - 8);
    const debajo = caja.bottom + 6;
    const arriba = caja.top - alto - 6;
    el.style.left = `${Math.max(8, izquierda)}px`;
    el.style.top = `${debajo + alto > window.innerHeight - 8 && arriba > 8 ? arriba : debajo}px`;
    tip = { el, fijo, origen: ancla.closest<HTMLElement>("tr[data-fila]") ?? ancla };
    if (!fijo) {
      el.addEventListener("mouseenter", () => {
        if (temporizadorTip) clearTimeout(temporizadorTip);
      });
      el.addEventListener("mouseleave", () => ocultarTip());
    } else if (enfocar) el.focus();
  };

  const nombreColumnaDe = (celda: HTMLElement): string | null => {
    const fila = celda.parentElement;
    if (!fila) return null;
    const indice = [...fila.children].indexOf(celda) - 1;
    return columnasMostradas()[indice] ?? null;
  };

  const filaPorId = (id: string | undefined): FilaAtributos | undefined =>
    id === undefined ? undefined : datos?.filas[Number(id)];

  const pintarTabla = (): void => {
    if (!panel || !datos || !refActual) return;
    const vista = estado.soloVisible ? deps.limitesVista() : null;
    filasActuales = calcularFilas(datos, estado, vista);
    const paginacion = paginar(filasActuales.length, estado.pagina);
    estado.pagina = paginacion.pagina;
    const total = datos.filas.length;
    const cuentaTotal = total.toLocaleString("es-ES");
    const cuenta = consulta<HTMLElement>("[data-tabla-cuenta]");
    const textoCuenta =
      filasActuales.length === 0
        ? `0 de ${cuentaTotal} entidades. Sin resultados.`
        : `${filasActuales.length.toLocaleString("es-ES")} de ${cuentaTotal} entidades` +
          (paginacion.paginas > 1
            ? ` · filas ${paginacion.desde + 1}–${paginacion.hasta}`
            : "");
    if (cuenta && cuenta.textContent !== textoCuenta) cuenta.textContent = textoCuenta;

    const enfocada = (
      panel.ownerDocument.activeElement as HTMLElement | null
    )?.closest<HTMLElement>("tr[data-fila]");
    const idEnfocada =
      enfocada && panel.contains(enfocada) ? enfocada.dataset.fila : undefined;

    ocultarTip();
    const columnas = columnasMostradas();
    const cabecera = columnas
      .map((columna) => {
        const aria =
          estado.orden?.columna === columna
            ? estado.orden.direccion === "asc"
              ? "ascending"
              : "descending"
            : "none";
        return `<th scope="col" aria-sort="${aria}"><button type="button" class="catalog-table-sort" data-tabla-orden="${escapar(columna)}" title="Ordenar por ${escapar(columna)}"><span>${escapar(columna)}</span><span class="catalog-table-arrow" aria-hidden="true">${flechaOrden(estado.orden, columna)}</span></button><span class="catalog-table-colresize" role="separator" aria-orientation="vertical" tabindex="0" data-tabla-ancho="${escapar(columna)}" aria-label="Ancho de la columna ${escapar(columna)}. Flechas izquierda y derecha para ajustar; Inicio restablece." aria-valuemin="${anchoMinimo()}" aria-valuemax="${ANCHO_COLUMNA_MAX}" aria-valuenow="${anchoDe(columna)}"></span></th>`;
      })
      .join("");
    const nombre = escapar(deps.nombreCapa(refActual));
    const cuerpo =
      filasActuales.length === 0
        ? `<tr><td class="catalog-table-empty" colspan="${columnas.length + 1}">Ninguna entidad coincide con los criterios.</td></tr>`
        : filasActuales
            .slice(paginacion.desde, paginacion.hasta)
            .map((fila, i) => {
              const celdas = columnas
                .map((columna) => {
                  const texto = textoCelda(fila, columna);
                  return `<td>${texto ? escapar(texto) : "—"}</td>`;
                })
                .join("");
              const actual = fila.id === seleccion;
              return `<tr data-fila="${fila.id}" tabindex="${i === 0 ? 0 : -1}"${actual ? ' class="is-selected" aria-current="true"' : ""}><td class="catalog-table-go"><button type="button" class="catalog-icon-button" tabindex="-1" data-tabla-ir="${fila.id}" aria-label="Ir a la entidad ${fila.id + 1} de ${nombre}" title="Ir a la entidad">${ICONO_LUPA}</button></td>${celdas}</tr>`;
            })
            .join("");
    const tabla = consulta<HTMLElement>("[data-tabla-contenedor]");
    if (tabla) {
      const grupo = `<colgroup><col style="width:${ANCHO_COLUMNA_IR}px">${columnas.map((columna) => `<col data-col="${escapar(columna)}" style="width:${anchoDe(columna)}px">`).join("")}</colgroup>`;
      tabla.innerHTML = `<table class="catalog-table" style="width:${anchoTabla()}px">${grupo}<caption class="visually-hidden">Atributos de ${nombre}</caption><thead><tr><th scope="col"><span class="visually-hidden">Ir a la entidad</span></th>${cabecera}</tr></thead><tbody>${cuerpo}</tbody></table>`;
    }
    if (idEnfocada !== undefined) {
      panel
        .querySelector<HTMLElement>(`tr[data-fila="${CSS.escape(idEnfocada)}"]`)
        ?.focus();
    }

    const pager = consulta<HTMLElement>("[data-tabla-pager]");
    if (pager) {
      pager.hidden = paginacion.paginas <= 1;
      const etiqueta = pager.querySelector<HTMLElement>("[data-tabla-pagina]");
      if (etiqueta) {
        etiqueta.textContent = `Página ${paginacion.pagina + 1} de ${paginacion.paginas}`;
      }
      pager
        .querySelector<HTMLButtonElement>("[data-tabla-anterior]")
        ?.toggleAttribute("disabled", paginacion.pagina === 0);
      pager
        .querySelector<HTMLButtonElement>("[data-tabla-siguiente]")
        ?.toggleAttribute("disabled", paginacion.pagina >= paginacion.paginas - 1);
    }
    consulta<HTMLButtonElement>("[data-tabla-limpiar]")?.toggleAttribute(
      "hidden",
      seleccion === null,
    );
  };

  const alMoverMapa = (): void => {
    if (estado.soloVisible) pintarTabla();
  };

  const irA = (id: number): void => {
    const fila = datos?.filas[id];
    if (!fila || !refActual) return;
    if (!fila.geometria || !fila.limites) {
      deps.onMensaje("Esta entidad no tiene geometría que mostrar en el mapa.");
      return;
    }
    seleccion = id;
    pintarTabla();
    if (ampliada) {
      ampliada = false;
      aplicarAlto();
    }
    deps.irAEntidad(refActual, fila, altoPx);
    deps.onMensaje(`Entidad ${id + 1} resaltada en el mapa.`);
  };

  const cerrar = (devolverFoco = false): void => {
    if (!panel || !refActual) return;
    const ref = refActual;
    ocultarTip();
    quitarMoveend?.();
    quitarMoveend = null;
    document.removeEventListener("keydown", alTeclado, true);
    deps.limpiarResalte();
    deps.contenedor.classList.remove("has-tabla");
    deps.contenedor.style.removeProperty("--tabla-alto");
    panel.remove();
    panel = null;
    refActual = null;
    datos = null;
    seleccion = null;
    ampliada = false;
    deps.onCambio?.();
    deps.onMensaje("Tabla de atributos cerrada.");
    if (devolverFoco) deps.devolverFoco?.(ref);
  };

  function alTeclado(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !panel) return;
    if (tip) {
      event.stopImmediatePropagation();
      const origen = tip.origen;
      const teniaFoco = tip.el.contains(document.activeElement);
      ocultarTip();
      if (!teniaFoco && origen && panel.contains(document.activeElement))
        origen.focus();
      return;
    }
    const activo = document.activeElement;
    if (!activo || !panel.contains(activo)) return;
    event.stopImmediatePropagation();
    const detalles = consulta<HTMLDetailsElement>(".catalog-table-columns");
    if (detalles?.open) {
      detalles.open = false;
      detalles.querySelector<HTMLElement>("summary")?.focus();
      return;
    }
    cerrar(true);
  }

  const abrir = (ref: string): void => {
    const geojson = deps.obtenerDatos(ref);
    if (!geojson) {
      deps.onMensaje("El recurso aún no se ha cargado.");
      return;
    }
    if (refActual === ref) return;
    if (refActual) cerrar();
    refActual = ref;
    datos = cacheDatos.get(geojson) ?? prepararDatosTabla(geojson);
    cacheDatos.set(geojson, datos);
    estado = { consulta: "", orden: null, soloVisible: false, pagina: 0 };
    columnasVisibles = new Set(datos.porDefecto);
    anchos = new Map();
    seleccion = null;
    ampliada = false;
    const nombre = escapar(deps.nombreCapa(ref));
    const area = alturaContenedor();
    altoPx = limitarAlto(
      esMovil() ? area * 0.55 : Math.min(Math.max(area * 0.4, 180), 360),
    );
    panel = document.createElement("section");
    panel.className = "catalog-table-panel";
    panel.id = "catalog-table-panel";
    panel.tabIndex = -1;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", `Tabla de atributos de ${deps.nombreCapa(ref)}`);
    panel.innerHTML = `
      <div class="catalog-table-resize" data-tabla-asa role="separator" aria-orientation="horizontal" tabindex="0" aria-label="Altura de la tabla. Usa las flechas arriba y abajo." aria-valuemin="${altoMinimo()}" aria-valuemax="${Math.max(altoMinimo(), area - 96)}" aria-valuenow="${altoPx}"></div>
      <div class="catalog-table-bar">
        <h2 class="catalog-table-title" title="${nombre}">${nombre}</h2>
        <div class="catalog-table-search"><label class="visually-hidden" for="catalog-table-q">Buscar en todos los atributos</label><input id="catalog-table-q" type="search" placeholder="Buscar en todos los atributos" autocomplete="off" data-tabla-buscar /></div>
        <label class="catalog-table-switch"><input type="checkbox" data-tabla-visible /> <span>Solo lo visible en el mapa</span></label>
        <details class="catalog-table-columns"><summary>Columnas</summary>
          <div class="catalog-table-columns-menu">
            <div class="catalog-table-columns-actions"><button type="button" data-tabla-cols="defecto">Por defecto</button><button type="button" data-tabla-cols="todas">Todas</button><button type="button" data-tabla-anchos="ajustar">Ajustar anchos</button><button type="button" data-tabla-anchos="restablecer">Anchos iguales</button></div>
            <div class="catalog-table-columns-list" data-tabla-columnas>${renderColumnas()}</div>
          </div>
        </details>
        <span class="catalog-table-actions">
        <button type="button" class="catalog-table-text-button" data-tabla-limpiar hidden>Quitar resalte</button>
        <button type="button" class="catalog-icon-button catalog-table-expand" data-tabla-ampliar aria-pressed="false" title="Ampliar a pantalla completa" aria-label="Ampliar a pantalla completa">${ICONO_AMPLIAR}</button>
        <button type="button" class="catalog-icon-button" data-tabla-cerrar title="Cerrar la tabla" aria-label="Cerrar la tabla de atributos">${ICONO_CERRAR}</button>
        </span>
      </div>
      <p class="catalog-table-count" role="status" aria-live="polite" data-tabla-cuenta></p>
      <div class="catalog-table-scroll" data-tabla-contenedor tabindex="-1"></div>
      <div class="catalog-table-pager" data-tabla-pager hidden><button type="button" data-tabla-anterior>Anterior</button><span data-tabla-pagina></span><button type="button" data-tabla-siguiente>Siguiente</button></div>`;
    deps.contenedor.append(panel);
    deps.contenedor.classList.add("has-tabla");
    enlazarEventos(panel);
    aplicarAlto();
    pintarTabla();
    quitarMoveend = deps.alMoverMapa(alMoverMapa);
    document.addEventListener("keydown", alTeclado, true);
    deps.onCambio?.();
    panel.focus();
    deps.onMensaje(
      `Tabla de atributos de ${deps.nombreCapa(ref)} abierta: ${datos.filas.length} entidades.`,
    );
  };

  function enlazarEventos(p: HTMLElement): void {
    p.addEventListener("click", (event) => {
      const objetivo = event.target as Element;
      const boton = objetivo.closest<HTMLButtonElement>("button");
      if (!boton || !datos) return;
      if (boton.hasAttribute("data-tabla-cerrar")) cerrar(true);
      else if (boton.hasAttribute("data-tabla-ampliar")) {
        ampliada = !ampliada;
        aplicarAlto();
      } else if (boton.hasAttribute("data-tabla-limpiar")) {
        seleccion = null;
        deps.limpiarResalte();
        pintarTabla();
        deps.onMensaje("Resalte retirado.");
      } else if (boton.hasAttribute("data-tabla-anterior")) {
        estado.pagina -= 1;
        pintarTabla();
      } else if (boton.hasAttribute("data-tabla-siguiente")) {
        estado.pagina += 1;
        pintarTabla();
      } else if (boton.dataset.tablaOrden !== undefined) {
        estado.orden = siguienteOrden(estado.orden, boton.dataset.tablaOrden);
        estado.pagina = 0;
        pintarTabla();
        const columna = boton.dataset.tablaOrden;
        panel
          ?.querySelector<HTMLButtonElement>(
            `[data-tabla-orden="${CSS.escape(columna)}"]`,
          )
          ?.focus();
        deps.onMensaje(
          estado.orden
            ? `Ordenado por ${columna}, ${estado.orden.direccion === "asc" ? "ascendente" : "descendente"}.`
            : "Sin ordenar.",
        );
      } else if (boton.dataset.tablaIr !== undefined) {
        irA(Number(boton.dataset.tablaIr));
      } else if (boton.hasAttribute("data-tabla-tip-cerrar")) {
        const origen = tip?.origen;
        ocultarTip();
        origen?.focus();
      } else if (boton.dataset.tablaAnchos) {
        if (boton.dataset.tablaAnchos === "ajustar") {
          for (const columna of columnasMostradas()) {
            aplicarAncho(columna, anchoAjustado(columna));
          }
          deps.onMensaje("Anchos ajustados al contenido.");
        } else {
          anchos = new Map();
          pintarTabla();
          deps.onMensaje("Anchos de columna restablecidos.");
        }
      } else if (boton.dataset.tablaCols) {
        columnasVisibles = new Set(
          boton.dataset.tablaCols === "todas" ? datos.columnas : datos.porDefecto,
        );
        const lista = consulta<HTMLElement>("[data-tabla-columnas]");
        if (lista) lista.innerHTML = renderColumnas();
        pintarTabla();
      }
    });
    // Texto completo: al pasar el puntero (si está recortado) o al pulsar una celda.
    const textoDeCelda = (
      celda: HTMLElement,
    ): { columna: string; texto: string } | null => {
      if (celda.classList.contains("catalog-table-go") || !celda.closest("tbody"))
        return null;
      const columna = nombreColumnaDe(celda);
      const fila = filaPorId(
        celda.parentElement?.getAttribute("data-fila") ?? undefined,
      );
      if (!columna || !fila) return null;
      const texto = textoCompleto(fila, columna);
      return texto ? { columna, texto } : null;
    };
    p.addEventListener("mouseover", (event) => {
      const celda = (event.target as Element).closest<HTMLElement>("td");
      if (!celda || !p.contains(celda) || tip?.fijo) return;
      if (temporizadorTip) clearTimeout(temporizadorTip);
      temporizadorTip = setTimeout(() => {
        const info = textoDeCelda(celda);
        const recortada =
          celda.scrollWidth > celda.clientWidth ||
          (info?.texto.includes("\n") ?? false);
        if (info && recortada) mostrarTip(celda, info.columna, info.texto, false);
      }, 250);
    });
    p.addEventListener("mouseout", (event) => {
      const destino = event.relatedTarget as Node | null;
      if (tip && !tip.fijo && destino && tip.el.contains(destino)) return;
      if (!(event.target as Element).closest("td")) return;
      if (temporizadorTip) clearTimeout(temporizadorTip);
      temporizadorTip = setTimeout(() => {
        if (tip && !tip.fijo) ocultarTip();
      }, 150);
    });
    p.addEventListener("click", (event) => {
      const celda = (event.target as Element).closest<HTMLElement>("td");
      if (!celda || (event.target as Element).closest("button")) return;
      const info = textoDeCelda(celda);
      if (info) mostrarTip(celda, info.columna, info.texto, true);
      else ocultarTip();
    });
    const alDesplazar = (): void => ocultarTip();
    p.querySelector("[data-tabla-contenedor]")?.addEventListener(
      "scroll",
      alDesplazar,
      {
        passive: true,
      },
    );

    // Ajuste del ancho de columna: arrastre, teclado y doble clic.
    p.addEventListener("pointerdown", (event) => {
      const asa = (event.target as Element).closest<HTMLElement>("[data-tabla-ancho]");
      if (!asa) return;
      event.preventDefault();
      event.stopPropagation();
      const columna = asa.dataset.tablaAncho ?? "";
      const inicioX = event.clientX;
      const inicioAncho = anchoDe(columna);
      asa.setPointerCapture?.(event.pointerId);
      asa.classList.add("is-activa");
      const mover = (mov: PointerEvent): void =>
        aplicarAncho(columna, inicioAncho + mov.clientX - inicioX);
      const soltar = (): void => {
        asa.classList.remove("is-activa");
        asa.removeEventListener("pointermove", mover);
        asa.removeEventListener("pointerup", soltar);
        asa.removeEventListener("pointercancel", soltar);
      };
      asa.addEventListener("pointermove", mover);
      asa.addEventListener("pointerup", soltar);
      asa.addEventListener("pointercancel", soltar);
    });
    p.addEventListener("dblclick", (event) => {
      const asa = (event.target as Element).closest<HTMLElement>("[data-tabla-ancho]");
      if (!asa) return;
      const columna = asa.dataset.tablaAncho ?? "";
      aplicarAncho(columna, anchoAjustado(columna));
    });
    p.addEventListener(
      "click",
      (event) => {
        if ((event.target as Element).closest("[data-tabla-ancho]"))
          event.stopPropagation();
      },
      true,
    );

    p.addEventListener("input", (event) => {
      const campo = event.target as HTMLInputElement;
      if (campo.hasAttribute("data-tabla-buscar")) {
        estado.consulta = campo.value;
        estado.pagina = 0;
        pintarTabla();
      }
    });
    p.addEventListener("change", (event) => {
      const campo = event.target as HTMLInputElement;
      if (!datos) return;
      if (campo.hasAttribute("data-tabla-visible")) {
        estado.soloVisible = campo.checked;
        estado.pagina = 0;
        pintarTabla();
        deps.onMensaje(
          campo.checked
            ? "Solo se listan las entidades de la vista actual."
            : "Se listan todas las entidades.",
        );
      } else if (campo.dataset.tablaColumna !== undefined) {
        const columna = datos.columnas[Number(campo.dataset.tablaColumna)];
        if (columna === undefined) return;
        if (campo.checked) columnasVisibles.add(columna);
        else columnasVisibles.delete(columna);
        pintarTabla();
      }
    });
    p.addEventListener("keydown", (event) => {
      const objetivo = event.target as HTMLElement;
      const fila = objetivo.closest<HTMLElement>("tr[data-fila]");
      const asaAncho = objetivo.closest<HTMLElement>("[data-tabla-ancho]");
      if (asaAncho) {
        const columna = asaAncho.dataset.tablaAncho ?? "";
        const delta =
          event.key === "ArrowRight"
            ? ANCHO_COLUMNA_PASO
            : event.key === "ArrowLeft"
              ? -ANCHO_COLUMNA_PASO
              : 0;
        if (delta) {
          event.preventDefault();
          aplicarAncho(columna, anchoDe(columna) + delta);
        } else if (event.key === "Home") {
          event.preventDefault();
          aplicarAncho(columna, ANCHO_COLUMNA_DEFECTO);
        } else if (event.key === "End") {
          event.preventDefault();
          aplicarAncho(columna, anchoAjustado(columna));
        }
        return;
      }
      if (fila && objetivo === fila && event.key === " ") {
        event.preventDefault();
        const registro = filaPorId(fila.dataset.fila);
        if (registro) {
          const pares = columnasMostradas().map((columna): [string, string] => [
            columna,
            textoCompleto(registro, columna),
          ]);
          mostrarTip(fila, `Entidad ${registro.id + 1}`, pares, true, true);
        }
        return;
      }
      if (fila && objetivo === fila) {
        if (event.key === "Enter") {
          event.preventDefault();
          irA(Number(fila.dataset.fila));
          return;
        }
        const filas = [...p.querySelectorAll<HTMLElement>("tr[data-fila]")];
        const i = filas.indexOf(fila);
        const destino =
          event.key === "ArrowDown"
            ? filas[i + 1]
            : event.key === "ArrowUp"
              ? filas[i - 1]
              : event.key === "Home"
                ? filas[0]
                : event.key === "End"
                  ? filas[filas.length - 1]
                  : undefined;
        if (destino) {
          event.preventDefault();
          fila.tabIndex = -1;
          destino.tabIndex = 0;
          destino.focus();
        }
        return;
      }
      if (objetivo.hasAttribute("data-tabla-asa")) {
        const paso =
          event.key === "ArrowUp"
            ? PASO_ALTO
            : event.key === "ArrowDown"
              ? -PASO_ALTO
              : event.key === "PageUp"
                ? PASO_ALTO * 4
                : event.key === "PageDown"
                  ? -PASO_ALTO * 4
                  : 0;
        if (!paso) return;
        event.preventDefault();
        altoPx = limitarAlto(altoPx + paso);
        aplicarAlto();
      }
    });
    const asa = p.querySelector<HTMLElement>("[data-tabla-asa]");
    asa?.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      asa.setPointerCapture?.(event.pointerId);
      const inicioY = event.clientY;
      const inicioAlto = altoPx;
      const mover = (mov: PointerEvent): void => {
        altoPx = limitarAlto(inicioAlto + inicioY - mov.clientY);
        aplicarAlto();
      };
      const soltar = (): void => {
        asa.removeEventListener("pointermove", mover);
        asa.removeEventListener("pointerup", soltar);
        asa.removeEventListener("pointercancel", soltar);
      };
      asa.addEventListener("pointermove", mover);
      asa.addEventListener("pointerup", soltar);
      asa.addEventListener("pointercancel", soltar);
    });
  }

  return {
    abrir,
    cerrar,
    alternar: (ref) => (refActual === ref ? cerrar() : abrir(ref)),
    abiertaRef: () => refActual,
    sincronizar(capas) {
      if (refActual && !capas.some((capa) => capa.ref === refActual)) cerrar();
    },
  };
}
