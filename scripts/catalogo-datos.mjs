// Descarga manual (local) de los GeoJSON municipales del catálogo y genera
// public/data/catalogo/index.json, conservando los datasets dera-*, cdau-* y espand-*.
// No se ejecuta en el build ni en CI.
// Uso: node scripts/catalogo-datos.mjs
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conservarDera } from "./catalogo-dera.mjs";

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
    titulo: "Movilidad y cartografía",
    descripcion:
      "Recursos cartográficos de la ciudad de Córdoba publicados por el Ayuntamiento. Incluye las zonas de carga y descarga, los distritos y las paradas de taxi.",
    temas: ["movilidad-transporte"],
    ambito: ["Municipio de Córdoba", "Distritos"],
    actualizado: "2025-04-01",
    color: "#5d7fa3",
    recursos: {
      "zonas-carga-descarga-geojson": "Zonas reservadas para la carga y descarga de mercancías.",
      distritos: "Límites de los distritos municipales de Córdoba.",
      "paradas-de-taxi": "Localización de las paradas de taxi.",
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
    descripcion: "Localización de las fuentes de agua para beber en el espacio público de Córdoba.",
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

function nombreRecurso(nombre) {
  const limpio = nombre
    .replace(/\s*\(VISUALIZACIÓN\)/i, "")
    .replace(/^Localización\s+/i, "")
    .trim();
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

const datasets = [];
for (const ds of fuente.datasets) {
  const meta = DATASETS[ds.id];
  if (!meta) throw new Error(`Dataset sin metadatos: ${ds.id}`);
  const recursos = [];
  for (const r of ds.resources) {
    if (r.integration_mode !== "local_copy" || !r.permissions.redistribute) {
      throw new Error(`Recurso no redistribuible: ${r.id}`);
    }
    const respuesta = await fetch(r.url);
    if (!respuesta.ok) throw new Error(`${r.url} → HTTP ${respuesta.status}`);
    const bytes = Buffer.from(await respuesta.arrayBuffer());
    const geojson = JSON.parse(bytes.toString("utf8"));
    const dir = resolve(salida, ds.id);
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, `${r.id}.geojson`), bytes); // bytes sin modificar
    recursos.push({
      id: r.id,
      nombre: nombreRecurso(r.name),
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
    licencia: { id: licencia.identifier, nombre: licencia.name, url: licencia.evidence_url },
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

const indice = {
  schema_version: "1.0",
  descargado: new Date().toISOString().slice(0, 10),
  temas: conservado.temas,
  datasets: conservado.datasets,
};
await writeFile(resolve(salida, "index.json"), `${JSON.stringify(indice, null, 2)}\n`);
console.log("index.json escrito");
