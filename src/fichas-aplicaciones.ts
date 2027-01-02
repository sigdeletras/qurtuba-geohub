/**
 * Contenido de las fichas de aplicación (`ficha.html?app=<id>`).
 *
 * Va aparte del registro (`viewer-apps.ts`) porque los visores no necesitan ni
 * los textos ni el historial. Especificación: `docs/specs/fichas-aplicaciones.md`.
 */
import {
  COBERTURA_PNOA_CORDOBA,
  type AplicacionId,
  type ModuloId,
} from "./viewer-apps";
import { LOD1_DATUM_NOTE } from "./viewer-capabilities";

export type Tarea = { titulo: string; pasos: string[]; modulos: ModuloId[] };

/** Lo visible y, plegado en «Detalle técnico», el resto. */
export type Apartado = { visible: string[]; detalle?: string[] };

export type TipoCambio = "novedad" | "mejora" | "correccion";

export type Cambio = { tipo: TipoCambio; texto: string; pr: number[] };

export type EntradaHistorial = { fecha: string; cambios: Cambio[] };

/** Alcance aprobado: `feature` es su identificador en el backlog y su especificación. */
export type Planificado = { texto: string; feature: string };

/** Idea sin aprobar: enlaza a su Issue o, si no lo tiene, al registro de ideas. */
export type EnEstudio = { texto: string; issue?: number; idea?: string };

export type FichaAplicacion = {
  resumen: string;
  tareas: Tarea[];
  /** Aclaración sobre dónde están las herramientas. */
  notaHerramientas?: string[];
  alcance: Apartado;
  datos: Apartado;
  limitaciones: Apartado;
  historial: EntradaHistorial[];
  planificado: Planificado[];
  enEstudio: EnEstudio[];
};

type CambioPublicado = Cambio & { fecha: string; apps: AplicacionId[] };

const EXP: AplicacionId[] = ["explorador"];
const GEM: AplicacionId[] = ["gemelo-urbano"];
const AEREA: AplicacionId[] = ["vista-aerea-3d"];
const MAPAS: AplicacionId[] = [...EXP, ...GEM];
const TODAS: AplicacionId[] = [...MAPAS, ...AEREA];

function cambio(
  fecha: string,
  tipo: TipoCambio,
  apps: AplicacionId[],
  pr: number[],
  texto: string,
): CambioPublicado {
  return { fecha, tipo, apps, pr, texto };
}

/**
 * Cambios que el visitante puede notar, con la fecha de integración en `master`.
 * Añadir aquí una línea actualiza el historial y la versión.
 */
const CAMBIOS: CambioPublicado[] = [
  cambio(
    "2027-01-02",
    "correccion",
    GEM,
    [356],
    "El doble toque y la pulsación larga seleccionan el edificio correcto.",
  ),
  cambio(
    "2027-01-02",
    "novedad",
    GEM,
    [355],
    "Se pueden filtrar los edificios dibujando una zona en el mapa.",
  ),
  cambio(
    "2027-01-02",
    "novedad",
    GEM,
    [348],
    "Se pueden filtrar los edificios desde los gráficos.",
  ),
  cambio(
    "2027-01-02",
    "correccion",
    MAPAS,
    [340],
    "La tabla de datos muestra filas con el móvil en horizontal.",
  ),
  cambio(
    "2027-01-01",
    "novedad",
    GEM,
    [310, 312],
    "Panel de cifras y gráficos de cada ámbito, también en el móvil.",
  ),
  cambio(
    "2027-01-01",
    "correccion",
    GEM,
    [324, 327],
    "El panel funciona con el móvil en horizontal y los edificios se eligen con un toque.",
  ),
  cambio(
    "2027-01-01",
    "novedad",
    MAPAS,
    [313],
    "El catálogo incluye alojamientos y otros servicios turísticos del registro oficial.",
  ),
  cambio(
    "2027-01-01",
    "mejora",
    TODAS,
    [328],
    "Los botones usan iconos comunes en las tres aplicaciones.",
  ),
  cambio(
    "2026-12-31",
    "novedad",
    EXP,
    [297],
    "Se puede abrir un tema completo desde el catálogo.",
  ),
  cambio(
    "2026-12-31",
    "mejora",
    MAPAS,
    [297],
    "Cada recurso del catálogo tiene su propio color y símbolo.",
  ),
  cambio(
    "2026-12-31",
    "novedad",
    GEM,
    [300],
    "Las cifras se calculan para cada ámbito y no cambian al mover el mapa.",
  ),
  cambio(
    "2026-12-30",
    "correccion",
    TODAS,
    [272, 284],
    "Mejoran el uso con teclado, el tamaño de los botones táctiles y los avisos.",
  ),
  cambio(
    "2026-12-28",
    "novedad",
    TODAS,
    [230],
    "Se puede compartir lo que ves con un enlace.",
  ),
  cambio(
    "2026-12-28",
    "novedad",
    MAPAS,
    [229],
    "Los datos del catálogo admiten etiquetas, formas de punto y tramas.",
  ),
  cambio(
    "2026-12-28",
    "novedad",
    EXP,
    [221, 224],
    "El Explorador pasa a ser una aplicación propia.",
  ),
  cambio(
    "2026-12-28",
    "novedad",
    GEM,
    [221],
    "El Gemelo urbano pasa a ser una aplicación propia.",
  ),
  cambio(
    "2026-12-28",
    "novedad",
    AEREA,
    [224],
    "La Vista aérea 3D pasa a ser una aplicación propia.",
  ),
  cambio(
    "2026-12-27",
    "novedad",
    GEM,
    [210],
    "Se añaden los edificios de Santa Cruz y del polígono Las Quemadas.",
  ),
  cambio(
    "2026-12-27",
    "novedad",
    GEM,
    [196, 206],
    "Cada edificio muestra año de construcción, portal, barrio y distrito.",
  ),
  cambio(
    "2026-12-26",
    "novedad",
    MAPAS,
    [183, 188, 192],
    "El catálogo suma mapas de la Junta de Andalucía y su callejero.",
  ),
  cambio(
    "2026-12-18",
    "novedad",
    MAPAS,
    [167, 172],
    "Se pueden cargar datos del catálogo en el mapa.",
  ),
  cambio("2026-12-14", "novedad", GEM, [127], "Edificios en 3D del Noroeste."),
  cambio("2026-12-14", "novedad", MAPAS, [129], "Se puede elegir el mapa de fondo."),
  cambio(
    "2026-12-14",
    "correccion",
    TODAS,
    [132],
    "La cabecera, la barra y los paneles se ven bien en el móvil.",
  ),
  cambio(
    "2026-12-11",
    "mejora",
    TODAS,
    [98, 99],
    "Los resultados del buscador se pueden copiar y abrir en el Catastro.",
  ),
  cambio(
    "2026-12-10",
    "novedad",
    TODAS,
    [83],
    "Buscador de direcciones y referencias catastrales.",
  ),
  cambio(
    "2026-12-07",
    "novedad",
    MAPAS,
    [44],
    "Se pueden tomar medidas sobre el plano.",
  ),
  cambio(
    "2026-12-07",
    "novedad",
    AEREA,
    [49],
    "Se pueden consultar coordenadas sobre el modelo en 3D.",
  ),
  cambio(
    "2026-12-06",
    "novedad",
    [...EXP, ...AEREA],
    [9],
    "Primera versión del visor, en 2D y 3D.",
  ),
];

/** Agrupa por fecha, de la más reciente a la más antigua. */
function historialDe(app: AplicacionId): EntradaHistorial[] {
  const porFecha = new Map<string, Cambio[]>();
  for (const { fecha, apps, ...resto } of CAMBIOS) {
    if (!apps.includes(app)) continue;
    porFecha.set(fecha, [...(porFecha.get(fecha) ?? []), resto]);
  }
  return [...porFecha]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([fecha, cambios]) => ({ fecha, cambios }));
}

const PASOS_BUSCAR =
  "Pulsa «Buscar» y escribe una dirección, un lugar o una referencia catastral.";

const LICENCIA_CATALOGO =
  "Datos del catálogo: cada recurso indica quién lo publica y con qué licencia.";

const PLANIFICADO_TEMATICA: Planificado = {
  texto: "Cargar de una vez todos los datos de un tema desde el panel «Catálogo».",
  feature: "cargar-tematica-panel",
};

const PLANIFICADO_DISTANCIA: Planificado = {
  texto: "Ver qué hay a una distancia a pie desde un punto.",
  feature: "area-influencia-herramienta",
};

const EXPLORADOR: FichaAplicacion = {
  resumen:
    "Mapa de Córdoba para ver datos abiertos, tomar medidas y compartir lo que ves.",
  tareas: [
    {
      titulo: "Encontrar un lugar",
      modulos: ["buscador"],
      pasos: [PASOS_BUSCAR, "Elige una sugerencia y el mapa irá hasta ella."],
    },
    {
      titulo: "Ver datos abiertos en el mapa",
      modulos: ["catalogo"],
      pasos: [
        "Pulsa «Catálogo» y busca el tema que te interesa.",
        "Pulsa «Cargar» junto a un recurso, es decir, una capa de datos.",
      ],
    },
    {
      titulo: "Abrir un tema completo",
      modulos: ["catalogo"],
      pasos: [
        "En la página «Catálogo de datos» de la web, pulsa «Ver en el mapa» en un tema.",
        "Verás sus recursos principales. Los demás se activan en «Cargados».",
      ],
    },
    {
      titulo: "Consultar la tabla y cambiar el estilo de un recurso",
      modulos: ["catalogo"],
      pasos: [
        "Pulsa «Cargados» y busca el recurso.",
        "El botón «Tabla de atributos» muestra sus datos en filas.",
        "El botón «Información» permite cambiar colores y símbolos.",
      ],
    },
    {
      titulo: "Medir en planta",
      modulos: ["mediciones-2d"],
      pasos: [
        "Pulsa «Mediciones» y elige «Coord.», «Dist.», «Long.» o «Área».",
        "Marca los puntos en el mapa. En longitud y área, acaba con «Terminar».",
      ],
    },
    {
      titulo: "Cambiar el mapa base",
      modulos: ["mapas-base"],
      pasos: [
        "Pulsa «Mapa base» y elige «Ortofoto PNOA», «OpenStreetMap» o «Mapa Base IGN».",
      ],
    },
    {
      titulo: "Compartir la vista",
      modulos: [],
      pasos: ["Pulsa «Compartir» y después «Copiar enlace»."],
    },
  ],
  notaHerramientas: [
    "En el móvil los botones solo muestran iconos. De arriba abajo: Buscar, Mapa base, Catálogo, Cargados, Mediciones, Compartir y Ficha.",
    "«Tabla de atributos» e «Información» son iconos también en escritorio: una tabla y una «i».",
  ],
  alcance: {
    visible: [
      "Cubre todo el municipio de Córdoba.",
      "Es un mapa plano: no tiene edificios en 3D ni fotografías en 3D.",
      "Para eso están el Gemelo urbano y la Vista aérea 3D.",
    ],
    detalle: [
      "Ámbito municipal de Córdoba; no se limita la navegación a un barrio o área demostrativa.",
      "Solo vista 2D: los edificios en 3D están en el Gemelo urbano y la malla fotográfica en la Vista aérea 3D.",
      "Las mediciones 2D usan una proyección local ETRS89 / UTM 30N (EPSG:25830) adaptada al entorno urbano de Córdoba.",
    ],
  },
  datos: {
    visible: [
      "Fotos aéreas PNOA: Instituto Geográfico Nacional (IGN). Licencia CC BY 4.0.",
      "Mapa de calles: colaboradores de OpenStreetMap. Licencia ODbL 1.0.",
      "Mapa oficial de España: IGN. Licencia CC BY 4.0.",
      LICENCIA_CATALOGO,
      "Buscador: CartoCiudad y Catastro, el registro oficial de inmuebles.",
    ],
    detalle: [
      "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
      "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0.",
      "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
      "Recursos del catálogo de datos abiertos, cada uno con su procedencia y licencia en su ficha y en la atribución del mapa.",
      "CartoCiudad y Sede Electrónica del Catastro para el buscador y los enlaces catastrales.",
    ],
  },
  limitaciones: {
    visible: [
      "Las medidas se toman sobre el plano: no tienen en cuenta cuestas ni alturas.",
      "Las medidas, búsquedas, selecciones y estilos de recursos no se guardan.",
      "El enlace que compartes tampoco los incluye.",
      "Un enlace puede verse distinto según la pantalla o si los datos han cambiado.",
    ],
    detalle: [
      "Las mediciones 2D son planimétricas: no incorporan altura, pendiente ni volumen.",
      "Los resultados de medición, la simbología personalizada de los recursos (colores, transparencia, forma y tamaño de punto, tramas y etiquetas), las selecciones y las búsquedas no se guardan ni viajan en el enlace compartido.",
      "Lo que se ve al abrir un enlace puede variar según el tamaño de la pantalla y si los datos publicados han cambiado.",
    ],
  },
  historial: historialDe("explorador"),
  planificado: [PLANIFICADO_TEMATICA, PLANIFICADO_DISTANCIA],
  enEstudio: [
    { texto: "Añadir mapas de otros servidores (WMS).", idea: "ID-009" },
    { texto: "Imprimir el mapa y guardarlo en PDF.", idea: "ID-010" },
    { texto: "Descargar un proyecto para el programa QGIS.", idea: "ID-011" },
  ],
};

const GEMELO: FichaAplicacion = {
  resumen: "Datos y gráficos de edificios en tres ámbitos (áreas) de Córdoba.",
  tareas: [
    {
      titulo: "Resumir un ámbito",
      modulos: ["lod1"],
      pasos: [
        "Elige un «Ámbito»: cifras y gráficos lo describen.",
        "«Centrar en el ámbito», junto al zoom, te lleva a él.",
      ],
    },
    {
      titulo: "Filtrar edificios desde los gráficos",
      modulos: ["lod1"],
      pasos: [
        "En el móvil, pulsa «Ampliar» y elige «Uso», «Residenciales» o «Construcción».",
        "Pulsa barras de «Uso prioritario» o «Inmuebles residenciales», o elige «Desde» y «Hasta».",
        "Quita filtros con sus etiquetas o «Quitar filtros».",
      ],
    },
    {
      titulo: "Filtrar edificios por una zona",
      modulos: ["lod1"],
      pasos: [
        "En «2D», pulsa «Filtrar por zona», marca de 3 a 20 puntos y pulsa «Terminar».",
        "Con teclado, mueve el mapa con flechas y marca con Intro.",
        "Quítala con «Zona dibujada» o «Quitar filtros».",
      ],
    },
    {
      titulo: "Colorear los edificios por temática",
      modulos: ["lod1"],
      pasos: [
        "En pantalla grande, pulsa «Ver en el mapa» en un gráfico.",
        "En el móvil, pulsa «Ampliar» y elige un gráfico.",
      ],
    },
    {
      titulo: "Consultar un edificio",
      modulos: ["lod1"],
      pasos: [
        "Pulsa un edificio: verás uso, año de construcción y altura.",
        "Su ficha enlaza al Catastro (registro oficial de inmuebles) y a la foto de fachada.",
      ],
    },
    {
      titulo: "Alternar entre 2D y 3D",
      modulos: ["selector-vista"],
      pasos: ["«2D» los muestra desde arriba; «3D», con volumen."],
    },
    {
      titulo: "Añadir datos del catálogo",
      modulos: ["catalogo"],
      pasos: [
        "Pulsa «Catálogo» y «Cargar» junto a un recurso (capa de datos).",
        "En «Cargados» puedes ocultarlo o ver su tabla.",
      ],
    },
    {
      titulo: "Medir en planta",
      modulos: ["mediciones-2d"],
      pasos: [
        "En «2D», pulsa «Mediciones» y «Coord.», «Dist.», «Long.» o «Área».",
        "Marca los puntos y, en longitud y área, pulsa «Terminar».",
      ],
    },
    {
      titulo: "Encontrar un lugar",
      modulos: ["buscador"],
      pasos: ["Pulsa «Buscar» y escribe una dirección o referencia catastral."],
    },
    {
      titulo: "Cambiar el mapa base",
      modulos: ["mapas-base"],
      pasos: ["Elige el fondo en «Mapa base»."],
    },
    {
      titulo: "Compartir la vista",
      modulos: [],
      pasos: [
        "Pulsa «Compartir» y «Copiar enlace»: incluye ámbito, temática, filtros y zona.",
        "No incluye medidas, búsquedas ni estilos de recursos.",
      ],
    },
  ],
  notaHerramientas: [
    "Cada gráfico ofrece «Ver datos en tabla». En el móvil, casi todo está en «Herramientas».",
  ],
  alcance: {
    visible: [
      "Cubre el Noroeste (piloto), el núcleo de Santa Cruz y el polígono Las Quemadas.",
      "Incluye 2.198 edificios. Faltan 12, sin datos de altura.",
      "El Noroeste se delimitó a mano: no es el distrito oficial.",
    ],
    detalle: [
      "Tres ámbitos: el 05 Distrito NOROESTE (delimitación manual de trabajo, no el límite administrativo oficial), el núcleo secundario de Santa Cruz y el Pol. Ind. Las Quemadas (polígonos DERA). La ficha indica el ámbito de cada edificio.",
      "Un volumen por edificio: 2.198 con altimetría válida de 2.210 candidatos (1.370 de 1.377 en Noroeste, 386 de 387 en Santa Cruz y 442 de 446 en Las Quemadas); 12 quedan fuera por no tener ninguna parte con altura y cota.",
      "La huella es la del Building del Catastro y la altura se agrega de sus 9.295 partes enlazadas (8.162 con altimetría válida: 5.689 de 6.722 en Noroeste, 992 de 1.053 en Santa Cruz y 1.481 de 1.520 en Las Quemadas).",
      "El color representa el uso del edificio; en la temática de inmuebles residenciales, siete clases por cuantiles con una rampa cálida, y en la de fecha de construcción, siete clases alineadas con las décadas (hasta 1949, 1950–1969, 1970–1979, 1980–1989, 1990–1999, 2000–2009 y desde 2010) con una rampa fría; la calidad de la altura se indica solo en la ficha.",
      "Los indicadores y gráficos se calculan en el navegador con todos los edificios publicados del ámbito elegido; no incluyen los 12 edificios excluidos por falta de altimetría ni constituyen una estadística oficial.",
      "No incluye las teselas 3D PNOA, que se ven en la aplicación Vista aérea 3D; el LOD1 se muestra sobre el mapa base, sin co-registro con ellas.",
      "Los recursos del catálogo se superponen a los edificios como contexto.",
    ],
  },
  datos: {
    visible: [
      "Edificios: Catastro, licencia propia.",
      "Alturas: Instituto Geográfico Nacional (IGN), CC BY 4.0.",
      "Direcciones y barrios: Junta de Andalucía, CC BY 4.0.",
      "Fondos: PNOA e IGN (CC BY 4.0), OpenStreetMap (ODbL 1.0).",
      "Catálogo: cada recurso indica autor y licencia.",
    ],
    detalle: [
      "Building de Catastro para huella, uso, superficies, inmuebles, fecha de construcción (el año del campo `beginning` de Catastro INSPIRE; Catastro informa solo el año) y enlaces al Catastro y a la imagen de fachada, y BuildingPart enriquecida con alturas y cotas derivadas de MDT02 (IGN/CNIG).",
      "Direcciones del Callejero Digital de Andalucía Unificado (CDAU) y barrios y distritos de DERA, con licencia CC BY 4.0.",
      "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
      "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0, conforme a la política de uso de teselas de OSM.",
      "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
      "GeoJSON estático generado a partir de un GeoPackage de validación.",
      "Recursos del catálogo de datos abiertos, cada uno con su procedencia y licencia.",
    ],
  },
  limitaciones: {
    visible: [
      "Los volúmenes son aproximados: sin tejados ni patios detallados.",
      "El terreno se dibuja plano: no sirven para medir alturas con precisión.",
      "No está comprobado desde qué nivel se miden las alturas: no las combines con la Vista aérea 3D.",
      "Son datos en validación, no información ni estadística oficial.",
      "No acreditan la situación física, jurídica ni económica de un inmueble.",
      "Con filtros, las barras pueden sumar más que la cifra de edificios.",
      "Una zona cuenta los edificios cuyo centro queda dentro.",
      "Las medidas no tienen en cuenta cuestas ni alturas.",
    ],
    detalle: [
      LOD1_DATUM_NOTE,
      "La reutilización de Catastro y MDT02 está aceptada por el mantenedor y su evidencia consta en los manifiestos del LOD1. La capa transforma los datos del Catastro: no sustituye a sus productos ni tiene fehaciencia sobre las circunstancias físicas, jurídicas o económicas de los inmuebles; las cotas derivan del MDT02 (obra derivada, CC-BY 4.0 scne.es). Se ofrece para validación.",
      "La volumetría es aproximada: no modela cubiertas, cuerpos interiores ni patios detallados.",
      "La extrusión relativa no incorpora la pendiente del terreno y no sustituye a un levantamiento.",
      "Las mediciones 2D son planimétricas: no incorporan altura, pendiente ni volumen, y no están disponibles en la vista 3D.",
      "El enlace compartido no incluye el edificio seleccionado, la simbología personalizada de los recursos, las mediciones ni las búsquedas, y lo que se ve puede variar según la pantalla y los datos publicados.",
    ],
  },
  historial: historialDe("gemelo-urbano"),
  planificado: [
    PLANIFICADO_TEMATICA,
    {
      texto:
        "Ver cuánto hay en cada ámbito de los datos cargados, como paradas o carril bici.",
      feature: "indicadores-recursos-ambito",
    },
    PLANIFICADO_DISTANCIA,
  ],
  enEstudio: [{ texto: "Ver la población de cada barrio.", idea: "ID-014" }],
};

const VISTA_AEREA: FichaAplicacion = {
  resumen:
    "Para recorrer en 3D una parte de Córdoba, reconstruida a partir de fotografías tomadas desde el aire.",
  tareas: [
    {
      titulo: "Recorrer la ciudad en 3D",
      modulos: ["pnoa-3d"],
      pasos: [
        "Arrastra para moverte y usa la rueda o los botones de zoom para acercarte.",
        "Gira e inclina arrastrando con el botón derecho o, en pantalla táctil, con dos dedos.",
        "Con teclado, usa las flechas. Con Mayús y las flechas, giras e inclinas.",
      ],
    },
    {
      titulo: "Encontrar un lugar en la zona cubierta",
      modulos: ["buscador"],
      pasos: [
        "Pulsa «Buscar» y escribe una dirección o una referencia catastral, el código oficial de un inmueble.",
        "Si queda fuera de la zona, la aplicación avisa y va al punto cubierto más cercano.",
      ],
    },
    {
      titulo: "Consultar una coordenada",
      modulos: ["consulta-pnoa"],
      pasos: [
        "Pulsa «Consulta» y, en el menú que se abre, otra vez «Consulta».",
        "Pulsa un punto del modelo para ver su posición.",
        "Puedes guardarla con «Copiar» o borrarla con «Limpiar».",
      ],
    },
    {
      titulo: "Compartir la vista",
      modulos: [],
      pasos: [
        "Pulsa «Compartir» y «Copiar enlace»: guarda el lugar, el zoom, el giro y la inclinación.",
      ],
    },
  ],
  notaHerramientas: [
    "En el móvil los botones solo muestran iconos. De arriba abajo: Buscar, Consulta, Compartir y Ficha.",
  ],
  alcance: {
    visible: [
      "Cubre una parte del municipio de Córdoba, no todo. La cámara no sale de ella.",
      "Solo hay vista 3D: sin mapas de calles, datos del catálogo, fichas de edificios ni medidas.",
      "La zona cubierta puede cambiar cuando el IGN publique una versión nueva.",
    ],
    detalle: [
      `Zona cubierta: bloque municipal ${COBERTURA_PNOA_CORDOBA.bloque} del IGN; rectángulo aproximado [${COBERTURA_PNOA_CORDOBA.bbox.join(", ")}] (EPSG:4326: oeste, sur, este, norte), verificado el ${COBERTURA_PNOA_CORDOBA.verificado}.`,
      "Solo vista 3D, sobre un fondo neutro: no hay mapas base, catálogo, edificios LOD1 ni mediciones en planta.",
      "La cobertura procede de un servicio externo y puede cambiar cuando el IGN publique una nueva edición.",
    ],
  },
  datos: {
    visible: [
      "Modelo en 3D: PNOA, el programa de fotografía aérea del Instituto Geográfico Nacional (IGN).",
      "Buscador: CartoCiudad y Catastro, el registro oficial de inmuebles.",
    ],
    detalle: [
      `Teselas 3D PNOA publicadas por IDEE (${COBERTURA_PNOA_CORDOBA.fuente}).`,
      "CartoCiudad y Sede Electrónica del Catastro para el buscador y los enlaces catastrales.",
    ],
  },
  limitaciones: {
    visible: [
      "La «Z devuelta por PNOA 3D» no es una altitud: no uses ese número como altura.",
      "No se ha comprobado en qué unidad está ni desde qué nivel se mide.",
      "La consulta no mide: no da distancias, superficies ni alturas.",
      "Hoy no se pueden medir fachadas.",
      "Si el servicio del IGN falla, la aplicación avisa y el modelo puede no verse.",
      "En ese caso, esta ficha describe la zona, la fuente y los límites.",
      "Un enlace puede verse distinto según la pantalla o la versión del modelo.",
    ],
    detalle: [
      "El valor Z devuelto por la consulta es la «Z devuelta por PNOA 3D»: un valor bruto del servicio, sin unidad ni datum vertical verificados. No es una altitud ni sirve para mediciones verticales.",
      "La consulta no es una medición: no ofrece distancias, áreas ni alturas.",
      "El servicio del IGN puede no estar disponible; en ese caso la aplicación lo indica y el resto de la interfaz sigue operativa.",
    ],
  },
  historial: historialDe("vista-aerea-3d"),
  planificado: [],
  enEstudio: [{ texto: "Medir sobre las fachadas de los edificios.", idea: "ID-037" }],
};

const FICHAS: Record<AplicacionId, FichaAplicacion> = {
  explorador: EXPLORADOR,
  "gemelo-urbano": GEMELO,
  "vista-aerea-3d": VISTA_AEREA,
};

export function getFichaAplicacion(id: AplicacionId): FichaAplicacion {
  return FICHAS[id];
}

/** Fecha del último cambio, como `AAAA.MM.DD`. */
export function versionDeFicha(ficha: Pick<FichaAplicacion, "historial">): string {
  const ultima = ficha.historial
    .map((entrada) => entrada.fecha)
    .sort()
    .at(-1);
  return ultima?.replaceAll("-", ".") ?? "";
}
