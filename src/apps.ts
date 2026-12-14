export type Vista = "2d" | "3d";
export type TipoHerramienta = "vista" | "operacion";
export type MenuHerramientas = "mediciones" | "edificios";
export type EstadoAplicacion = "disponible" | "en-preparacion" | "despublicada";
export type Recurso3D = "pnoa" | "lod1";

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

export type Aplicacion = {
  id: string;
  nombre: string;
  tarea: string;
  resumen: string;
  estado: EstadoAplicacion;
  herramientas: string[];
  vistaInicial: Vista;
  vistas: Partial<Record<Vista, ConfiguracionVista>>;
  ambito: Ambito;
  recurso3d?: Recurso3D;
  contenidoFicha: ContenidoFicha;
};

export type EstadoVisor = {
  aplicacion: Aplicacion | null;
  vista: Vista;
  mensaje: string | null;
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

export const MEDICIONES: Aplicacion = {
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
      "Consultar coordenadas y medir distancias, longitudes, perímetros y superficies sobre el mapa base seleccionado en 2D, con PNOA, OpenStreetMap o Mapa Base IGN. En 3D permite consultar la coordenada de intersección sobre las teselas PNOA.",
    comoSeUsa: [
      "Elige la vista 2D o 3D en la botonera del visor.",
      "Cambia el mapa base desde la barra de herramientas entre la ortofoto PNOA, OpenStreetMap y el Mapa Base del IGN/CNIG.",
      "En 2D, activa coordenadas, distancia, longitud o área y añade puntos sobre el mapa.",
      "Usa Terminar para cerrar una medición, Deshacer para retirar el último punto y Limpiar para empezar de nuevo.",
      "Copia el resultado desde el panel contextual si necesitas reutilizarlo.",
      "En 3D, activa Consulta y haz clic sobre el terreno para obtener la coordenada de intersección.",
    ],
    alcance: [
      "Ámbito municipal de Córdoba; no se limita la navegación a un barrio o área demostrativa.",
      "Las mediciones 2D usan una proyección local ETRS89 / UTM 30N (EPSG:25830) adaptada al entorno urbano de Córdoba.",
      "La vista 3D se limita a la consulta de coordenadas sobre teselas PNOA; no incluye mediciones métricas en 3D.",
    ],
    datos: [
      "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
      "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0, conforme a la política de uso de teselas de OSM.",
      "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
      "Teselas 3D PNOA publicadas por IDEE.",
    ],
    limitaciones: [
      "El mapa base seleccionado no se guarda al recargar la página ni al cambiar de aplicación.",
      "Las mediciones 2D son planimétricas: no incorporan altura, pendiente ni volumen.",
      "El valor Z devuelto por PNOA 3D se muestra como valor bruto del servicio; no se etiqueta como altitud ni se usa para mediciones verticales.",
      "Los resultados no se guardan al recargar la página ni al cambiar de aplicación.",
      "Los resultados son orientativos y no sustituyen a un levantamiento topográfico ni a datos oficiales.",
    ],
  },
};

export const EDIFICIOS_NOROESTE: Aplicacion = {
  id: "edificios-noroeste",
  nombre: "Edificios 3D",
  tarea: "Explorar los volúmenes LOD1 del Distrito Noroeste y consultar sus atributos.",
  resumen:
    "Piloto de gemelo digital: 1.370 edificios del Distrito Noroeste sobre el mapa base seleccionado (PNOA por defecto), extruidos en 3D y en vista cenital en 2D, con temáticas por uso, viviendas y fecha de edición, resumen estadístico de la zona visible, ficha catastral y enlaces al Catastro y a la imagen de fachada.",
  estado: "disponible",
  herramientas: ["vista-2d", "vista-3d", "seleccionar-edificio"],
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
  recurso3d: "lod1",
  contenidoFicha: {
    quePermite:
      "Navegar por la muestra del Distrito Noroeste en 3D o en vista cenital 2D, identificar los edificios por uso, viviendas o fecha de edición, consultar un resumen estadístico de los edificios visibles en el encuadre, abrir su parcela en la Sede del Catastro y su imagen de fachada, y consultar su referencia catastral, viviendas, plantas, altura, cotas y superficies.",
    comoSeUsa: [
      "La capa de edificios se carga sobre el mapa base: volúmenes extruidos en 3D y huellas en vista cenital en 2D.",
      "Cambia el mapa base desde la barra de herramientas entre la ortofoto PNOA, OpenStreetMap y el Mapa Base del IGN/CNIG sin perder la selección.",
      "Haz clic en un edificio para seleccionarlo y leer sus atributos en el panel.",
      "Cambia la temática entre Uso, Viviendas y Edición para recolorear los edificios y su leyenda.",
      "Pulsa Resumen para consultar edificios, viviendas y alturas de la zona visible, con gráficos por uso, viviendas y fecha de edición; se actualiza al desplazar o acercar el mapa.",
      "Pulsa Edificios o Resumen para plegar o desplegar cada panel de forma independiente y ver el que prefieras o ambos.",
      "Abre la referencia catastral o la imagen de fachada para consultar el edificio en el Catastro.",
      "Haz clic fuera de los edificios o pulsa Limpiar selección para deseleccionar.",
      "Cambia a 2D para ver la capa de edificios en vista cenital, sin extrusión, o vuelve a 3D para recuperar los volúmenes.",
    ],
    alcance: [
      "Piloto del 05 Distrito NOROESTE con una delimitación manual de trabajo que no es el límite administrativo oficial.",
      "Un volumen por edificio: 1.370 con altimetría válida de 1.377 candidatos; 7 quedan fuera por no tener ninguna parte con altura y cota.",
      "La huella es la del Building del Catastro y la altura se agrega de sus 6.722 partes enlazadas (5.689 con altimetría válida).",
      "El color representa el uso del edificio o, en las temáticas por viviendas y fecha de edición, siete clases por cuantiles con sendas rampas cálida y fría; la calidad de la altura se indica solo en la ficha.",
      "El Resumen cuenta en el navegador los edificios publicados cuyo centro de huella cae dentro del encuadre del mapa; no incluye los 7 edificios excluidos del piloto ni constituye una estadística oficial.",
    ],
    datos: [
      "Building de Catastro para huella, uso, superficies, viviendas, fecha de edición y enlaces al Catastro y a la imagen de fachada, y BuildingPart enriquecida con alturas y cotas derivadas de MDT02 (IGN/CNIG).",
      "Ortofotografía PNOA del IGN, con licencia CC BY 4.0 y atribución al SCNE (mapa base por defecto).",
      "OpenStreetMap Standard Tile Layer, datos © OpenStreetMap contributors, ODbL 1.0, conforme a la política de uso de teselas de OSM.",
      "Mapa Base del IGN/CNIG (WMTS IGNBaseTodo), con licencia CC BY 4.0.",
      "GeoJSON estático generado a partir de un GeoPackage de validación.",
    ],
    limitaciones: [
      "El datum vertical no está verificado: la escena no se combina con PNOA 3D ni se declara co-registro vertical.",
      "Las licencias de Catastro y MDT02 están pendientes de registro; el piloto se ofrece para validación.",
      "La volumetría es aproximada: no modela cubiertas, cuerpos interiores ni patios detallados.",
      "La extrusión relativa no incorpora la pendiente del terreno y no sustituye a un levantamiento.",
    ],
  },
};

export const APLICACIONES: Aplicacion[] = [MEDICIONES, EDIFICIOS_NOROESTE];

export function getHerramienta(id: string): Herramienta | undefined {
  return HERRAMIENTAS.find((herramienta) => herramienta.id === id);
}

export function getAplicacion(id: string): Aplicacion | undefined {
  return APLICACIONES.find((aplicacion) => aplicacion.id === id);
}

export function getAplicacionesDisponibles(
  aplicaciones: Aplicacion[] = APLICACIONES,
): Aplicacion[] {
  return aplicaciones.filter((aplicacion) => aplicacion.estado === "disponible");
}

export function getHerramientasDeAplicacion(aplicacion: Aplicacion): Herramienta[] {
  return aplicacion.herramientas
    .map((id) => getHerramienta(id))
    .filter((herramienta): herramienta is Herramienta => Boolean(herramienta));
}

export function getVistasDeAplicacion(aplicacion: Aplicacion): Vista[] {
  return (["2d", "3d"] as Vista[]).filter((vista) => vista in aplicacion.vistas);
}

export function getHerramientasDeMenu(
  aplicacion: Aplicacion,
  menu: MenuHerramientas,
  vista: Vista,
): Herramienta[] {
  return getHerramientasDeAplicacion(aplicacion).filter(
    (herramienta) =>
      herramienta.tipo === "operacion" &&
      herramienta.menu === menu &&
      herramienta.vistas.includes(vista),
  );
}

export function getMenusDeAplicacion(aplicacion: Aplicacion, vista: Vista): Menu[] {
  return MENUS.filter(
    (menu) => getHerramientasDeMenu(aplicacion, menu.id, vista).length > 0,
  );
}

export function configEfectiva(
  aplicacion: Aplicacion | null,
  vista: Vista,
): ConfiguracionVista & { centro: [number, number]; zoom: number } {
  const base = SHELL_CONFIG[vista];
  const propia = aplicacion?.vistas[vista] ?? {};
  return {
    ...base,
    ...propia,
    centro: propia.centro ?? base.centro ?? [-4.7794, 37.8882],
    zoom: propia.zoom ?? base.zoom ?? 12.5,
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

export function validarAplicaciones(
  aplicaciones: Aplicacion[] = APLICACIONES,
  herramientas: Herramienta[] = HERRAMIENTAS,
): string[] {
  const errores: string[] = [];
  const herramientaPorId = new Map<string, Herramienta>();
  const menuPorId = new Map<string, Menu>();

  for (const menu of MENUS) {
    if (menuPorId.has(menu.id)) {
      errores.push(`Menú duplicado: ${menu.id}.`);
    }
    menuPorId.set(menu.id, menu);
  }

  for (const herramienta of herramientas) {
    if (herramientaPorId.has(herramienta.id)) {
      errores.push(`Herramienta duplicada: ${herramienta.id}.`);
    }
    herramientaPorId.set(herramienta.id, herramienta);
  }

  const ids = new Set<string>();
  for (const aplicacion of aplicaciones) {
    if (ids.has(aplicacion.id)) {
      errores.push(`Aplicación duplicada: ${aplicacion.id}.`);
    }
    ids.add(aplicacion.id);

    const vistas = getVistasDeAplicacion(aplicacion);
    if (vistas.length === 0) {
      errores.push(`La aplicación ${aplicacion.id} no declara ninguna vista.`);
    }
    if (!vistas.includes(aplicacion.vistaInicial)) {
      errores.push(
        `La vista inicial de ${aplicacion.id} no está declarada entre sus vistas.`,
      );
    }

    for (const vista of vistas) {
      if (!aplicacion.herramientas.includes(`vista-${vista}`)) {
        errores.push(
          `La aplicación ${aplicacion.id} no declara la herramienta vista-${vista}.`,
        );
      }
      if (!configuracionValida(aplicacion.vistas[vista])) {
        errores.push(
          `La configuración de la vista ${vista} de ${aplicacion.id} no es válida.`,
        );
      }
    }

    const herramientasAplicacion = aplicacion.herramientas
      .map((id) => herramientaPorId.get(id))
      .filter((herramienta): herramienta is Herramienta => Boolean(herramienta));

    for (const id of aplicacion.herramientas) {
      if (!herramientaPorId.has(id)) {
        errores.push(
          `La aplicación ${aplicacion.id} usa una herramienta inexistente: ${id}.`,
        );
      }
    }

    if (
      !herramientasAplicacion.some((herramienta) => herramienta.tipo === "operacion")
    ) {
      errores.push(
        `La aplicación ${aplicacion.id} necesita al menos una herramienta de operación.`,
      );
    }

    for (const herramienta of herramientasAplicacion) {
      if (!herramienta.vistas.some((vista) => vistas.includes(vista))) {
        errores.push(
          `La herramienta ${herramienta.id} no es compatible con las vistas de ${aplicacion.id}.`,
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

    const menusAplicacion = new Set(
      herramientasAplicacion
        .filter((herramienta) => herramienta.tipo === "operacion" && herramienta.menu)
        .map((herramienta) => herramienta.menu as MenuHerramientas),
    );
    for (const menu of menusAplicacion) {
      const tieneHerramienta = herramientasAplicacion.some(
        (herramienta) =>
          herramienta.tipo === "operacion" &&
          herramienta.menu === menu &&
          herramienta.vistas.some((vista) => vistas.includes(vista)),
      );
      if (!tieneHerramienta) {
        errores.push(
          `El menú ${menu} de ${aplicacion.id} no tiene herramientas para sus vistas.`,
        );
      }
    }

    if (aplicacion.ambito.tipo !== "municipal") {
      errores.push(
        `El ámbito de ${aplicacion.id} no está soportado en esta entrega; solo se admite el ámbito municipal.`,
      );
    }

    if (!aplicacion.contenidoFicha.quePermite.trim()) {
      errores.push(
        `La ficha de ${aplicacion.id} no explica qué permite la aplicación.`,
      );
    }
  }

  return errores;
}

function normalizarVista(value: string | null): Vista | null {
  return value === "2d" || value === "3d" ? value : null;
}

export function resolverEstadoVisor(search: string): EstadoVisor {
  const params = new URLSearchParams(search);
  const aplicacionId = params.get("app");
  const vistaSolicitada = normalizarVista(params.get("view"));

  if (!aplicacionId) {
    return {
      aplicacion: null,
      vista: vistaSolicitada ?? "2d",
      mensaje: null,
    };
  }

  const aplicacion = getAplicacion(aplicacionId);
  if (!aplicacion || aplicacion.estado !== "disponible") {
    return {
      aplicacion: null,
      vista: vistaSolicitada ?? "2d",
      mensaje:
        "La aplicación solicitada no está disponible. Se muestra el modo Explorar.",
    };
  }

  if (!vistaSolicitada) {
    return { aplicacion, vista: aplicacion.vistaInicial, mensaje: null };
  }

  if (!getVistasDeAplicacion(aplicacion).includes(vistaSolicitada)) {
    return {
      aplicacion,
      vista: aplicacion.vistaInicial,
      mensaje: `La vista ${vistaSolicitada.toUpperCase()} no está disponible en ${aplicacion.nombre}. Se muestra la vista ${aplicacion.vistaInicial.toUpperCase()}.`,
    };
  }

  return { aplicacion, vista: vistaSolicitada, mensaje: null };
}

export function construirUrlVisor(aplicacion: Aplicacion | null, vista: Vista): string {
  const params = new URLSearchParams();
  if (aplicacion) {
    params.set("app", aplicacion.id);
  }
  if (aplicacion || vista !== "2d") {
    params.set("view", vista);
  }
  const query = params.toString();
  return query ? `./visor.html?${query}` : "./visor.html";
}
