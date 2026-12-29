// Descarga manual (local) de los GeoJSON municipales del catálogo y genera
// public/data/catalogo/index.json, conservando los datasets dera-*, cdau-* y espand-*.
// No se ejecuta en el build ni en CI.
// Uso: node scripts/catalogo-datos.mjs
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conservarDera } from "./catalogo-dera.mjs";
import {
  comprobarTemas,
  nombreRecurso,
  recursosPublicables,
} from "./catalogo-municipal.mjs";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const salida = resolve(raiz, "public/data/catalogo");
const registro = JSON.parse(
  await readFile(
    resolve(raiz, "data-pipeline/sources/ayuntamiento-cordoba/source.json"),
    "utf8",
  ),
);
const fuente = registro.sources[0];
const licencia = fuente.license_policy.general_license;

const TEMAS = [
  {
    id: "movilidad-transporte",
    nombre: "Movilidad y transporte",
    descripcion: "Aparcamiento, taxis y distritos para moverse por la ciudad.",
    icono: "movilidad",
    inspire: "Redes de transporte (Anexo I)",
  },
  {
    id: "medio-ambiente-zonas-verdes",
    nombre: "Medio ambiente y zonas verdes",
    descripcion: "Parques, jardines y espacios verdes urbanos.",
    icono: "zonas-verdes",
    inspire: "Usos del suelo (Anexo III)",
  },
  {
    id: "agua-abastecimiento",
    nombre: "Agua y abastecimiento",
    descripcion: "Puntos de agua potable en el espacio público.",
    icono: "agua",
    inspire: "Servicios de utilidad pública y estatales (Anexo III)",
  },
  {
    id: "residuos-economia-circular",
    nombre: "Residuos y economía circular",
    descripcion: "Instalaciones de recogida y gestión de residuos.",
    icono: "residuos",
    inspire: "Servicios de utilidad pública y estatales (Anexo III)",
  },
];

const DATASETS = {
  "movilidad-cartografia": {
    titulo: "Recursos cartográficos",
    descripcion:
      "Recursos cartográficos de la ciudad de Córdoba publicados por el Ayuntamiento sobre movilidad (aparcamiento, paradas de taxi, autobús), patrimonio (monumentos, museos) y equipamientos (colegios, oficinas, centros municipales).",
    temas: [
      "movilidad-transporte",
      "patrimonio-espacios-protegidos",
      "equipamientos-servicios",
    ],
    ambito: ["Municipio de Córdoba", "Distritos"],
    actualizado: "2025-04-01",
    color: "#5d7fa3",
    recursos: {
      "zonas-carga-descarga-geojson":
        "Zonas reservadas para la carga y descarga de mercancías.",
      distritos: "Límites de los distritos municipales de Córdoba.",
      "paradas-de-taxi": "Localización de las paradas de taxi.",
      bicicletas: "Localización de los aparcamientos para bicicletas.",
      bus: "Líneas y puntos de la cartografía municipal de autobús.",
      motos: "Localización de las plazas de aparcamiento para motos.",
      parking: "Localización de aparcamientos.",
      "puntos-de-recarga":
        "Localización de puntos de recarga para vehículos eléctricos.",
      "zonas-pmr":
        "Localización de las plazas reservadas para personas con movilidad reducida.",
      "zona-azul": "Líneas y puntos de la zona azul de estacionamiento.",
      "banos-arabes": "Localización de baños árabes.",
      "casas-y-palacios": "Localización de casas y palacios de interés.",
      esculturas: "Localización de esculturas y conjuntos monumentales.",
      "iglesias-fernandinas": "Localización de las iglesias fernandinas.",
      monumentos: "Localización de monumentos.",
      museos: "Localización de museos y centros expositivos.",
      "oficinas-de-atencion": "Localización de las oficinas de atención al público.",
      "dependencias-municipales": "Localización de dependencias municipales.",
      "puertas-y-murallas": "Localización de puertas y tramos de muralla.",
      teatros: "Localización de teatros.",
      "cpa-mayores": "Localización de los centros de participación activa de mayores.",
      "ecoparques-puntos":
        "Localización de los ecoparques como puntos de la cartografía municipal.",
      "patios-2023": "Localización de los patios del año 2023.",
      "fuentes-y-jardines": "Localización de fuentes y jardines.",
      colegios: "Localización de centros educativos.",
      "centros-servicios-sociales":
        "Localización de los centros de servicios sociales.",
      ayuntamiento: "Localización de la sede del Ayuntamiento de Córdoba.",
    },
    nombres: {
      "cpa-mayores": "C.P.A. de mayores",
      "ecoparques-puntos": "Ecoparques (puntos)",
    },
  },
  "zonas-verdes-por-distritos": {
    titulo: "Zonas verdes por distritos",
    descripcion:
      "Localización de las zonas verdes de Córdoba organizadas por distritos.",
    temas: ["medio-ambiente-zonas-verdes"],
    ambito: ["Municipio de Córdoba", "Distritos"],
    actualizado: "2024-03-18",
    color: "#0b7a4b",
    recursos: {
      "zonas-verdes-visualizacion": "Polígonos de las zonas verdes del municipio.",
    },
  },
  "fuentes-de-agua-para-beber": {
    titulo: "Fuentes de agua para beber",
    descripcion:
      "Localización de las fuentes de agua para beber en el espacio público de Córdoba.",
    temas: ["agua-abastecimiento"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-02-01",
    color: "#2a7fa8",
    recursos: {
      "fuentes-de-agua-visualizacion": "Puntos de las fuentes de agua para beber.",
    },
  },
  ecoparques: {
    titulo: "Ecoparques",
    descripcion: "Información y localización de los ecoparques de Córdoba.",
    temas: ["residuos-economia-circular"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-05-15",
    color: "#b58a00",
    recursos: {
      "ecoparques-visualizacion": "Puntos de los ecoparques.",
    },
  },
  "red-municipal-de-bibliotecas": {
    titulo: "Red Municipal de Bibliotecas",
    descripcion: "Localización de las bibliotecas de la red municipal de Córdoba.",
    temas: ["equipamientos-servicios"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-05-15",
    color: "#7b4fa6",
    recursos: {
      "bibliotecas-visualizacion": "Puntos de las bibliotecas municipales.",
    },
    nombres: {
      "bibliotecas-visualizacion": "Red Municipal de Bibliotecas",
    },
  },
  ecopuntos: {
    titulo: "Ecopuntos",
    descripcion: "Localización de los ecopuntos de Córdoba.",
    temas: ["residuos-economia-circular"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-05-15",
    color: "#8c5a2b",
    recursos: {
      "ecopuntos-visualizacion": "Puntos de los ecopuntos.",
    },
    nombres: {
      "ecopuntos-visualizacion": "Ecopuntos",
    },
  },
  "zonas-esparcimiento-canino-zec": {
    titulo: "Zonas Esparcimiento Canino (ZEC)",
    descripcion: "Localización de las zonas de esparcimiento canino de Córdoba.",
    temas: ["equipamientos-servicios"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-05-14",
    color: "#a8477a",
    recursos: {
      "zec-visualizacion": "Puntos de las zonas de esparcimiento canino.",
    },
    nombres: {
      "zec-visualizacion": "Zonas Esparcimiento Canino (ZEC)",
    },
  },
  "camaras-de-trafico": {
    titulo: "Cámaras de tráfico",
    descripcion: "Localización de las cámaras de tráfico de Córdoba.",
    temas: ["movilidad-transporte"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-02-12",
    color: "#b23a2e",
    recursos: {
      "camaras-de-trafico-visualizacion": "Puntos de las cámaras de tráfico.",
    },
    nombres: {
      "camaras-de-trafico-visualizacion": "Cámaras de tráfico",
    },
  },
  "transporte-taxi": {
    titulo: "Paradas de taxi",
    descripcion: "Localización de las paradas de taxi de Córdoba.",
    temas: ["movilidad-transporte"],
    ambito: ["Municipio de Córdoba"],
    actualizado: "2024-02-01",
    color: "#4b4fa8",
    recursos: {
      "paradas-de-taxi-visualizacion": "Puntos de las paradas de taxi.",
    },
    nombres: {
      "paradas-de-taxi-visualizacion": "Paradas de taxi",
    },
  },
};

function recorrer(coords, bbox) {
  if (typeof coords[0] === "number") {
    bbox[0] = Math.min(bbox[0], coords[0]);
    bbox[1] = Math.min(bbox[1], coords[1]);
    bbox[2] = Math.max(bbox[2], coords[0]);
    bbox[3] = Math.max(bbox[3], coords[1]);
    return;
  }
  for (const c of coords) recorrer(c, bbox);
}

function estadisticas(geojson) {
  const features = geojson.features ?? [];
  const bbox = [Infinity, Infinity, -Infinity, -Infinity];
  const tipos = new Set();
  for (const f of features) {
    if (!f.geometry) continue;
    tipos.add(f.geometry.type);
    recorrer(f.geometry.coordinates, bbox);
  }
  const redondeo = (n) => Math.round(n * 1e6) / 1e6;
  return {
    entidades: features.length,
    geometria: [...tipos].sort(),
    bbox: bbox.map(redondeo),
  };
}

const datasets = [];
for (const ds of fuente.datasets) {
  const publicables = recursosPublicables(ds);
  if (publicables.length === 0) continue;
  const meta = DATASETS[ds.id];
  if (!meta) throw new Error(`Dataset sin metadatos: ${ds.id}`);
  const recursos = [];
  for (const r of publicables) {
    const respuesta = await fetch(r.url);
    if (!respuesta.ok) throw new Error(`${r.url} → HTTP ${respuesta.status}`);
    const bytes = Buffer.from(await respuesta.arrayBuffer());
    const geojson = JSON.parse(bytes.toString("utf8"));
    const dir = resolve(salida, ds.id);
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, `${r.id}.geojson`), bytes); // bytes sin modificar
    recursos.push({
      id: r.id,
      nombre: nombreRecurso(r.name, meta.nombres?.[r.id]),
      descripcion: meta.recursos[r.id] ?? "",
      formato: r.format,
      archivo: `data/catalogo/${ds.id}/${r.id}.geojson`,
      url_origen: r.url,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      ...estadisticas(geojson),
    });
    console.log(`ok ${ds.id}/${r.id} (${bytes.length} B)`);
  }
  datasets.push({
    id: ds.id,
    titulo: meta.titulo,
    descripcion: meta.descripcion,
    temas: meta.temas,
    productor: fuente.organization,
    ambito: meta.ambito,
    actualizado: meta.actualizado,
    licencia: {
      id: licencia.identifier,
      nombre: licencia.name,
      url: licencia.evidence_url,
    },
    atribucion: licencia.attribution,
    fuente_url: ds.source_url,
    formato: "GeoJSON",
    color: meta.color,
    recursos,
  });
}

// Los datasets dera-*, cdau-* y espand-* los publica `qurtuba-extract-territory`
// (`publish`, `publish-cdau`, `publish-espand`): se conservan, con sus temas, del índice anterior.
let anterior = null;
try {
  anterior = JSON.parse(await readFile(resolve(salida, "index.json"), "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const conservado = conservarDera(anterior, TEMAS, datasets);
comprobarTemas(conservado.datasets, conservado.temas);

const indice = {
  schema_version: "1.0",
  descargado: new Date().toISOString().slice(0, 10),
  temas: conservado.temas,
  datasets: conservado.datasets,
};
await writeFile(resolve(salida, "index.json"), `${JSON.stringify(indice, null, 2)}\n`);
console.log("index.json escrito");
