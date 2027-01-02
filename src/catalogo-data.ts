import { textoConjunto, textoRecurso } from "./catalogo-textos";

export const CATALOGO_INDEX_URL = "./data/catalogo/index.json";

export type Tema = {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  inspire: string;
};

export type Recurso = {
  id: string;
  nombre: string;
  descripcion: string;
  formato: string;
  archivo: string;
  url_origen: string;
  bytes: number;
  sha256: string;
  entidades: number;
  geometria: string[];
  bbox: [number, number, number, number];
  /** Transformaciones aplicadas al original (recorte, reproyección…); opcional. */
  transformaciones?: string[];
  /** Origen literal que declara el productor cuando integra datos de terceros; opcional. */
  nota_origen?: string;
};

export type Dataset = {
  id: string;
  titulo: string;
  descripcion: string;
  temas: string[];
  productor: string;
  ambito: string[];
  actualizado: string | null;
  licencia: { id: string; nombre: string; url: string };
  atribucion: string;
  fuente_url: string;
  formato: string;
  color: string;
  recursos: Recurso[];
};

export type Catalogo = {
  schema_version: string;
  descargado: string;
  temas: Tema[];
  datasets: Dataset[];
};

export type Filtros = {
  texto: string;
  tema: string;
  ambito: string;
  productor: string;
  licencia: string;
  desde: string;
  hasta: string;
};

export const FILTROS_VACIOS: Filtros = {
  texto: "",
  tema: "",
  ambito: "",
  productor: "",
  licencia: "",
  desde: "",
  hasta: "",
};

export async function cargarCatalogo(
  url: string = CATALOGO_INDEX_URL,
): Promise<Catalogo> {
  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar el catálogo (HTTP ${respuesta.status}).`);
  }
  return (await respuesta.json()) as Catalogo;
}

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Descripción del índice más la llana; los usos no cuentan en la búsqueda. */
function descripcionesRecurso(dataset: Dataset, recurso: Recurso): string {
  return `${recurso.descripcion} ${textoRecurso(dataset.id, recurso.id) ?? ""}`;
}

function textoBuscable(dataset: Dataset, catalogo: Catalogo): string {
  const temas = dataset.temas
    .map((id) => catalogo.temas.find((tema) => tema.id === id)?.nombre ?? "")
    .join(" ");
  const recursos = dataset.recursos
    .map((recurso) => `${recurso.nombre} ${descripcionesRecurso(dataset, recurso)}`)
    .join(" ");
  return normalizar(
    [
      dataset.titulo,
      dataset.descripcion,
      textoConjunto(dataset.id)?.texto ?? "",
      dataset.productor,
      dataset.ambito.join(" "),
      temas,
      recursos,
    ].join(" "),
  );
}

export type RecursosCoincidentes = {
  por: "nombre" | "descripcion";
  recursos: Recurso[];
};

/**
 * Recursos que explican por qué un conjunto responde a la búsqueda. Las palabras
 * del título, productor o ámbito del conjunto no distinguen un recurso de otro.
 */
export function recursosCoincidentes(
  dataset: Dataset,
  texto: string,
): RecursosCoincidentes | null {
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0 || dataset.recursos.length < 2) return null;
  const contexto = normalizar(
    [dataset.titulo, dataset.productor, dataset.ambito.join(" ")].join(" "),
  );
  const propias = palabras.filter((palabra) => !contexto.includes(palabra));
  const conTodas = (
    buscadas: string[],
    campo: (recurso: Recurso) => string,
  ): Recurso[] =>
    dataset.recursos.filter((recurso) => {
      const valor = normalizar(campo(recurso));
      return buscadas.every((palabra) => valor.includes(palabra));
    });

  const porNombre = conTodas(
    propias.length > 0 ? propias : palabras,
    (recurso) => recurso.nombre,
  );
  if (porNombre.length > 0) return { por: "nombre", recursos: porNombre };
  if (propias.length === 0) return null;
  const porDescripcion = conTodas(
    propias,
    (recurso) => `${recurso.nombre} ${descripcionesRecurso(dataset, recurso)}`,
  );
  return porDescripcion.length > 0
    ? { por: "descripcion", recursos: porDescripcion }
    : null;
}

/** Palabras buscadas que aparecen en el título o en el nombre de algún recurso. */
function coincidenciasEnNombre(dataset: Dataset, palabras: string[]): number {
  const nombres = normalizar(
    [dataset.titulo, ...dataset.recursos.map((recurso) => recurso.nombre)].join(" "),
  );
  return palabras.filter((palabra) => nombres.includes(palabra)).length;
}

/** Con texto, los conjuntos que coinciden por nombre van antes que el resto. */
export function filtrarDatasets(
  catalogo: Catalogo,
  filtros: Partial<Filtros>,
): Dataset[] {
  const palabras = normalizar(filtros.texto ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const filtrados = catalogo.datasets.filter((dataset) => {
    if (filtros.tema && !dataset.temas.includes(filtros.tema)) return false;
    if (filtros.ambito && !dataset.ambito.includes(filtros.ambito)) return false;
    if (filtros.productor && dataset.productor !== filtros.productor) return false;
    if (filtros.licencia && dataset.licencia.id !== filtros.licencia) return false;
    if (filtros.desde || filtros.hasta) {
      if (!dataset.actualizado) return false;
      if (filtros.desde && dataset.actualizado < filtros.desde) return false;
      if (filtros.hasta && dataset.actualizado > filtros.hasta) return false;
    }
    if (palabras.length > 0) {
      const texto = textoBuscable(dataset, catalogo);
      return palabras.every((palabra) => texto.includes(palabra));
    }
    return true;
  });
  // La ordenación es estable: a igualdad se conserva el orden del catálogo.
  return filtrados.sort(
    (a, b) => coincidenciasEnNombre(b, palabras) - coincidenciasEnNombre(a, palabras),
  );
}

export function contarPorTema(catalogo: Catalogo): Map<string, number> {
  const cuentas = new Map<string, number>();
  for (const tema of catalogo.temas) cuentas.set(tema.id, 0);
  for (const dataset of catalogo.datasets) {
    for (const id of dataset.temas) {
      cuentas.set(id, (cuentas.get(id) ?? 0) + 1);
    }
  }
  return cuentas;
}

export function contarRecursos(datasets: Dataset[]): number {
  return datasets.reduce((total, dataset) => total + dataset.recursos.length, 0);
}

export type CifrasCatalogo = {
  tematicas: number;
  datasets: number;
  recursos: number;
  organismos: number;
};

function normalizarOrganismo(productor: string): string {
  return normalizar(productor).replace(/\s+/g, " ");
}

/** Cifras globales del catálogo; las usan la portada (en el build) y el listado. */
export function contarCatalogo(catalogo: Catalogo): CifrasCatalogo {
  const temasUsados = new Set(catalogo.datasets.flatMap((dataset) => dataset.temas));
  const organismos = new Set(
    catalogo.datasets.map((dataset) => normalizarOrganismo(dataset.productor)),
  );
  organismos.delete("");
  return {
    tematicas: catalogo.temas.filter((tema) => temasUsados.has(tema.id)).length,
    datasets: catalogo.datasets.length,
    recursos: contarRecursos(catalogo.datasets),
    organismos: organismos.size,
  };
}

function cifraEtiquetada(valor: number, singular: string, plural: string): string {
  return `<li><strong>${valor.toLocaleString("es-ES")}</strong> ${valor === 1 ? singular : plural}</li>`;
}

export function renderCifrasCatalogo(cifras: CifrasCatalogo | null): string {
  if (!cifras) return "";
  return `<ul class="cat-figures" role="list" aria-label="Contenido del catálogo">
    ${cifraEtiquetada(cifras.tematicas, "temática", "temáticas")}
    ${cifraEtiquetada(cifras.datasets, "dataset", "datasets")}
    ${cifraEtiquetada(cifras.recursos, "recurso", "recursos")}
    ${cifraEtiquetada(cifras.organismos, "organismo", "organismos")}
  </ul>`;
}

export function contarRecursosPorTema(catalogo: Catalogo): Map<string, number> {
  const cuentas = new Map<string, number>();
  for (const tema of catalogo.temas) cuentas.set(tema.id, 0);
  for (const dataset of catalogo.datasets) {
    for (const id of dataset.temas) {
      cuentas.set(id, (cuentas.get(id) ?? 0) + dataset.recursos.length);
    }
  }
  return cuentas;
}

export function etiquetaConjuntos(total: number): string {
  return `${total} ${total === 1 ? "conjunto de datos" : "conjuntos de datos"}`;
}

export function etiquetaRecursos(total: number): string {
  return `${total} ${total === 1 ? "recurso" : "recursos"}`;
}

/** Texto de apoyo: recorta en un límite de palabra y añade puntos suspensivos. */
export function resumirTexto(texto: string, maximo = 140): string {
  const limpio = texto.trim();
  if (limpio.length <= maximo) return limpio;
  return `${limpio.slice(0, maximo).replace(/\s+\S*$/, "")}…`;
}

export function valoresUnicos(
  catalogo: Catalogo,
  campo: "ambito" | "productor" | "licencia",
): string[] {
  const valores = new Set<string>();
  for (const dataset of catalogo.datasets) {
    if (campo === "ambito") dataset.ambito.forEach((v) => valores.add(v));
    else if (campo === "productor") valores.add(dataset.productor);
    else valores.add(dataset.licencia.id);
  }
  return [...valores].sort((a, b) => a.localeCompare(b, "es"));
}

export function filtrosDesdeUrl(search: string): Filtros {
  const params = new URLSearchParams(search);
  return {
    texto: params.get("q") ?? "",
    tema: params.get("tema") ?? "",
    ambito: params.get("ambito") ?? "",
    productor: params.get("productor") ?? "",
    licencia: params.get("licencia") ?? "",
    desde: params.get("desde") ?? "",
    hasta: params.get("hasta") ?? "",
  };
}

export function urlCatalogo(
  filtros: Partial<Filtros> = {},
  datasetId?: string,
  recursoId?: string,
): string {
  const params = new URLSearchParams();
  if (datasetId) params.set("dataset", datasetId);
  if (datasetId && recursoId) params.set("recurso", recursoId);
  const mapa: Array<[keyof Filtros, string]> = [
    ["texto", "q"],
    ["tema", "tema"],
    ["ambito", "ambito"],
    ["productor", "productor"],
    ["licencia", "licencia"],
    ["desde", "desde"],
    ["hasta", "hasta"],
  ];
  for (const [campo, clave] of mapa) {
    const valor = filtros[campo];
    if (valor) params.set(clave, valor);
  }
  const query = params.toString();
  return query ? `./catalogo.html?${query}` : "./catalogo.html";
}

export function buscarRecurso(
  catalogo: Catalogo,
  referencia: string,
): { dataset: Dataset; recurso: Recurso } | null {
  const [datasetId, recursoId] = referencia.split("/");
  const dataset = catalogo.datasets.find((item) => item.id === datasetId);
  const recurso = dataset?.recursos.find((item) => item.id === recursoId);
  return dataset && recurso ? { dataset, recurso } : null;
}

/**
 * Recursos del antiguo conjunto `movilidad-cartografia` y el conjunto que hoy los
 * publica. Debe coincidir con `REPARTO` (`scripts/catalogo-municipal.mjs`).
 */
const RECURSOS_REPARTIDOS: Record<string, string[]> = {
  "movilidad-aparcamiento": [
    "zonas-carga-descarga-geojson",
    "paradas-de-taxi",
    "bicicletas",
    "bus",
    "motos",
    "parking",
    "puntos-de-recarga",
    "zonas-pmr",
    "zona-azul",
  ],
  "patrimonio-cultura": [
    "banos-arabes",
    "casas-y-palacios",
    "esculturas",
    "iglesias-fernandinas",
    "monumentos",
    "puertas-y-murallas",
    "museos",
    "teatros",
    "patios-2023",
    "fuentes-y-jardines",
  ],
  "equipamientos-municipales": [
    "colegios",
    "oficinas-de-atencion",
    "dependencias-municipales",
    "cpa-mayores",
    "centros-servicios-sociales",
    "ayuntamiento",
  ],
  "distritos-municipales": ["distritos"],
  ecoparques: ["ecoparques-puntos"],
};

const EQUIVALENCIAS = new Map<string, string>([
  ...Object.entries(RECURSOS_REPARTIDOS).flatMap(([datasetId, ids]) =>
    ids.map((id): [string, string] => [
      `movilidad-cartografia/${id}`,
      `${datasetId}/${id}`,
    ]),
  ),
  // Las zonas verdes DERA tienen conjunto propio desde #255.
  ["dera-sistema-urbano/t07-06-zonaverde", "dera-zonas-verdes/t07-06-zonaverde"],
]);

/** Referencia vigente de un recurso; sin equivalencia, la recibida. */
export function resolverReferencia(referencia: string): string {
  return EQUIVALENCIAS.get(referencia) ?? referencia;
}

/** El Explorador con todas las capas de una temática. */
export function urlVisorTema(temaId: string): string {
  return `./visor.html?tematica=${encodeURIComponent(temaId)}`;
}

export function urlVisorRecurso(datasetId: string, recursoId: string): string {
  return `./visor.html?catalogo=${encodeURIComponent(`${datasetId}/${recursoId}`)}`;
}

export function formatearBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function formatearFecha(iso: string | null): string {
  if (!iso) return "No disponible";
  const [anio, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${anio}`;
}

export function escaparHtml(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
