export type Vista = "2d" | "3d";
export type TipoHerramienta = "vista" | "operacion";
export type MenuHerramientas = "mediciones" | "edificios";
export type EstadoCapacidad = "disponible" | "en-preparacion" | "despublicada";
export type CapacidadId = "mediciones" | "edificios-noroeste";
export type CapaId = "pnoa-3d" | "lod1-noroeste";

export type Herramienta = {
  id: string;
  tipo: TipoHerramienta;
  vistas: Vista[];
  etiqueta: string;
  nombreAccesible: string;
  menu?: MenuHerramientas;
};

export type Menu = {
  id: MenuHerramientas;
  etiqueta: string;
};

export type ConfiguracionVista = {
  centro?: [number, number];
  zoom?: number;
  pitch?: number;
  bearing?: number;
  zoomMin?: number;
  zoomMax?: number;
};

export type Ambito = { tipo: "municipal" };

export type ContenidoFicha = {
  quePermite: string;
  comoSeUsa: string[];
  alcance: string[];
  datos: string[];
  limitaciones: string[];
};

export type Capa = {
  id: CapaId;
  nombre: string;
  descripcion: string;
  vistas: Vista[];
  activaPorDefecto: boolean;
  cargaBajoDemanda: boolean;
};

export type Capacidad = {
  id: CapacidadId;
  nombre: string;
  tarea: string;
  resumen: string;
  estado: EstadoCapacidad;
  herramientas: string[];
  capa?: CapaId;
  vistaInicial: Vista;
  vistas: Partial<Record<Vista, ConfiguracionVista>>;
  ambito: Ambito;
  contenidoFicha: ContenidoFicha;
};

export type EstadoVisor = {
  vista: Vista;
  capaActiva: Record<CapaId, boolean>;
  capaInicial?: CapaId;
  menuInicial?: MenuHerramientas;
  mensaje: string | null;
};

export type OverrideEstadoVisor = {
  vista?: Vista;
  capaActiva?: Partial<Record<CapaId, boolean>>;
  capaInicial?: CapaId;
  menuInicial?: MenuHerramientas | null;
  mensaje?: string | null;
};

export const LOD1_DATUM_NOTE =
  "Datum vertical sin verificar; la capa LOD1 no se combina con las teselas 3D PNOA: sin co-registro vertical ni mediciones combinadas.";

export const LOD1_HEIGHT_HELP = `Un volumen por edificio: huella del Catastro y altura agregada de sus partes. Delimitación manual. ${LOD1_DATUM_NOTE}`;

export const LOD1_USE_HELP = "Uso prioritario según Catastro";

export const PNOA_UNAVAILABLE_MESSAGE =
  "Activa la capa «Teselas 3D PNOA» en el menú Capas para consultar coordenadas en 3D.";

export const MENSAJES = {
  capacidadNoDisponible:
    "La capacidad solicitada no está disponible. Se muestra el modo Explorar.",
  capaNoDisponible:
    "La capa solicitada no está disponible. Se muestra el modo Explorar.",
  vistaNoValida: (mostrada: Vista): string =>
    `La vista solicitada no es válida. Se muestra la vista ${mostrada.toUpperCase()}.`,
};

export const MENUS: Menu[] = [
  { id: "mediciones", etiqueta: "Mediciones" },
  { id: "edificios", etiqueta: "Edificios" },
];

export const HERRAMIENTAS: Herramienta[] = [
  {
    id: "vista-2d",
    tipo: "vista",
    vistas: ["2d"],
    etiqueta: "2D",
    nombreAccesible: "Vista 2D",
  },
  {
    id: "vista-3d",
    tipo: "vista",
    vistas: ["3d"],
    etiqueta: "3D",
    nombreAccesible: "Vista 3D",
  },
  {
    id: "coordinate",
    tipo: "operacion",
    vistas: ["2d"],
    etiqueta: "Coord.",
    nombreAccesible: "Consultar coordenadas",
    menu: "mediciones",
  },
  {
    id: "distance",
    tipo: "operacion",
    vistas: ["2d"],
    etiqueta: "Dist.",
    nombreAccesible: "Medir distancia",
    menu: "mediciones",
  },
  {
    id: "line",
    tipo: "operacion",
    vistas: ["2d"],
    etiqueta: "Long.",
    nombreAccesible: "Medir longitud",
    menu: "mediciones",
  },
  {
    id: "polygon",
    tipo: "operacion",
    vistas: ["2d"],
    etiqueta: "Área",
    nombreAccesible: "Medir área",
    menu: "mediciones",
  },
  {
    id: "pnoa-coordinate",
    tipo: "operacion",
    vistas: ["3d"],
    etiqueta: "Consulta",
    nombreAccesible: "Consultar coordenadas PNOA 3D",
    menu: "mediciones",
  },
  {
    id: "seleccionar-edificio",
    tipo: "operacion",
    vistas: ["2d", "3d"],
    etiqueta: "Seleccionar",
    nombreAccesible: "Seleccionar edificio",
    menu: "edificios",
  },
];

export const CAPAS: Capa[] = [
  {
    id: "pnoa-3d",
    nombre: "Teselas 3D PNOA",
    descripcion:
      "Teselas 3D del PNOA para visualización y mediciones propias en 3D (pendientes de desarrollo). Solo se muestra en vista 3D, es excluyente con la capa LOD1 y se conserva su estado al cambiar a 2D.",
    vistas: ["3d"],
    activaPorDefecto: true,
    cargaBajoDemanda: true,
  },
  {
    id: "lod1-noroeste",
    nombre: "Edificios LOD1",
    descripcion:
      "LOD1 de Noroeste (zona piloto), Santa Cruz y el Pol. Ind. Las Quemadas. Se carga al activar la capa y se muestra extruido en 3D o en vista cenital en 2D; es excluyente con las teselas 3D PNOA.",
    vistas: ["2d", "3d"],
    activaPorDefecto: false,
    cargaBajoDemanda: true,
  },
];

export const SHELL_CONFIG: Record<Vista, ConfiguracionVista> = {
  "2d": {
    centro: [-4.7794, 37.8882],
    zoom: 12.5,
    pitch: 0,
    bearing: 0,
  },
  "3d": {
    centro: [-4.7794, 37.8882],
    zoom: 15.5,
    pitch: 55,
    bearing: -18,
  },
};

export const PILOTO_CONFIG: Record<Vista, ConfiguracionVista> = {
  "2d": {
    centro: [-4.79519, 37.8915],
    zoom: 14.6,
    pitch: 0,
    bearing: 0,
  },
  "3d": {
    centro: [-4.79519, 37.8915],
    zoom: 15.1,
    pitch: 55,
    bearing: 18,
  },
};

export const MEDICIONES: Capacidad = {
  id: "mediciones",
  nombre: "Mediciones",
  tarea: "Consultar coordenadas y medir sobre el mapa.",
  resumen:
    "Consulta coordenadas, distancias, longitudes y superficies sobre el mapa base seleccionado (PNOA por defecto) en 2D, y consulta coordenadas de intersección sobre las teselas 3D del PNOA.",
  estado: "disponible",
  herramientas: [
    "vista-2d",
    "vista-3d",
    "coordinate",
    "distance",
    "line",
    "polygon",
    "pnoa-coordinate",
  ],
  vistaInicial: "2d",
  vistas: {
    "2d": {
      centro: [-4.7794, 37.8882],
      zoom: 12.5,
      pitch: 0,
      bearing: 0,
    },
    "3d": {
      centro: [-4.7794, 37.8882],
      zoom: 15.5,
      pitch: 55,
      bearing: -18,
    },
  },
  ambito: { tipo: "municipal" },
  contenidoFicha: {
    quePermite:
      "Consultar coordenadas y medir distancias, longitudes, perímetros y superficies sobre el mapa base seleccionado en 2D, con PNOA, OpenStreetMap o Mapa Base IGN. En 3D permite consultar la coordenada de intersección sobre las teselas PNOA cuando la capa Teselas 3D PNOA está activa.",
    comoSeUsa: [
      "Abre el menú Mediciones en la barra del visor y elige la vista 2D o 3D.",
      "Cambia el mapa base desde la barra de herramientas entre la ortofoto PNOA, OpenStreetMap y el Mapa Base del IGN/CNIG.",
      "En 2D, activa coordenadas, distancia, longitud o área y añade puntos sobre el mapa.",
      "Usa Terminar para cerrar una medición, Deshacer para retirar el último punto y Limpiar para empezar de nuevo.",
      "Copia el resultado desde el panel contextual si necesitas reutilizarlo.",
      "En 3D, comprueba que la capa Teselas 3D PNOA está activa en el menú Capas (su activación desactiva la capa LOD1), activa Consulta y haz clic sobre el terreno para obtener la coordenada de intersección.",
    ],
    alcance: [
      "Ámbito municipal de Córdoba; no se limita la navegación a un barrio o área demostrativa.",
      "Las mediciones 2D usan una proyección local ETRS89 / UTM 30N (EPSG:25830) adaptada al entorno urbano de Córdoba.",
      "La vista 3D se limita a la consulta de coordenadas sobre teselas PNOA; no incluye mediciones métricas en 3D ni mediciones combinadas con la capa LOD1.",
    ],
    datos: [
      "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
      "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0, conforme a la política de uso de teselas de OSM.",
      "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
      "Teselas 3D PNOA publicadas por IDEE.",
    ],
    limitaciones: [
      "El mapa base seleccionado no se guarda al recargar la página.",
      "Las mediciones 2D son planimétricas: no incorporan altura, pendiente ni volumen.",
      "El valor Z devuelto por PNOA 3D se muestra como valor bruto del servicio; no se etiqueta como altitud ni se usa para mediciones verticales.",
      "Los resultados no se guardan al recargar la página ni al cambiar entre 2D y 3D.",
      "Los resultados son orientativos y no sustituyen a un levantamiento topográfico ni a datos oficiales.",
    ],
  },
};

export const EDIFICIOS_NOROESTE: Capacidad = {
  id: "edificios-noroeste",
  nombre: "Edificios 3D",
  tarea:
    "Explorar los volúmenes LOD1 de Noroeste (zona piloto), Santa Cruz y el Pol. Ind. Las Quemadas y consultar sus atributos.",
  resumen:
    "Piloto de gemelo digital: 2.198 edificios de tres ámbitos (Noroeste (zona piloto), núcleo de Santa Cruz y Pol. Ind. Las Quemadas) como capa independiente sobre el mapa base seleccionado (PNOA por defecto), extruidos en 3D y en vista cenital en 2D, con temáticas por uso prioritario, inmuebles residenciales y fecha de construcción, resumen estadístico por ámbito, ficha del edificio y enlaces al Catastro y a la imagen de fachada.",
  estado: "disponible",
  herramientas: ["vista-2d", "vista-3d", "seleccionar-edificio"],
  capa: "lod1-noroeste",
  vistaInicial: "3d",
  vistas: {
    "2d": {
      centro: [-4.79519, 37.8915],
      zoom: 14.6,
      pitch: 0,
      bearing: 0,
    },
    "3d": {
      centro: [-4.79519, 37.8915],
      zoom: 15.1,
      pitch: 55,
      bearing: 18,
    },
  },
  ambito: { tipo: "municipal" },
  contenidoFicha: {
    quePermite:
      "Navegar por la muestra de los tres ámbitos en 3D o en vista cenital 2D, identificar los edificios por uso prioritario, inmuebles residenciales o fecha de construcción, consultar indicadores y gráficos de cada ámbito, abrir su parcela en la Sede del Catastro y su imagen de fachada, y consultar su referencia catastral, inmuebles, plantas, altura y superficies.",
    comoSeUsa: [
      "Abre el menú Capas del visor y activa «Edificios LOD1»; la capa se carga bajo demanda, se muestra extruida en 3D o como huellas en vista cenital en 2D y su activación desactiva las teselas 3D PNOA.",
      "Cambia el mapa base desde la barra de herramientas entre la ortofoto PNOA, OpenStreetMap y el Mapa Base del IGN/CNIG sin perder la selección.",
      "Haz clic en un edificio para seleccionarlo y abrir su ficha sobre el mapa.",
      "Pulsa «Ver en el mapa» en un gráfico (uso prioritario, inmuebles residenciales o década de construcción) para colorear los edificios con esa temática.",
      "Los indicadores y los gráficos por uso prioritario, inmuebles residenciales y década de construcción resumen el ámbito elegido en la cabecera.",
      "Para filtrar, marca barras de uso prioritario o de inmuebles residenciales y elige décadas en «Desde» y «Hasta» (en pantallas anchas, también pulsando sus barras): el mapa destaca los edificios que cumplen, atenúa el resto del ámbito y los indicadores describen los que cumplen.",
      "Cada gráfico aplica los demás filtros, pero no el suyo, para que puedas añadir categorías: por eso sus barras pueden sumar más que el indicador de edificios.",
      "En vista 2D, «Filtrar por zona» dibuja una zona de 3 a 20 vértices: pulsa en el mapa para ponerlos y termina con «Terminar» o pulsando el primero. Con teclado, mueve el mapa con las flechas, pon el vértice del centro con Intro y deshaz con Retroceso; «Añadir vértice en el centro» hace lo mismo con el dedo.",
      "Se incluyen los edificios cuyo punto central está dentro de la zona, así que una huella puede quedar parcialmente fuera. La zona se cruza con los demás filtros y se ve también en 3D.",
      "Quita los filtros con sus etiquetas o con «Quitar filtros»; cambiar de ámbito también los quita. «Compartir» incluye en el enlace los filtros activos y la zona dibujada, que no se envía a ningún servicio.",
      "Elige un ámbito y usa «Centrar en el ámbito» para ir a su zona si el encuadre actual no contiene edificios.",
      "Abre la referencia catastral o la imagen de fachada para consultar el edificio en el Catastro.",
      "Haz clic fuera de los edificios, pulsa Escape o cierra la ficha para deseleccionar.",
      "Cambia a 2D para ver la capa de edificios en vista cenital, sin extrusión, o vuelve a 3D para recuperar los volúmenes; la temática y la selección se conservan.",
    ],
    alcance: [
      "Tres ámbitos: el 05 Distrito NOROESTE (delimitación manual de trabajo, no el límite administrativo oficial), el núcleo secundario de Santa Cruz y el Pol. Ind. Las Quemadas (polígonos DERA). La ficha indica el ámbito de cada edificio.",
      "Un volumen por edificio: 2.198 con altimetría válida de 2.210 candidatos (1.370 de 1.377 en Noroeste, 386 de 387 en Santa Cruz y 442 de 446 en Las Quemadas); 12 quedan fuera por no tener ninguna parte con altura y cota.",
      "La huella es la del Building del Catastro y la altura se agrega de sus 9.295 partes enlazadas (8.162 con altimetría válida: 5.689 de 6.722 en Noroeste, 992 de 1.053 en Santa Cruz y 1.481 de 1.520 en Las Quemadas).",
      "El color representa el uso del edificio; en la temática de inmuebles residenciales, siete clases por cuantiles con una rampa cálida, y en la de fecha de construcción, siete clases alineadas con las décadas (hasta 1949, 1950–1969, 1970–1979, 1980–1989, 1990–1999, 2000–2009 y desde 2010) con una rampa fría; la calidad de la altura se indica solo en la ficha.",
      "Los indicadores y gráficos se calculan en el navegador con todos los edificios publicados del ámbito elegido; no incluyen los 12 edificios excluidos por falta de altimetría ni constituyen una estadística oficial.",
      "La capa LOD1 y las teselas 3D PNOA son excluyentes: al activar una se desactiva la otra, porque usan sistemas de renderizado y formatos que no coinciden visualmente.",
    ],
    datos: [
      "Building de Catastro para huella, uso, superficies, inmuebles, fecha de construcción (el año del campo `beginning` de Catastro INSPIRE; Catastro informa solo el año) y enlaces al Catastro y a la imagen de fachada, y BuildingPart enriquecida con alturas y cotas derivadas de MDT02 (IGN/CNIG).",
      "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
      "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0, conforme a la política de uso de teselas de OSM.",
      "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
      "Teselas 3D PNOA publicadas por IDEE, si la capa correspondiente está activa en 3D.",
      "GeoJSON estático generado a partir de un GeoPackage de validación.",
    ],
    limitaciones: [
      LOD1_DATUM_NOTE,
      "La reutilización de Catastro y MDT02 está aceptada por el mantenedor y su evidencia consta en los manifiestos del LOD1. La capa transforma los datos del Catastro: no sustituye a sus productos ni tiene fehaciencia sobre las circunstancias físicas, jurídicas o económicas de los inmuebles; las cotas derivan del MDT02 (obra derivada, CC-BY 4.0 scne.es). Se ofrece para validación.",
      "La volumetría es aproximada: no modela cubiertas, cuerpos interiores ni patios detallados.",
      "La extrusión relativa no incorpora la pendiente del terreno y no sustituye a un levantamiento.",
      "No se permiten mediciones métricas combinadas entre LOD1 y PNOA 3D.",
    ],
  },
};

export const CAPACIDADES: Capacidad[] = [MEDICIONES, EDIFICIOS_NOROESTE];

export function getHerramienta(id: string): Herramienta | undefined {
  return HERRAMIENTAS.find((herramienta) => herramienta.id === id);
}

export function getCapacidad(id: string): Capacidad | undefined {
  return CAPACIDADES.find((capacidad) => capacidad.id === id);
}

export function getCapacidadesDisponibles(
  capacidades: Capacidad[] = CAPACIDADES,
): Capacidad[] {
  return capacidades.filter((capacidad) => capacidad.estado === "disponible");
}

export function getCapa(id: string): Capa | undefined {
  return CAPAS.find((capa) => capa.id === id);
}

export function getCapacidadPorCapa(capaId: CapaId): Capacidad | undefined {
  return CAPACIDADES.find((capacidad) => capacidad.capa === capaId);
}

export function getHerramientasDeCapacidad(capacidad: Capacidad): Herramienta[] {
  return capacidad.herramientas
    .map((id) => getHerramienta(id))
    .filter((herramienta): herramienta is Herramienta => Boolean(herramienta));
}

export function getVistasDeCapacidad(capacidad: Capacidad): Vista[] {
  return (["2d", "3d"] as Vista[]).filter((vista) => vista in capacidad.vistas);
}

export function getHerramientasDeMenu(
  capacidad: Capacidad,
  menu: MenuHerramientas,
  vista: Vista,
): Herramienta[] {
  return getHerramientasDeCapacidad(capacidad).filter(
    (herramienta) =>
      herramienta.tipo === "operacion" &&
      herramienta.menu === menu &&
      herramienta.vistas.includes(vista),
  );
}

export function getMenusDeCapacidad(capacidad: Capacidad, vista: Vista): Menu[] {
  return MENUS.filter(
    (menu) => getHerramientasDeMenu(capacidad, menu.id, vista).length > 0,
  );
}

export function capaDisponibleEnVista(capaId: CapaId, vista: Vista): boolean {
  const capa = getCapa(capaId);
  return Boolean(capa?.vistas.includes(vista));
}

export function capaActivaEnVista(
  capaId: CapaId,
  vista: Vista,
  capaActiva: Record<CapaId, boolean>,
): boolean {
  return Boolean(capaActiva[capaId]) && capaDisponibleEnVista(capaId, vista);
}

export function activarCapaExclusiva(
  capaActiva: Record<CapaId, boolean>,
  capaId: CapaId,
  activa: boolean,
): void {
  if (!activa) {
    capaActiva[capaId] = false;
    return;
  }
  for (const capa of CAPAS) {
    capaActiva[capa.id] = capa.id === capaId;
  }
}

export function configEfectiva(
  capa: CapaId | null,
  vista: Vista,
): ConfiguracionVista & { centro: [number, number]; zoom: number } {
  const base = capa === "lod1-noroeste" ? PILOTO_CONFIG[vista] : SHELL_CONFIG[vista];
  return {
    ...base,
    centro: base.centro ?? [-4.7794, 37.8882],
    zoom: base.zoom ?? 12.5,
  };
}

export function crearEstadoVisor(overrides: OverrideEstadoVisor = {}): EstadoVisor {
  const capaActiva: Record<CapaId, boolean> = {
    "pnoa-3d": true,
    "lod1-noroeste": false,
    ...overrides.capaActiva,
  };
  if (capaActiva["lod1-noroeste"]) {
    capaActiva["pnoa-3d"] = false;
  }
  return {
    vista: overrides.vista ?? "2d",
    capaActiva,
    capaInicial: overrides.capaInicial,
    menuInicial: overrides.menuInicial ?? undefined,
    mensaje: overrides.mensaje ?? null,
  };
}

function configuracionValida(config: ConfiguracionVista | undefined): boolean {
  if (!config) {
    return false;
  }
  if (config.centro) {
    const [longitude, latitude] = config.centro;
    if (
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      return false;
    }
  }
  for (const value of [config.zoom, config.zoomMin, config.zoomMax]) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 24)) {
      return false;
    }
  }
  if (
    config.zoomMin !== undefined &&
    config.zoomMax !== undefined &&
    config.zoomMin > config.zoomMax
  ) {
    return false;
  }
  if (config.zoom !== undefined) {
    if (config.zoomMin !== undefined && config.zoom < config.zoomMin) {
      return false;
    }
    if (config.zoomMax !== undefined && config.zoom > config.zoomMax) {
      return false;
    }
  }
  if (
    config.pitch !== undefined &&
    (!Number.isFinite(config.pitch) || config.pitch < 0 || config.pitch > 85)
  ) {
    return false;
  }
  if (
    config.bearing !== undefined &&
    (!Number.isFinite(config.bearing) || config.bearing < -180 || config.bearing > 180)
  ) {
    return false;
  }
  return true;
}

export function validarCapacidades(
  capacidades: Capacidad[] = CAPACIDADES,
  capas: Capa[] = CAPAS,
  herramientas: Herramienta[] = HERRAMIENTAS,
): string[] {
  const errores: string[] = [];
  const herramientaPorId = new Map<string, Herramienta>();
  const menuPorId = new Map<string, Menu>();
  const capaPorId = new Map<string, Capa>();

  for (const menu of MENUS) {
    if (menuPorId.has(menu.id)) {
      errores.push(`Menú duplicado: ${menu.id}.`);
    }
    menuPorId.set(menu.id, menu);
  }

  for (const capa of capas) {
    if (capaPorId.has(capa.id)) {
      errores.push(`Capa duplicada: ${capa.id}.`);
    }
    capaPorId.set(capa.id, capa);
    const vistasCapa = (["2d", "3d"] as Vista[]).filter((vista) =>
      capa.vistas.includes(vista),
    );
    if (vistasCapa.length === 0) {
      errores.push(`La capa ${capa.id} no declara ninguna vista.`);
    }
    if (new Set(capa.vistas).size !== capa.vistas.length) {
      errores.push(`La capa ${capa.id} declara vistas duplicadas.`);
    }
  }

  for (const herramienta of herramientas) {
    if (herramientaPorId.has(herramienta.id)) {
      errores.push(`Herramienta duplicada: ${herramienta.id}.`);
    }
    herramientaPorId.set(herramienta.id, herramienta);
  }

  const ids = new Set<string>();
  for (const capacidad of capacidades) {
    if (ids.has(capacidad.id)) {
      errores.push(`Capacidad duplicada: ${capacidad.id}.`);
    }
    ids.add(capacidad.id);

    const vistas = getVistasDeCapacidad(capacidad);
    if (vistas.length === 0) {
      errores.push(`La capacidad ${capacidad.id} no declara ninguna vista.`);
    }
    if (!vistas.includes(capacidad.vistaInicial)) {
      errores.push(
        `La vista inicial de ${capacidad.id} no está declarada entre sus vistas.`,
      );
    }

    for (const vista of vistas) {
      if (!capacidad.herramientas.includes(`vista-${vista}`)) {
        errores.push(
          `La capacidad ${capacidad.id} no declara la herramienta vista-${vista}.`,
        );
      }
      if (!configuracionValida(capacidad.vistas[vista])) {
        errores.push(
          `La configuración de la vista ${vista} de ${capacidad.id} no es válida.`,
        );
      }
    }

    if (capacidad.capa && !capaPorId.has(capacidad.capa)) {
      errores.push(
        `La capacidad ${capacidad.id} usa una capa inexistente: ${capacidad.capa}.`,
      );
    }

    const herramientasCapacidad = capacidad.herramientas
      .map((id) => herramientaPorId.get(id))
      .filter((herramienta): herramienta is Herramienta => Boolean(herramienta));

    for (const id of capacidad.herramientas) {
      if (!herramientaPorId.has(id)) {
        errores.push(
          `La capacidad ${capacidad.id} usa una herramienta inexistente: ${id}.`,
        );
      }
    }

    if (
      !herramientasCapacidad.some((herramienta) => herramienta.tipo === "operacion")
    ) {
      errores.push(
        `La capacidad ${capacidad.id} necesita al menos una herramienta de operación.`,
      );
    }

    for (const herramienta of herramientasCapacidad) {
      if (!herramienta.vistas.some((vista) => vistas.includes(vista))) {
        errores.push(
          `La herramienta ${herramienta.id} no es compatible con las vistas de ${capacidad.id}.`,
        );
      }
      if (herramienta.tipo === "operacion") {
        if (!herramienta.menu) {
          errores.push(
            `La herramienta de operación ${herramienta.id} no declara un menú.`,
          );
        } else if (!menuPorId.has(herramienta.menu)) {
          errores.push(
            `La herramienta ${herramienta.id} usa un menú inexistente: ${herramienta.menu}.`,
          );
        }
      }
    }

    const menusCapacidad = new Set(
      herramientasCapacidad
        .filter((herramienta) => herramienta.tipo === "operacion" && herramienta.menu)
        .map((herramienta) => herramienta.menu as MenuHerramientas),
    );
    for (const menu of menusCapacidad) {
      const tieneHerramienta = herramientasCapacidad.some(
        (herramienta) =>
          herramienta.tipo === "operacion" &&
          herramienta.menu === menu &&
          herramienta.vistas.some((vista) => vistas.includes(vista)),
      );
      if (!tieneHerramienta) {
        errores.push(
          `El menú ${menu} de ${capacidad.id} no tiene herramientas para sus vistas.`,
        );
      }
    }

    if (capacidad.ambito.tipo !== "municipal") {
      errores.push(
        `El ámbito de ${capacidad.id} no está soportado en esta entrega; solo se admite el ámbito municipal.`,
      );
    }

    if (!capacidad.contenidoFicha.quePermite.trim()) {
      errores.push(`La ficha de ${capacidad.id} no explica qué permite la capacidad.`);
    }
  }

  return errores;
}

function normalizarVista(value: string | null): Vista | null {
  return value === "2d" || value === "3d" ? value : null;
}

export function resolverEstadoVisor(search: string): EstadoVisor {
  const params = new URLSearchParams(search);
  const appParam = params.get("app");
  const capParam = params.get("cap");
  const capaParam = params.get("capa");
  const viewParam = params.get("view");
  const vistaSolicitada = normalizarVista(viewParam);
  const capaActiva: Record<CapaId, boolean> = {
    "pnoa-3d": true,
    "lod1-noroeste": false,
  };
  let capaInicial: CapaId | undefined;
  let menuInicial: MenuHerramientas | undefined;
  let mensaje: string | null = null;

  const abrirLod1 = (): void => {
    activarCapaExclusiva(capaActiva, "lod1-noroeste", true);
    capaInicial = "lod1-noroeste";
  };

  const usarAliasApp = appParam !== null && capParam === null && capaParam === null;
  if (usarAliasApp) {
    if (appParam === "mediciones") {
      menuInicial = "mediciones";
    } else if (appParam === "edificios-noroeste") {
      abrirLod1();
    } else {
      const capacidad = getCapacidad(appParam ?? "");
      if (!capacidad || capacidad.estado !== "disponible") {
        mensaje = MENSAJES.capacidadNoDisponible;
      }
    }
  } else {
    if (capaParam !== null) {
      if (capaParam === "lod1") {
        abrirLod1();
      } else {
        mensaje = MENSAJES.capaNoDisponible;
      }
    }
    if (capParam !== null) {
      if (capParam === "mediciones") {
        menuInicial = "mediciones";
      } else if (capParam === "edificios-noroeste") {
        abrirLod1();
      } else if (!mensaje) {
        mensaje = MENSAJES.capacidadNoDisponible;
      }
    }
  }

  const vistaInicial: Vista = capaInicial === "lod1-noroeste" ? "3d" : "2d";
  let vista: Vista = vistaInicial;
  if (viewParam !== null) {
    if (vistaSolicitada) {
      vista = vistaSolicitada;
    } else {
      vista = vistaInicial;
      if (!mensaje) {
        mensaje = MENSAJES.vistaNoValida(vistaInicial);
      }
    }
  }

  return {
    vista,
    capaActiva,
    capaInicial,
    menuInicial,
    mensaje,
  };
}

export type ParametrosUrlVisor = {
  vista?: Vista;
  capaInicial?: CapaId | null;
  menuInicial?: MenuHerramientas | null;
};

export function construirUrlVisor(estado: ParametrosUrlVisor = {}): string {
  const vista = estado.vista ?? "2d";
  const params = new URLSearchParams();
  const incluirCapa = estado.capaInicial === "lod1-noroeste";
  if (incluirCapa) {
    params.set("capa", "lod1");
  }
  if (incluirCapa || vista !== "2d") {
    params.set("view", vista);
  }
  if (estado.menuInicial === "mediciones") {
    params.set("cap", "mediciones");
  }
  const query = params.toString();
  return query ? `./visor.html?${query}` : "./visor.html";
}

export function urlVisorCapacidad(capacidadId: string): string {
  if (capacidadId === "mediciones") {
    return construirUrlVisor({ vista: "2d", menuInicial: "mediciones" });
  }
  if (capacidadId === "edificios-noroeste") {
    return "./gemelo.html";
  }
  return "./visor.html";
}

export function urlFichaCapacidad(capacidadId: string): string {
  return `./ficha.html?app=${encodeURIComponent(capacidadId)}`;
}
