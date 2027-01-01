// Datos de OPEN RTA en la rama `datos/openrta` (ADR 0014,
// docs/development/actualizacion-openrta.md). Solo módulos de Node.
//
//   exportar  Crea el contenido de la rama desde public/data/catalogo/.
//   verificar Comprueba ese contenido, que se trata como no confiable.
//   aplicar   Verifica y sustituye los datos de OPEN RTA en un catálogo.
//   preparar  Lee la rama, la aplica y dice qué fecha de la fuente ya está publicada.
//   guardar   Sustituye la rama por un único commit sin historial.
//   resumen   Escribe fecha, recuentos y avisos (sin nombres ni direcciones).

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const RAMA = "datos/openrta";
const REF = `refs/heads/${RAMA}`;
export const FORMATO = 1;

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = "data-pipeline/sources/openrta/catalogo.json";
// La firma cambia si cambia cualquiera de los dos: obliga a regenerar los datos.
const FUENTES_FIRMA = [
  CONFIG,
  "data-pipeline/src/qurtuba_geohub_data/territorial/openrta.py",
];

const ATRIBUTOS = "* -text\n";
const LEEME = `# Rama de datos de OPEN RTA

Contiene la última versión válida de la oferta turística de OPEN RTA en el
municipio de Córdoba (Junta de Andalucía, CC BY 4.0), generada por el workflow
\`actualizar-openrta.yml\` de \`master\`.

**No la integres en \`master\`** ni crees ramas a partir de ella. Cada
actualización sustituye su único commit. Ver
\`docs/development/actualizacion-openrta.md\` y
\`docs/adr/0014-actualizacion-programada-de-datos.md\` en \`master\`.
`;

const ID = /^[a-z0-9-]+$/;
const SHA256 = /^[0-9a-f]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const FECHA_HORA =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;
const FICHERO_RAMA =
  /^(README\.md|\.gitattributes|dataset\.json|estado\.json|recursos\/[a-z0-9-]+\.geojson)$/;
const MAX_FICHERO = 40 * 1024 * 1024;
const MAX_TOTAL = 80 * 1024 * 1024;
const MAX_FICHEROS = 60;

function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}

const sha256 = (contenido) => createHash("sha256").update(contenido).digest("hex");

function leerJson(ruta, que) {
  try {
    return JSON.parse(readFileSync(ruta, "utf8"));
  } catch (error) {
    throw new Error(`No se puede leer ${que}: ${error.code ?? "JSON no válido"}.`);
  }
}

const esObjeto = (valor) =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);
const esTexto = (valor) => typeof valor === "string" && valor.length > 0;
const esTextos = (valor) => Array.isArray(valor) && valor.every(esTexto);
const esHttps = (valor) => esTexto(valor) && valor.startsWith("https://");

export function leerConfig(ruta = join(RAIZ, CONFIG)) {
  return leerJson(ruta, "la lista curada de OPEN RTA");
}

export function firmaConfiguracion(raiz = RAIZ) {
  const partes = FUENTES_FIRMA.map((relativa) => {
    // Sin CR: la firma no depende de los finales de línea de la copia de trabajo.
    const texto = readFileSync(join(raiz, relativa), "utf8").replaceAll("\r\n", "\n");
    return `${relativa} ${sha256(texto)}`;
  });
  return sha256(partes.join("\n"));
}

const rutaPublicada = (dataset, recurso) =>
  `data/catalogo/openrta/${dataset}/${recurso}.geojson`;

/** Ficheros de una carpeta de datos; rechaza enlaces y todo lo que no sea normal. */
function listar(carpeta) {
  const ficheros = new Map();
  const recorrer = (relativa) => {
    for (const nombre of readdirSync(join(carpeta, relativa))) {
      const ruta = relativa ? `${relativa}/${nombre}` : nombre;
      // Un checkout de la rama tiene `.git`; un árbol de Git no puede contenerlo.
      if (ruta === ".git") continue;
      const info = lstatSync(join(carpeta, ruta));
      if (ruta === "recursos" && info.isDirectory()) {
        recorrer(ruta);
        continue;
      }
      exigir(!info.isSymbolicLink(), `Enlace simbólico no permitido: ${ruta}`);
      exigir(info.isFile() && FICHERO_RAMA.test(ruta), `Fichero no permitido: ${ruta}`);
      exigir(info.size <= MAX_FICHERO, `Fichero demasiado grande: ${ruta}`);
      ficheros.set(ruta, info.size);
    }
  };
  exigir(
    existsSync(carpeta) && lstatSync(carpeta).isDirectory(),
    "No existe la carpeta de datos.",
  );
  recorrer("");
  exigir(ficheros.size <= MAX_FICHEROS, "Demasiados ficheros en los datos.");
  const total = [...ficheros.values()].reduce((suma, tam) => suma + tam, 0);
  exigir(total <= MAX_TOTAL, "Los datos superan el tamaño máximo.");
  return ficheros;
}

function comprobarEstado(estado) {
  exigir(esObjeto(estado), "estado.json no es un objeto.");
  exigir(estado.formato === FORMATO, "estado.json: versión de formato desconocida.");
  for (const clave of ["lastUpdateData", "consultado"]) {
    exigir(
      esTexto(estado[clave]) &&
        FECHA_HORA.test(estado[clave]) &&
        !Number.isNaN(Date.parse(estado[clave])),
      `estado.json: «${clave}» no es una fecha con zona horaria.`,
    );
  }
  exigir(SHA256.test(estado.sha256_captura ?? ""), "estado.json: sha256_captura.");
  exigir(COMMIT.test(estado.commit ?? ""), "estado.json: commit.");
  exigir(SHA256.test(estado.firma ?? ""), "estado.json: firma.");
}

function comprobarDataset(dataset, config, estado) {
  const mal = (campo) => `dataset.json: «${campo}» no es válido.`;
  exigir(esObjeto(dataset), "dataset.json no es un objeto.");
  exigir(dataset.id === config.dataset.id, mal("id"));
  for (const clave of ["titulo", "descripcion", "productor", "atribucion"]) {
    exigir(esTexto(dataset[clave]), mal(clave));
  }
  exigir(dataset.formato === "GeoJSON", mal("formato"));
  exigir(/^#[0-9a-fA-F]{6}$/.test(dataset.color ?? ""), mal("color"));
  exigir(esTextos(dataset.ambito), mal("ambito"));
  exigir(
    JSON.stringify(dataset.temas) === JSON.stringify(config.dataset.temas),
    mal("temas"),
  );
  exigir(dataset.licencia?.id === config.fuente.licencia.id, mal("licencia.id"));
  exigir(esTexto(dataset.licencia.nombre), mal("licencia.nombre"));
  exigir(esHttps(dataset.licencia.url), mal("licencia.url"));
  exigir(esHttps(dataset.fuente_url), mal("fuente_url"));
  exigir(
    dataset.actualizado === new Date(estado.lastUpdateData).toISOString().slice(0, 10),
    mal("actualizado"),
  );
  exigir(
    Array.isArray(dataset.recursos) && dataset.recursos.length > 0,
    mal("recursos"),
  );
}

function comprobarRecurso(recurso, dataset, contenido) {
  const mal = (campo) => `Recurso «${recurso.id}»: «${campo}» no es válido.`;
  exigir(recurso.archivo === rutaPublicada(dataset.id, recurso.id), mal("archivo"));
  exigir(contenido.length === recurso.bytes, mal("bytes"));
  exigir(sha256(contenido) === recurso.sha256, mal("sha256"));
  exigir(esTexto(recurso.nombre), mal("nombre"));
  exigir(esTexto(recurso.descripcion), mal("descripcion"));
  exigir(recurso.formato === "GeoJSON", mal("formato"));
  exigir(esHttps(recurso.url_origen), mal("url_origen"));
  exigir(
    Array.isArray(recurso.bbox) &&
      recurso.bbox.length === 4 &&
      recurso.bbox.every(Number.isFinite),
    mal("bbox"),
  );
  exigir(JSON.stringify(recurso.geometria) === '["Point"]', mal("geometria"));
  exigir(esTextos(recurso.transformaciones), mal("transformaciones"));

  let coleccion;
  try {
    coleccion = JSON.parse(contenido.toString("utf8"));
  } catch {
    // Sin el error original: citaría contenido del fichero.
    throw new Error(`Recurso «${recurso.id}»: no es JSON válido.`);
  }
  exigir(
    coleccion?.type === "FeatureCollection" && Array.isArray(coleccion.features),
    mal("type"),
  );
  exigir(
    coleccion.features.length === recurso.entidades && recurso.entidades > 0,
    mal("entidades"),
  );
  exigir(
    coleccion.features.every(
      (f) =>
        f?.type === "Feature" &&
        esObjeto(f.properties) &&
        f.geometry?.type === "Point" &&
        f.geometry.coordinates?.length === 2 &&
        f.geometry.coordinates.every(Number.isFinite),
    ),
    mal("features"),
  );
}

/**
 * Comprueba el contenido de la rama. `tolerarRetiradas` admite recursos de
 * categorías que ya no están en la lista curada: solo lo usa la actualización,
 * para comparar con la última versión válida y regenerarla sin ellas.
 */
export function verificar(carpeta, { config = leerConfig(), tolerarRetiradas } = {}) {
  const ficheros = listar(carpeta);
  for (const nombre of ["README.md", ".gitattributes", "dataset.json", "estado.json"]) {
    exigir(ficheros.has(nombre), `Falta ${nombre} en los datos.`);
  }
  const leer = (nombre) => readFileSync(join(carpeta, nombre));
  exigir(
    leer(".gitattributes").toString("utf8") === ATRIBUTOS,
    ".gitattributes no es el esperado.",
  );
  const estado = leerJson(join(carpeta, "estado.json"), "estado.json");
  comprobarEstado(estado);
  const dataset = leerJson(join(carpeta, "dataset.json"), "dataset.json");
  comprobarDataset(dataset, config, estado);

  const categorias = new Set(config.categorias.map((c) => c.id));
  const declarados = new Set();
  for (const recurso of dataset.recursos) {
    exigir(ID.test(recurso?.id ?? ""), "dataset.json: id de recurso no válido.");
    exigir(
      tolerarRetiradas || categorias.has(recurso.id),
      `El recurso «${recurso.id}» no es una categoría de la lista curada.`,
    );
    const nombre = `recursos/${recurso.id}.geojson`;
    exigir(!declarados.has(nombre), `Recurso repetido: ${recurso.id}`);
    declarados.add(nombre);
    exigir(ficheros.has(nombre), `Falta el fichero ${nombre}.`);
    comprobarRecurso(recurso, dataset, leer(nombre));
  }
  for (const nombre of ficheros.keys()) {
    exigir(
      !nombre.startsWith("recursos/") || declarados.has(nombre),
      `Fichero no declarado: ${nombre}`,
    );
  }
  return { dataset, estado };
}

function carpetaVacia(destino) {
  mkdirSync(destino, { recursive: true });
  exigir(readdirSync(destino).length === 0, "La carpeta de destino no está vacía.");
}

const json = (valor) => `${JSON.stringify(valor, null, 2)}\n`;

export function exportar({ catalogo, captura, destino, commit, raiz = RAIZ }) {
  const config = leerConfig(join(raiz, CONFIG));
  const indice = leerJson(join(catalogo, "index.json"), "index.json");
  const dataset = indice.datasets?.find((d) => d.id === config.dataset.id);
  exigir(dataset, `index.json no tiene el dataset ${config.dataset.id}.`);
  const origen = leerJson(captura, "captura.json");

  carpetaVacia(destino);
  mkdirSync(join(destino, "recursos"));
  for (const recurso of dataset.recursos) {
    exigir(ID.test(recurso.id), "index.json: id de recurso no válido.");
    writeFileSync(
      join(destino, "recursos", `${recurso.id}.geojson`),
      readFileSync(
        join(catalogo, "openrta", config.dataset.id, `${recurso.id}.geojson`),
      ),
    );
  }
  writeFileSync(join(destino, "dataset.json"), json(dataset));
  writeFileSync(
    join(destino, "estado.json"),
    json({
      formato: FORMATO,
      lastUpdateData: origen.lastUpdateData,
      consultado: origen.consultado,
      sha256_captura: origen.sha256,
      commit,
      firma: firmaConfiguracion(raiz),
    }),
  );
  writeFileSync(join(destino, "README.md"), LEEME);
  writeFileSync(join(destino, ".gitattributes"), ATRIBUTOS);
  return verificar(destino, { config });
}

export function aplicar({ datos, catalogo, config = leerConfig(), tolerarRetiradas }) {
  const { dataset, estado } = verificar(datos, { config, tolerarRetiradas });
  const ruta = join(catalogo, "index.json");
  const texto = readFileSync(ruta, "utf8");
  const indice = JSON.parse(texto);
  exigir(
    Array.isArray(indice.datasets) &&
      dataset.temas.every((id) => indice.temas?.some((t) => t.id === id)),
    "index.json no tiene la temática de OPEN RTA.",
  );

  const carpeta = join(catalogo, "openrta", dataset.id);
  mkdirSync(carpeta, { recursive: true });
  const vigentes = new Set();
  for (const recurso of dataset.recursos) {
    const nombre = `${recurso.id}.geojson`;
    vigentes.add(nombre);
    writeFileSync(join(carpeta, nombre), readFileSync(join(datos, "recursos", nombre)));
  }
  for (const nombre of readdirSync(carpeta)) {
    if (nombre.endsWith(".geojson") && !vigentes.has(nombre)) {
      rmSync(join(carpeta, nombre));
    }
  }

  const posicion = indice.datasets.findIndex((d) => d.id === dataset.id);
  if (posicion < 0) indice.datasets.push(dataset);
  else indice.datasets[posicion] = dataset;
  const salida = json(indice);
  writeFileSync(
    ruta,
    texto.includes("\r\n") ? salida.replaceAll("\n", "\r\n") : salida,
  );
  return { dataset, estado };
}

/**
 * Entorno sin las variables con las que Git fija un repositorio. Un hook las
 * exporta (`GIT_DIR`), y harían que se ignorase `cwd` y se tocara otro repositorio.
 */
export function entornoGit(entorno = process.env) {
  const ajenas =
    /^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|PREFIX|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|NAMESPACE|CONFIG|CONFIG_PARAMETERS|CONFIG_COUNT|GRAFT_FILE|SHALLOW_FILE|IMPLICIT_WORK_TREE|NO_REPLACE_OBJECTS|REPLACE_REF_BASE|INTERNAL_SUPER_PREFIX)$/i;
  return Object.fromEntries(
    Object.entries(entorno).filter(([clave]) => !ajenas.test(clave)),
  );
}

function git(args, { cwd, env, maxBuffer } = {}) {
  return execFileSync("git", args, {
    cwd,
    env: { ...entornoGit(), ...env },
    maxBuffer: maxBuffer ?? 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

const linea = (args, opciones) => git(args, opciones).toString("utf8").trim();

/** SHA de la rama en el remoto; `""` solo si no existe. Otro fallo se propaga. */
function puntaRemota(repo, remoto) {
  let salida;
  try {
    salida = linea(["ls-remote", "--exit-code", remoto, REF], { cwd: repo });
  } catch (error) {
    if (error.status === 2) return "";
    throw new Error(`No se puede consultar ${RAMA} en el remoto.`);
  }
  const fila = salida.split("\n").find((l) => l.split("\t")[1] === REF);
  return fila ? fila.split("\t")[0] : "";
}

/**
 * Copia el contenido de la rama sin hacer checkout: solo ficheros normales con
 * rutas permitidas, byte a byte.
 */
export function obtener({ repo = process.cwd(), remoto = "origin", destino }) {
  if (!puntaRemota(repo, remoto)) return { sha: "" };
  git(["fetch", "--no-tags", "--quiet", remoto, REF], { cwd: repo });
  const sha = linea(["rev-parse", "--verify", "FETCH_HEAD^{commit}"], { cwd: repo });
  const entradas = git(["ls-tree", "-r", "-z", "-l", "--full-tree", sha], {
    cwd: repo,
  })
    .toString("utf8")
    .split("\0")
    .filter(Boolean);
  exigir(entradas.length <= MAX_FICHEROS, "Demasiados ficheros en la rama.");
  carpetaVacia(destino);
  let total = 0;
  for (const entrada of entradas) {
    const [cabecera, ruta] = entrada.split("\t");
    const [modo, tipo, objeto, tam] = cabecera.split(/ +/);
    exigir(
      modo === "100644" && tipo === "blob" && FICHERO_RAMA.test(ruta),
      `La rama contiene una entrada no permitida: ${JSON.stringify(ruta)}`,
    );
    total += Number(tam);
    exigir(
      Number(tam) <= MAX_FICHERO && total <= MAX_TOTAL,
      "La rama supera el tamaño máximo.",
    );
    mkdirSync(dirname(join(destino, ruta)), { recursive: true });
    writeFileSync(
      join(destino, ruta),
      git(["cat-file", "blob", objeto], { cwd: repo, maxBuffer: MAX_FICHERO + 1 }),
    );
  }
  return { sha };
}

/**
 * Lee la última versión válida, la aplica al catálogo local y devuelve la fecha
 * de la fuente que no hace falta volver a descargar (`""` si hay que hacerlo).
 */
export function preparar({
  repo = process.cwd(),
  remoto = "origin",
  trabajo,
  catalogo,
  forzar = false,
  raiz = RAIZ,
}) {
  const datos = join(trabajo, "anterior");
  const { sha } = obtener({ repo, remoto, destino: datos });
  if (!sha) return { sha, conocida: "" };
  const config = leerConfig(join(raiz, CONFIG));
  const { estado } = aplicar({ datos, catalogo, config, tolerarRetiradas: true });
  const igual = !forzar && estado.firma === firmaConfiguracion(raiz);
  return { sha, conocida: igual ? estado.lastUpdateData : "" };
}

/**
 * Sustituye la rama por un commit sin historial. `esperado` es la punta leída al
 * empezar (`""`: la rama no debe existir); si ha cambiado, el push falla.
 */
export function guardar({
  datos,
  repo = process.cwd(),
  remoto = "origin",
  esperado,
  config = leerConfig(),
}) {
  exigir(
    esperado === "" || COMMIT.test(esperado ?? ""),
    "El commit esperado no es válido.",
  );
  const { estado } = verificar(datos, { config });
  const gitDir = resolve(repo, linea(["rev-parse", "--git-dir"], { cwd: repo }));
  const temporal = mkdtempSync(join(tmpdir(), "openrta-indice-"));
  try {
    const env = {
      GIT_INDEX_FILE: join(temporal, "index"),
      GIT_AUTHOR_NAME: "github-actions[bot]",
      GIT_AUTHOR_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
      GIT_COMMITTER_NAME: "github-actions[bot]",
      GIT_COMMITTER_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
    };
    const base = ["-c", "core.autocrlf=false", `--git-dir=${gitDir}`];
    git([...base, `--work-tree=${resolve(datos)}`, "add", "--all", "--force", "."], {
      cwd: resolve(datos),
      env,
    });
    const arbol = linea([...base, "write-tree"], { cwd: repo, env });
    const mensaje = `datos: OPEN RTA ${new Date(estado.lastUpdateData).toISOString()}`;
    const commit = linea([...base, "commit-tree", arbol, "-m", mensaje], {
      cwd: repo,
      env,
    });
    try {
      git(
        [
          "push",
          "--quiet",
          `--force-with-lease=${REF}:${esperado}`,
          remoto,
          `${commit}:${REF}`,
        ],
        { cwd: repo },
      );
    } catch (error) {
      throw new Error(
        `No se ha podido sustituir ${RAMA}: ha cambiado desde que se leyó o el ` +
          `remoto ha rechazado el push. ${String(error.stderr ?? "").trim()}`,
      );
    }
    return { commit };
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

export function resumen({ datos, informe, config = leerConfig() }) {
  const { dataset, estado } = verificar(datos, { config });
  const filas = dataset.recursos.map((r) => `| ${r.id} | ${r.entidades} |`);
  const total = dataset.recursos.reduce((suma, r) => suma + r.entidades, 0);
  const avisos = informe ? leerJson(informe, "informe.json").avisos : [];
  return [
    "## OPEN RTA: datos generados",
    "",
    `- Datos de la fuente: ${new Date(estado.lastUpdateData).toISOString()}`,
    `- Consultado: ${new Date(estado.consultado).toISOString()}`,
    "",
    "| Categoría | Entidades |",
    "| --- | ---: |",
    ...filas,
    `| **Total** | **${total}** |`,
    "",
    "### Avisos",
    "",
    ...(avisos?.length ? avisos.map((aviso) => `- ${aviso}`) : ["Ninguno."]),
    "",
  ].join("\n");
}

function salidas(valores) {
  const texto = Object.entries(valores)
    .map(([clave, valor]) => `${clave}=${valor}\n`)
    .join("");
  process.stdout.write(texto);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, texto);
}

function principal(argumentos) {
  const { positionals, values } = parseArgs({
    args: argumentos,
    allowPositionals: true,
    options: {
      datos: { type: "string" },
      catalogo: { type: "string" },
      captura: { type: "string" },
      destino: { type: "string" },
      trabajo: { type: "string" },
      commit: { type: "string" },
      informe: { type: "string" },
      remoto: { type: "string" },
      esperado: { type: "string" },
      forzar: { type: "boolean" },
    },
  });
  const pedir = (nombre) => {
    exigir(values[nombre] !== undefined, `Falta la opción --${nombre}.`);
    return values[nombre];
  };
  switch (positionals[0]) {
    case "exportar":
      exportar({
        catalogo: pedir("catalogo"),
        captura: pedir("captura"),
        destino: pedir("destino"),
        commit: pedir("commit"),
      });
      console.log("Datos exportados y verificados.");
      break;
    case "verificar": {
      const { dataset } = verificar(pedir("datos"));
      console.log(
        `Datos válidos: ${dataset.recursos.length} recursos, ${dataset.actualizado}.`,
      );
      break;
    }
    case "aplicar": {
      const { dataset } = aplicar({
        datos: pedir("datos"),
        catalogo: pedir("catalogo"),
      });
      console.log(
        `Aplicados ${dataset.recursos.length} recursos del ${dataset.actualizado}.`,
      );
      break;
    }
    case "preparar":
      salidas(
        preparar({
          trabajo: pedir("trabajo"),
          catalogo: pedir("catalogo"),
          remoto: values.remoto,
          forzar: values.forzar,
        }),
      );
      break;
    case "guardar": {
      const { commit } = guardar({
        datos: pedir("datos"),
        esperado: pedir("esperado"),
        remoto: values.remoto,
      });
      console.log(`${RAMA} actualizada al commit ${commit}.`);
      break;
    }
    case "resumen":
      console.log(resumen({ datos: pedir("datos"), informe: values.informe }));
      break;
    default:
      throw new Error(
        "Uso: datos-openrta.mjs exportar|verificar|aplicar|preparar|guardar|resumen",
      );
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    principal(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
