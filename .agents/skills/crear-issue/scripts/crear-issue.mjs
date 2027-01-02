#!/usr/bin/env node
// Crea un Issue con sus etiquetas en la misma llamada, o audita las existentes.
// Taxonomía: .github/labels.json. Reglas: docs/development/issue-labels.md.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const TRIAGE = "status: needs-triage";

export const taxonomia = JSON.parse(
  fs.readFileSync(new URL("../../../../.github/labels.json", import.meta.url), "utf8"),
);

const nombres = (familia) => taxonomia[familia].map((etiqueta) => etiqueta.name);
const conocidas = new Set(Object.keys(taxonomia).flatMap(nombres));
const familiaDe = (etiqueta) => Object.keys(taxonomia).find((f) => etiqueta.startsWith(`${f}:`));

/** Incumplimientos de las reglas mínimas en un conjunto de etiquetas. */
export function incumplimientos(etiquetas) {
  const de = (familia) => etiquetas.filter((e) => familiaDe(e) === familia);
  const errores = etiquetas
    .filter((e) => familiaDe(e) && !conocidas.has(e))
    .map((e) => `«${e}» no está en la taxonomía`);
  if (de("type").length !== 1) {
    errores.push(`debe tener exactamente una etiqueta type: y tiene ${de("type").length}`);
  }
  if (de("area").length === 0 && !etiquetas.includes(TRIAGE)) {
    errores.push(`sin etiqueta area: ni «${TRIAGE}»`);
  }
  if (de("priority").length > 1) errores.push("más de una etiqueta priority:");
  return errores;
}

/**
 * Etiquetas de un Issue nuevo. Solo admite tipo, área, tema y needs-triage:
 * la prioridad y los demás estados los decide el mantenedor.
 */
export function etiquetasDeIssueNuevo({ type = [], area = [], topic = [], needsTriage = false }) {
  const etiquetas = [
    ...new Set([
      ...type.map((v) => `type: ${v}`),
      ...area.map((v) => `area: ${v}`),
      ...topic.map((v) => `topic: ${v}`),
    ]),
  ];
  if (needsTriage || area.length === 0) etiquetas.push(TRIAGE);
  const errores = incumplimientos(etiquetas);
  if (errores.length > 0) throw new Error(errores.join("; "));
  return etiquetas;
}

const ejecutarGh = (args) => execFileSync("gh", args, { encoding: "utf8", maxBuffer: 2 ** 28 });

export function crear(opciones, gh = ejecutarGh) {
  const { title, "body-file": cuerpo } = opciones;
  if (!title?.trim()) throw new Error("falta --title");
  if (!cuerpo || !fs.existsSync(cuerpo)) throw new Error("falta --body-file o el archivo no existe");
  const etiquetas = etiquetasDeIssueNuevo({
    ...opciones,
    needsTriage: opciones["needs-triage"],
  });
  if (opciones["dry-run"]) return { title, etiquetas };

  const url = gh([
    "issue",
    "create",
    `--title=${title}`,
    `--body-file=${cuerpo}`,
    ...etiquetas.map((e) => `--label=${e}`),
  ]).trim();
  const puestas = JSON.parse(gh(["issue", "view", url, "--json", "labels"])).labels.map(
    (e) => e.name,
  );
  const faltan = etiquetas.filter((e) => !puestas.includes(e));
  if (faltan.length > 0) {
    throw new Error(`Issue creado (${url}), no lo repitas: faltan las etiquetas ${faltan.join(", ")}`);
  }
  return { url, etiquetas };
}

/** Solo lectura: etiquetas que faltan en GitHub e Issues que incumplen las reglas. */
export function auditar(gh = ejecutarGh) {
  const enGitHub = new Set(
    JSON.parse(gh(["label", "list", "--limit", "1000", "--json", "name"])).map((e) => e.name),
  );
  const issues = JSON.parse(
    gh(["issue", "list", "--state", "all", "--limit", "10000", "--json", "number,labels"]),
  );
  return {
    issues: issues.length,
    etiquetasAusentes: [...conocidas].filter((e) => !enGitHub.has(e)),
    incumplen: issues
      .map(({ number, labels }) => ({
        number,
        errores: incumplimientos(labels.map((e) => e.name)),
      }))
      .filter(({ errores }) => errores.length > 0),
  };
}

// strict: cualquier otra opción (--priority, --status, --label) se rechaza.
export const leerArgumentos = (args) =>
  parseArgs({
    args,
    strict: true,
    options: {
      title: { type: "string" },
      "body-file": { type: "string" },
      type: { type: "string", multiple: true },
      area: { type: "string", multiple: true },
      topic: { type: "string", multiple: true },
      "needs-triage": { type: "boolean" },
      "dry-run": { type: "boolean" },
      auditar: { type: "boolean" },
    },
  }).values;

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opciones = leerArgumentos(process.argv.slice(2));
    const resultado = opciones.auditar ? auditar() : crear(opciones);
    console.log(JSON.stringify(resultado, null, 2));
    if (resultado.incumplen?.length || resultado.etiquetasAusentes?.length) process.exitCode = 1;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
