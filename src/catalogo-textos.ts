/**
 * Descripciones llanas de conjuntos y recursos municipales (spec
 * `catalogo-descripciones`, anexo). No están en el índice: un test obliga a
 * cubrir cada identificador y a que no sobre ninguno.
 */

export type TextoConjunto = { texto: string; uso: string };

export const TEXTOS_CONJUNTO: ReadonlyMap<string, TextoConjunto> = new Map([
  [
    "movilidad-aparcamiento",
    {
      texto:
        "Dónde aparcar, recargar un vehículo eléctrico, tomar un taxi o cargar mercancías en Córdoba, según la cartografía municipal.",
      uso: "localizar plazas reservadas o comparar los servicios de movilidad de varias zonas",
    },
  ],
  [
    "patrimonio-cultura",
    {
      texto:
        "Monumentos, museos, iglesias, palacios, patios, esculturas y otros lugares de interés cultural de la cartografía municipal.",
      uso: "preparar un recorrido o estudiar cómo se reparte el patrimonio por la ciudad",
    },
  ],
  [
    "equipamientos-municipales",
    {
      texto:
        "Colegios, oficinas de atención, centros de mayores, servicios sociales y otras dependencias de la cartografía municipal.",
      uso: "encontrar un servicio público o ver qué equipamientos hay en cada zona",
    },
  ],
  [
    "distritos-municipales",
    {
      texto:
        "Límites de los distritos de la ciudad, de las zonas periurbanas y de varias zonas industriales.",
      uso: "agrupar otros datos por distrito o saber a cuál pertenece un lugar",
    },
  ],
  [
    "zonas-verdes-por-distritos",
    {
      texto:
        "Superficies ajardinadas de Córdoba, delimitadas una a una: parques, jardines, parterres y medianas.",
      uso: "ver cómo se reparten las zonas verdes o qué hay cerca de un punto",
    },
  ],
  [
    "fuentes-de-agua-para-beber",
    {
      texto: "Fuentes de agua para beber en el espacio público de Córdoba.",
      uso: "buscar una fuente cercana o comprobar qué zonas tienen menos",
    },
  ],
  [
    "ecoparques",
    {
      texto:
        "Instalaciones municipales de recogida de residuos, como superficie y como punto con dirección y horario.",
      uso: "encontrar el ecoparque más cercano",
    },
  ],
  [
    "red-municipal-de-bibliotecas",
    {
      texto: "Bibliotecas de la red municipal de Córdoba.",
      uso: "localizar una biblioteca o ver qué zonas cubre la red",
    },
  ],
  [
    "ecopuntos",
    {
      texto: "Ecopuntos de Córdoba, con su nombre y su número.",
      uso: "localizar el ecopunto más cercano",
    },
  ],
  [
    "contenedores-papeleras",
    {
      texto:
        "Contenedores de Córdoba por tipo de residuo: orgánica, inerte, vidrio y papel o cartón.",
      uso: "ver cómo se reparten los contenedores o encontrar los más próximos",
    },
  ],
  [
    "zonas-esparcimiento-canino-zec",
    {
      texto: "Espacios destinados al esparcimiento de perros en Córdoba.",
      uso: "encontrar una zona cercana o ver qué barrios no tienen ninguna",
    },
  ],
  [
    "camaras-de-trafico",
    {
      texto: "Situación de las cámaras de tráfico de Córdoba. No incluye sus imágenes.",
      uso: "saber en qué cruces y avenidas hay cámaras",
    },
  ],
  [
    "transporte-taxi",
    {
      texto:
        "Paradas de taxi de Córdoba, según el conjunto de datos municipal dedicado al taxi.",
      uso: "encontrar una parada cercana",
    },
  ],
  [
    "dera-relieve",
    {
      texto:
        "Curvas de nivel y puertos de montaña del término municipal de Córdoba, del repertorio cartográfico andaluz DERA.",
      uso: "reconocer las zonas llanas y las de sierra",
    },
  ],
  [
    "dera-infraestructura-geografica",
    {
      texto:
        "Puntos de referencia que se usan para medir y situar con precisión en el término municipal de Córdoba.",
      uso: "localizar un vértice geodésico o una estación de posicionamiento",
    },
  ],
  [
    "dera-hidrografia",
    {
      texto:
        "Ríos, embalses, manantiales, canales y otras obras relacionadas con el agua en el término municipal de Córdoba.",
      uso: "conocer la red de ríos o localizar infraestructuras hidráulicas",
    },
  ],
  [
    "dera-medio-fisico",
    {
      texto:
        "Rocas, acuíferos, formas del terreno y clima del término municipal de Córdoba.",
      uso: "entender sobre qué terreno se asienta un lugar y su clima",
    },
  ],
  [
    "dera-usos-suelo",
    {
      texto:
        "A qué se dedica el suelo y qué tipos de paisaje hay en el término municipal de Córdoba.",
      uso: "distinguir las zonas urbanas, agrícolas y forestales",
    },
  ],
  [
    "dera-sistema-urbano",
    {
      texto:
        "Núcleos urbanos, poblaciones y edificaciones aisladas del término municipal de Córdoba.",
      uso: "situar las barriadas y los núcleos alejados de la ciudad",
    },
  ],
  [
    "dera-zonas-verdes",
    {
      texto:
        "Parques, jardines y plazas del término municipal de Córdoba, según la cartografía autonómica.",
      uso: "compararlas con las zonas verdes que publica el Ayuntamiento",
    },
  ],
  [
    "dera-tejido-economico-productivo",
    {
      texto:
        "Espacios productivos, industria agroalimentaria, minas y canteras, y centros de apoyo a empresas del término municipal de Córdoba.",
      uso: "localizar la actividad industrial y los servicios para empresas",
    },
  ],
  [
    "dera-transportes-comunicaciones",
    {
      texto:
        "Carreteras, caminos, ferrocarril, carril bici, estaciones, paradas de autobús y gasolineras del término municipal de Córdoba.",
      uso: "estudiar cómo se comunica una zona o qué transporte tiene cerca",
    },
  ],
  [
    "dera-infraestructuras-energeticas-medioambientales",
    {
      texto:
        "Plantas solares, líneas eléctricas, gasoductos, depuradoras y tratamiento de residuos en el término municipal de Córdoba.",
      uso: "saber qué infraestructuras de energía, agua o residuos hay en una zona",
    },
  ],
  [
    "dera-patrimonio",
    {
      texto:
        "Espacios naturales protegidos, montes, bienes protegidos y Patrimonio Mundial en el término municipal de Córdoba.",
      uso: "consultar qué protecciones figuran en un lugar, sin sustituir a la información oficial",
    },
  ],
  [
    "dera-servicios",
    {
      texto:
        "Sanidad, educación, comercio, deporte, seguridad y administración en el término municipal de Córdoba.",
      uso: "ver qué servicios hay en un barrio o comparar varias zonas",
    },
  ],
  [
    "dera-limites-administrativos",
    {
      texto:
        "Término municipal, barrios, secciones censales y otras divisiones de Córdoba.",
      uso: "agrupar otros datos por barrio o sección censal",
    },
  ],
  [
    "cdau-callejero",
    {
      texto:
        "Callejero digital de Andalucía en el municipio de Córdoba: calles, sus tramos y los números de portal.",
      uso: "situar direcciones en el mapa",
    },
  ],
  [
    "espand-cordoba",
    {
      texto:
        "Parcelas y establecimientos de empresas situados en polígonos y otros espacios productivos de Córdoba.",
      uso: "conocer qué actividad hay en un polígono y cómo se usa su suelo",
    },
  ],
  [
    "openrta-cordoba",
    {
      texto:
        "Alojamientos y servicios turísticos de Córdoba inscritos en el Registro de Turismo de Andalucía, por categoría. La inscripción no demuestra actividad.",
      uso: "ver en qué zonas se concentran las viviendas turísticas y los hoteles",
    },
  ],
]);

/** Clave: «conjunto/recurso». */
export const TEXTOS_RECURSO: ReadonlyMap<string, string> = new Map([
  [
    "movilidad-aparcamiento/zonas-carga-descarga-geojson",
    "Cada punto es una zona reservada para cargar y descargar mercancías, con la calle en la que está.",
  ],
  [
    "movilidad-aparcamiento/paradas-de-taxi",
    "Cada punto es una parada de taxi de la cartografía municipal, con su calle.",
  ],
  [
    "movilidad-aparcamiento/bicicletas",
    "Cada punto es un aparcamiento para bicicletas, con su calle y su número de plazas.",
  ],
  [
    "movilidad-aparcamiento/bus",
    "Tramos de calle relacionados con el autobús, con su calle, sentido y longitud. La fuente no aclara si son carriles reservados.",
  ],
  [
    "movilidad-aparcamiento/motos",
    "Cada punto es un aparcamiento para motos, con su calle y su número de plazas.",
  ],
  [
    "movilidad-aparcamiento/parking",
    "Cada punto es un aparcamiento, con su dirección y su número de plazas.",
  ],
  [
    "movilidad-aparcamiento/puntos-de-recarga",
    "Cada punto es un lugar donde recargar un vehículo eléctrico, a menudo en un hotel o un aparcamiento.",
  ],
  [
    "movilidad-aparcamiento/zonas-pmr",
    "Cada punto indica plazas de aparcamiento reservadas para personas con movilidad reducida, con su calle y número.",
  ],
  [
    "movilidad-aparcamiento/zona-azul",
    "Calles con estacionamiento regulado. Los puntos indican la calle, las plazas y el horario.",
  ],
  [
    "patrimonio-cultura/banos-arabes",
    "Los dos baños árabes de la cartografía municipal, con su dirección.",
  ],
  [
    "patrimonio-cultura/casas-y-palacios",
    "Casas y palacios de interés, con su dirección. La mitad incluye una breve descripción.",
  ],
  [
    "patrimonio-cultura/esculturas",
    "Esculturas y conjuntos monumentales de la ciudad, con su dirección. Algunas incluyen una breve descripción.",
  ],
  [
    "patrimonio-cultura/iglesias-fernandinas",
    "Iglesias fernandinas de la ciudad, con su dirección.",
  ],
  [
    "patrimonio-cultura/monumentos",
    "Monumentos como la Mezquita-Catedral, con su dirección y una descripción.",
  ],
  [
    "patrimonio-cultura/puertas-y-murallas",
    "Puertas, arcos, torres y tramos de la antigua muralla, con su dirección.",
  ],
  [
    "patrimonio-cultura/museos",
    "Museos y centros expositivos, con su dirección y una descripción.",
  ],
  ["patrimonio-cultura/teatros", "Teatros de la ciudad, con su dirección."],
  [
    "patrimonio-cultura/patios-2023",
    "Patios del año 2023, con su dirección y su zona. No refleja las ediciones posteriores.",
  ],
  [
    "patrimonio-cultura/fuentes-y-jardines",
    "Fuentes y jardines destacados de la ciudad, con su nombre. Las fuentes para beber están en otro conjunto de datos.",
  ],
  [
    "equipamientos-municipales/colegios",
    "Centros públicos de enseñanza, sobre todo colegios y escuelas infantiles, con su nombre.",
  ],
  [
    "equipamientos-municipales/oficinas-de-atencion",
    "Oficinas municipales de atención al público, con dirección, horario y teléfono.",
  ],
  [
    "equipamientos-municipales/dependencias-municipales",
    "Edificios y servicios municipales, como el Archivo Municipal o los bomberos, con su dirección.",
  ],
  [
    "equipamientos-municipales/cpa-mayores",
    "Centros de participación activa para personas mayores, con dirección y teléfono.",
  ],
  [
    "equipamientos-municipales/centros-servicios-sociales",
    "Centros de servicios sociales comunitarios, con su nombre.",
  ],
  [
    "equipamientos-municipales/ayuntamiento",
    "Sede del Ayuntamiento de Córdoba, en la calle Capitulares.",
  ],
  [
    "distritos-municipales/distritos",
    "Cada polígono es un distrito, una zona periurbana o una zona industrial. Un mismo distrito puede estar dividido en varios.",
  ],
  [
    "zonas-verdes-por-distritos/zonas-verdes-visualizacion",
    "Cada polígono es una parte de una zona verde, con su nombre. Una misma zona verde puede tener muchos.",
  ],
  [
    "fuentes-de-agua-para-beber/fuentes-de-agua-visualizacion",
    "Cada punto es una fuente, con su código, su nombre y una descripción.",
  ],
  [
    "ecoparques/ecoparques-visualizacion",
    "Superficie que ocupa cada ecoparque, con su nombre y su número.",
  ],
  [
    "ecoparques/ecoparques-puntos",
    "Cada punto es un ecoparque, con dirección, horario y teléfono.",
  ],
  [
    "red-municipal-de-bibliotecas/bibliotecas-visualizacion",
    "Cada punto es una biblioteca municipal, con su nombre.",
  ],
  [
    "ecopuntos/ecopuntos-visualizacion",
    "Cada punto es un ecopunto, con su nombre y su número.",
  ],
  [
    "contenedores-papeleras/contenedores-papeleras-visualizacion",
    "Cada punto es un contenedor, con el tipo de residuo, su capacidad en litros y, casi siempre, su calle.",
  ],
  [
    "zonas-esparcimiento-canino-zec/zec-visualizacion",
    "Cada punto es una zona de esparcimiento canino, con su nombre.",
  ],
  [
    "camaras-de-trafico/camaras-de-trafico-visualizacion",
    "Cada punto es una cámara, con el cruce o la avenida donde está.",
  ],
  [
    "transporte-taxi/paradas-de-taxi-visualizacion",
    "Cada punto es una parada de taxi, con su nombre.",
  ],
]);

/** Descripciones del índice con advertencias o procedencia, que se ven debajo. */
const CONSERVADAS: ReadonlySet<string> = new Set([
  "openrta-cordoba",
  "contenedores-papeleras/contenedores-papeleras-visualizacion",
  "ecoparques/ecoparques-puntos",
]);

export function textoConjunto(datasetId: string): TextoConjunto | null {
  return TEXTOS_CONJUNTO.get(datasetId) ?? null;
}

export function textoRecurso(datasetId: string, recursoId: string): string | null {
  return TEXTOS_RECURSO.get(`${datasetId}/${recursoId}`) ?? null;
}

/** Con `recursoId`, pregunta por el recurso; sin él, por el conjunto. */
export function conservaDescripcion(datasetId: string, recursoId?: string): boolean {
  return CONSERVADAS.has(recursoId ? `${datasetId}/${recursoId}` : datasetId);
}

/** Las fichas de DERA avisan de que la fuente habla de toda Andalucía. */
export function avisoAmbito(datasetId: string): string | null {
  return datasetId.startsWith("dera-")
    ? "Las descripciones de los recursos son de la fuente y pueden hablar de toda Andalucía. Los datos publicados aquí son solo del término municipal de Córdoba."
    : null;
}
