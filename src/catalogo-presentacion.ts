/**
 * Presentación cartográfica del catálogo (spec `explorar-tema-visor`): paleta,
 * estilo fijo de cada recurso y capas principales de cada tema. Datos y funciones
 * puras, sin mapa.
 */
import type { Catalogo, Recurso } from "./catalogo-data";
import {
  FORMAS_PUNTO,
  TRAMAS,
  type FormaPunto,
  type Trama,
} from "./viewer-catalog-symbols";

export const PALETA = {
  azul: "#235ccd",
  celeste: "#0f94d1",
  turquesa: "#0e6060",
  verde: "#058a5c",
  naranja: "#e94c01",
  rojo: "#be0b26",
  rosa: "#bf5e91",
  grafito: "#202d30",
  oliva: "#748d41",
  ocre: "#967d18",
  violeta: "#8b2f94",
  marron: "#503023",
} as const;
export type NombreColor = keyof typeof PALETA;

/** Los más distinguibles con daltonismo: los únicos de las capas principales. */
export const COLORES_DISTINGUIBLES: readonly NombreColor[] = [
  "azul",
  "celeste",
  "turquesa",
  "verde",
  "naranja",
  "rojo",
  "rosa",
  "grafito",
];

/*
 * `conjunto: recurso=color[/forma o trama]`. Los puntos llevan forma, los
 * polígonos trama y las líneas solo color; `*` marca las capas principales.
 * Un recurso nuevo toma, en su tema y tipo de geometría, el color menos usado y
 * la forma o trama libre menos usada con él; las entradas existentes no cambian.
 */
const TABLA: Record<string, string> = {
  "movilidad-aparcamiento":
    "zonas-carga-descarga-geojson=marron/circulo; paradas-de-taxi=violeta/triangulo; bicicletas=ocre/rombo; *bus=azul/circulo; motos=oliva/circulo; *parking=turquesa/cuadrado; puntos-de-recarga=rojo/triangulo; zonas-pmr=verde/rombo; zona-azul=celeste/cuadrado",
  "patrimonio-cultura":
    "banos-arabes=celeste/rombo; *casas-y-palacios=naranja/triangulo; esculturas=marron/triangulo; *iglesias-fernandinas=grafito/rombo; *monumentos=rojo/circulo; puertas-y-murallas=ocre/cuadrado; *museos=azul/cuadrado; teatros=violeta/triangulo; *patios-2023=verde/circulo; fuentes-y-jardines=turquesa/rombo",
  "equipamientos-municipales":
    "colegios=marron/circulo; oficinas-de-atencion=violeta/cuadrado; dependencias-municipales=ocre/triangulo; cpa-mayores=oliva/rombo; *centros-servicios-sociales=celeste/circulo; ayuntamiento=marron/cuadrado",
  "distritos-municipales": "*distritos=azul/diagonal-derecha",
  "zonas-verdes-por-distritos": "*zonas-verdes-visualizacion=verde/solido",
  "fuentes-de-agua-para-beber": "*fuentes-de-agua-visualizacion=celeste/circulo",
  ecoparques: "ecoparques-visualizacion=azul/solido; *ecoparques-puntos=azul/cuadrado",
  "red-municipal-de-bibliotecas": "*bibliotecas-visualizacion=rosa/rombo",
  ecopuntos: "*ecopuntos-visualizacion=naranja/rombo",
  "contenedores-papeleras": "*contenedores-papeleras-visualizacion=verde/circulo",
  "zonas-esparcimiento-canino-zec": "zec-visualizacion=violeta/circulo",
  "camaras-de-trafico": "camaras-de-trafico-visualizacion=marron/cuadrado",
  "transporte-taxi": "*paradas-de-taxi-visualizacion=rosa/triangulo",
  "dera-relieve": "*t01-02-puertomontana=grafito/triangulo; *t01-03-curvanivel=naranja",
  "dera-infraestructura-geografica":
    "*t02-01-rednacional=rojo/triangulo; *t02-02-gnss=azul/cuadrado",
  "dera-hidrografia":
    "*t03-01-rio=azul; *t03-02-masaagua=celeste/solido; t03-03-cuenca=oliva/diagonal-derecha; *t03-04-manantial=turquesa/circulo; *t03-06-embalse=azul/horizontal; t03-07-captacion=violeta/triangulo; t03-08-conduccion=violeta; t03-09-deposito=ocre/cuadrado; t03-10-balsa=turquesa/puntos; t03-11-canalizacion=turquesa; *t03-12-presa=grafito/cuadrado; *t03-13-canalartificial=celeste; t03-14-estacionaforo=rosa/rombo; t03-15-colector=marron",
  "dera-medio-fisico":
    "*t04-01-fracturageologica=rojo; t04-02-unidadestructural=marron/diagonal-izquierda; t04-03-unidadbiogeografica=verde/puntos; t04-05-unidadclimatica=celeste/horizontal; t04-06-cronologiageologica=violeta/vertical; t04-07-precipitaciones=turquesa/horizontal; t04-08-temperatura=rojo/vertical; *t04-09-estacionmeteorologica=grafito/triangulo; t04-10-dominioterritorial=grafito/cruzada; *t04-11-unidadlitologica=naranja/solido; *t04-12-acuifero=azul/diagonal-derecha; t04-13-fisiograficoterrestre=ocre/puntos",
  "dera-usos-suelo":
    "t06-01-usosuelo=oliva/diagonal-izquierda; t06-02-paisaje=rosa/cruzada",
  "dera-sistema-urbano":
    "t07-01-poblaciones=violeta/vertical; t07-02-entidadsingular=ocre/horizontal; t07-05-edificacion=marron/solido; *t07-07-nucleosurbanos-pol=rosa/solido; t07-07-nucleosurbanos-pun=rosa/circulo",
  "dera-zonas-verdes": "t07-06-zonaverde=oliva/diagonal-derecha",
  "dera-tejido-economico-productivo":
    "*t08-01-espacioproductivo=azul/solido; *t08-02-arealogistica=naranja/diagonal-derecha; t08-03-cade=marron/cuadrado; t08-04-guadalinfo-puntosvuela=violeta/rombo; *t08-05-espaciotecnologico=rosa/rombo; *t08-06-industriaagroalimentaria=verde/triangulo; *t08-07-actividadextractiva=grafito/cruzada; t08-08-balsaminera=turquesa/puntos; t08-10-cotospesca=celeste/horizontal; t08-11-marcapnatural=oliva/triangulo",
  "dera-transportes-comunicaciones":
    "t09-02-aeropuerto-pol=violeta/solido; t09-02-aeropuerto-pun=violeta/circulo; t09-03-helipuerto=ocre/triangulo; t09-04-itv=oliva/rombo; t09-06-areaservicio=grafito/circulo; t09-07-gasolinera=rosa/cuadrado; *t09-08-estacionautobus=naranja/cuadrado; t09-09-paradaautobus=rojo/rombo; *t09-10-estaciontren=grafito/rombo; *t09-14-redcarreteras=rojo; t09-15-viariourbano=violeta; t09-17-puntokilometrico=naranja/triangulo; t09-18-redaforos=verde/circulo; t09-19-camino=marron; t09-20-sendero=ocre; *t09-21-ferrocarril=grafito; t09-22-viaspecuarias=naranja; *t09-23-carrilbici=rosa; t09-24-viaverde=oliva; t09-26-antena=turquesa/triangulo; t09-28-ccverdes=turquesa; t09-29-centrosconservacioncarreteras=celeste/rombo",
  "dera-infraestructuras-energeticas-medioambientales":
    "*t10-01-centralhidroelectrica=azul/triangulo; *t10-03-plantasolar=naranja/circulo; t10-05-biogas=oliva/triangulo; *t10-13-subestacionelectrica=rojo/cuadrado; *t10-14-lineaelectrica=rojo; *t10-18-gasoducto=azul; t10-19-oleoducto=marron; t10-21-almacenpetrolifero=marron/cuadrado; t10-25-equipamientonaturaleza=verde/triangulo; t10-26-infoca=ocre/rombo; *t10-27-edar=turquesa/rombo; t10-28-tratamientorsu=violeta/cuadrado; *t10-29-etap=celeste/circulo; t10-30-puntoslimpios=rosa/circulo",
  "dera-patrimonio":
    "t11-03-reca-pol=rosa/vertical; t11-03-reca-pun=rosa/cuadrado; t11-04-inventarioandaluzgeorrecursos=marron/cruzada; t11-05-cavidad=oliva/triangulo; t11-07-enp-figuraproteccion=turquesa/diagonal-izquierda; *t11-09-rednatura-zec=verde/puntos; t11-09-rednatura-zepa=celeste/horizontal; t11-10-reservabiosfera=oliva/puntos; t11-11-especialproteccion=naranja/diagonal-izquierda; t11-15-montes=ocre/horizontal; *t11-18-bienesprotegidos-pol=azul/diagonal-derecha; t11-19-entornosproteccionbic=violeta/vertical; *t11-21-patrimoniomundialbienes-pol=rojo/solido; t11-22-patrimoniomundialamortiguamiento=grafito/diagonal-derecha",
  "dera-servicios":
    "*t12-01-centrosalud=turquesa/cuadrado; *t12-02-hospital-cae=rojo/cuadrado; t12-03-sededistritosanidad=ocre/rombo; *t12-04-farmacia=verde/circulo; *t12-05-centroeducativo=azul/triangulo; t12-06-universidad=oliva/triangulo; t12-07-facultad=grafito/circulo; t12-08-campus=azul/solido; t12-09-archivobiblioteca=rosa/cuadrado; t12-10-juzgado=rojo/triangulo; t12-11-ayuntamiento=naranja/circulo; t12-12-cementerio=verde/rombo; t12-13-edificioreligioso=turquesa/triangulo; t12-14-grancomercio=celeste/cuadrado; t12-15-comercioabierto=azul/rombo; t12-16-abasto=marron/triangulo; t12-17-sae=violeta/rombo; t12-18-fpe=ocre/circulo; t12-20-museo=oliva/cuadrado; t12-21-alojamiento=grafito/cuadrado; t12-22-establecimientoocio=rosa/circulo; t12-23-oficinaturismo=rojo/rombo; *t12-24-instalacionesdeportivas=naranja/rombo; t12-25-campogolf=verde/puntos; *t12-26-policia=grafito/triangulo; t12-27-prision=naranja/triangulo; t12-28-correos=verde/cuadrado; t12-29-parquebomberos=turquesa/circulo; t12-30-palaciocongresos=celeste/triangulo; t12-31-zonamilitar=grafito/diagonal-derecha; t12-32-centrosjuntaandalucia=azul/circulo; t12-34-guardiacivil=marron/rombo; t12-35-gestionemergencias=violeta/triangulo; t12-36-organizacioneshumanitarias=ocre/cuadrado",
  "dera-limites-administrativos":
    "*t13-01-terminomunicipal=grafito/solido; *t13-24-barriourbano=naranja/puntos; t13-27-seccioncensal=turquesa/diagonal-izquierda; t13-31-demarcacionzbss=verde/cruzada; t13-45-areascinegeticas=oliva/vertical",
  "cdau-callejero": "portalpk=violeta/circulo; tramo=azul; *vial=rojo",
  "espand-cordoba":
    "parcelas-catastrales=ocre/vertical; *directorio-establecimientos=rojo/circulo",
  "openrta-cordoba":
    "*viviendas-uso-turistico=azul/circulo; *establecimientos-hoteleros=rojo/cuadrado; viviendas-turisticas-alojamiento-rural=verde/triangulo; apartamentos-turisticos=naranja/rombo; casas-rurales=turquesa/rombo; agencias-viajes=violeta/cuadrado; oficinas-turismo=grafito/triangulo; campamentos-turismo=celeste/triangulo; puntos-informacion-turistica=rosa/circulo",
};

export type EstiloRecurso = {
  colorNombre: NombreColor;
  color: string;
  forma?: FormaPunto;
  trama?: Trama;
  principal: boolean;
};

function leerEntrada(entrada: string): [string, EstiloRecurso] {
  const [clave = "", valor = ""] = entrada.trim().split("=");
  const [nombre = "", variante] = valor.split("/");
  const colorNombre = nombre as NombreColor;
  const forma = FORMAS_PUNTO.find((item) => item.id === variante)?.id;
  const trama = TRAMAS.find((item) => item.id === variante)?.id;
  return [
    clave.replace("*", ""),
    {
      colorNombre,
      color: PALETA[colorNombre],
      ...(forma ? { forma } : {}),
      ...(trama ? { trama } : {}),
      principal: clave.startsWith("*"),
    },
  ];
}

export const ESTILOS_RECURSO: ReadonlyMap<string, EstiloRecurso> = new Map(
  Object.entries(TABLA).flatMap(([conjunto, entradas]) =>
    entradas.split(";").map((entrada): [string, EstiloRecurso] => {
      const [recurso, estilo] = leerEntrada(entrada);
      return [`${conjunto}/${recurso}`, estilo];
    }),
  ),
);

export const estiloDeRecurso = (ref: string): EstiloRecurso | undefined =>
  ESTILOS_RECURSO.get(ref);

const conPrefijo = (conjunto: string, ids: string[]): string[] =>
  ids.map((id) => `${conjunto}/${id}`);

/** Capas visibles al abrir cada tema (alcance aprobado en el Issue #293). */
export const PRINCIPALES: Readonly<Record<string, readonly string[]>> = {
  "movilidad-transporte": [
    ...conPrefijo("dera-transportes-comunicaciones", [
      "t09-14-redcarreteras",
      "t09-21-ferrocarril",
      "t09-23-carrilbici",
      "t09-10-estaciontren",
      "t09-08-estacionautobus",
    ]),
    ...conPrefijo("movilidad-aparcamiento", ["bus", "parking"]),
    "transporte-taxi/paradas-de-taxi-visualizacion",
  ],
  "medio-ambiente-zonas-verdes": [
    "zonas-verdes-por-distritos/zonas-verdes-visualizacion",
  ],
  "agua-abastecimiento": ["fuentes-de-agua-para-beber/fuentes-de-agua-visualizacion"],
  "residuos-economia-circular": [
    "contenedores-papeleras/contenedores-papeleras-visualizacion",
    "ecopuntos/ecopuntos-visualizacion",
    "ecoparques/ecoparques-puntos",
  ],
  "relieve-elevaciones": conPrefijo("dera-relieve", [
    "t01-03-curvanivel",
    "t01-02-puertomontana",
  ]),
  hidrografia: conPrefijo("dera-hidrografia", [
    "t03-01-rio",
    "t03-02-masaagua",
    "t03-06-embalse",
    "t03-13-canalartificial",
    "t03-12-presa",
    "t03-04-manantial",
  ]),
  "ciudad-limites": [
    ...conPrefijo("dera-limites-administrativos", [
      "t13-01-terminomunicipal",
      "t13-24-barriourbano",
    ]),
    "distritos-municipales/distritos",
    "dera-sistema-urbano/t07-07-nucleosurbanos-pol",
  ],
  "patrimonio-espacios-protegidos": [
    ...conPrefijo("dera-patrimonio", [
      "t11-21-patrimoniomundialbienes-pol",
      "t11-18-bienesprotegidos-pol",
      "t11-09-rednatura-zec",
    ]),
    ...conPrefijo("patrimonio-cultura", [
      "monumentos",
      "museos",
      "casas-y-palacios",
      "iglesias-fernandinas",
      "patios-2023",
    ]),
  ],
  "equipamientos-servicios": [
    ...conPrefijo("dera-servicios", [
      "t12-01-centrosalud",
      "t12-02-hospital-cae",
      "t12-04-farmacia",
      "t12-05-centroeducativo",
      "t12-24-instalacionesdeportivas",
      "t12-26-policia",
    ]),
    "red-municipal-de-bibliotecas/bibliotecas-visualizacion",
    "equipamientos-municipales/centros-servicios-sociales",
  ],
  "cartografia-geodesia": conPrefijo("dera-infraestructura-geografica", [
    "t02-01-rednacional",
    "t02-02-gnss",
  ]),
  "medio-fisico-territorio": conPrefijo("dera-medio-fisico", [
    "t04-11-unidadlitologica",
    "t04-12-acuifero",
    "t04-01-fracturageologica",
    "t04-09-estacionmeteorologica",
  ]),
  "economia-actividad": [
    ...conPrefijo("dera-tejido-economico-productivo", [
      "t08-01-espacioproductivo",
      "t08-02-arealogistica",
      "t08-07-actividadextractiva",
      "t08-05-espaciotecnologico",
      "t08-06-industriaagroalimentaria",
    ]),
    "espand-cordoba/directorio-establecimientos",
  ],
  "energia-infraestructuras": conPrefijo(
    "dera-infraestructuras-energeticas-medioambientales",
    [
      "t10-14-lineaelectrica",
      "t10-18-gasoducto",
      "t10-13-subestacionelectrica",
      "t10-03-plantasolar",
      "t10-01-centralhidroelectrica",
      "t10-27-edar",
      "t10-29-etap",
    ],
  ),
  "callejero-direcciones": ["cdau-callejero/vial"],
  turismo: conPrefijo("openrta-cordoba", [
    "viviendas-uso-turistico",
    "establecimientos-hoteleros",
  ]),
};

/** Principales de un tema sin lista declarada: sus primeros recursos. */
const PRINCIPALES_POR_DEFECTO = 8;

const recursosDeTema = (
  catalogo: Catalogo,
  temaId: string,
): { ref: string; recurso: Recurso }[] =>
  catalogo.datasets
    .filter((dataset) => dataset.temas.includes(temaId))
    .flatMap((dataset) =>
      dataset.recursos.map((recurso) => ({
        ref: `${dataset.id}/${recurso.id}`,
        recurso,
      })),
    );

export function principalesDeTema(catalogo: Catalogo, temaId: string): string[] {
  const declaradas = Object.hasOwn(PRINCIPALES, temaId)
    ? PRINCIPALES[temaId]
    : undefined;
  return declaradas
    ? [...declaradas]
    : recursosDeTema(catalogo, temaId)
        .slice(0, PRINCIPALES_POR_DEFECTO)
        .map(({ ref }) => ref);
}

/** Puntos, líneas y polígonos; un recurso mixto va en el primer grupo que tenga. */
function grupoDe(recurso: Recurso): number {
  const tiene = (patron: string): boolean =>
    recurso.geometria.some((geometria) => geometria.includes(patron));
  return tiene("Point") ? 0 : tiene("LineString") ? 1 : 2;
}

/**
 * Capas de un tema en el orden de la lista (la primera se dibuja encima), con
 * visibles las principales; `null` si el tema no existe.
 */
export function capasDeTema(
  catalogo: Catalogo,
  temaId: string,
): { ref: string; visible: boolean }[] | null {
  if (!catalogo.temas.some((tema) => tema.id === temaId)) return null;
  const principales = new Set(principalesDeTema(catalogo, temaId));
  // La ordenación es estable: dentro de cada bloque se respeta `index.json`.
  return recursosDeTema(catalogo, temaId)
    .map(({ ref, recurso }) => ({
      ref,
      visible: principales.has(ref),
      grupo: grupoDe(recurso),
    }))
    .sort((a, b) => a.grupo - b.grupo || Number(b.visible) - Number(a.visible))
    .map(({ ref, visible }) => ({ ref, visible }));
}
