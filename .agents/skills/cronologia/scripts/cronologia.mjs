#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const COMPONENTS_PATH = path.resolve(SCRIPT_DIR, "../references/componentes.json");
const TEMPLATE_PATH = path.resolve(SCRIPT_DIR, "../assets/cronograma.html");
const TIMEOUT_MS = 30000;
const MAX_BUFFER = 64 * 1024 * 1024;
const LIMIT = 1000;
// Ámbitos de título que indican componente (regla 5). «visor» no distingue la aplicación.
const SCOPES = {
  gemelo: "gemelo",
  cuaderno: "cuaderno",
  catalogo: "catalogo",
  catalog: "catalogo",
  datos: "catalogo",
  portada: "plataforma",
};
const HITO_ORDER = {
  "Issue abierto": 0,
  Especificación: 1,
  "PR integrada": 2,
  Corrección: 2,
  "Issue cerrado": 3,
};

export function helpText() {
  return [
    "Uso: node .agents/skills/cronologia/scripts/cronologia.mjs [opciones]",
    "",
    "Sin --md ni --json genera el cronograma HTML y lo abre.",
    "",
    "  --componente <id>  Filtra por un componente (etiquetas area: de .github/labels.json)",
    "  --md               Tabla Markdown",
    "  --json             Modelo completo",
    "  --out <ruta>       Escribe la salida en esa ruta",
    "  --no-gh            No consulta GitHub",
    "  --no-open          Genera el HTML sin abrirlo",
    "  --repo <ruta>      Raíz del repositorio (por defecto, el directorio actual)",
    "  --help             Muestra esta ayuda",
  ].join("\n");
}

export function parseArgs(argv) {
  const args = {
    componente: null,
    md: false,
    json: false,
    out: null,
    noGh: false,
    noOpen: false,
    repo: process.cwd(),
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error(`Falta el valor para ${arg}`);
      }
      i += 1;
      return value;
    };
    switch (arg) {
      case "--componente":
        args.componente = next();
        break;
      case "--repo":
        args.repo = next();
        break;
      case "--out":
        args.out = next();
        break;
      case "--md":
        args.md = true;
        break;
      case "--json":
        args.json = true;
        break;
      case "--no-gh":
        args.noGh = true;
        break;
      case "--no-open":
        args.noOpen = true;
        break;
      case "--help":
      case "-h":
        args.help = true;
        break;
      default:
        throw new Error(`Argumento no reconocido: ${arg}`);
    }
  }
  if (!args.help && args.md && args.json) {
    throw new Error("Indica una sola salida: --md o --json");
  }
  return args;
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve) => {
    execFile(
      command,
      args,
      {
        cwd: options.cwd,
        encoding: "utf8",
        timeout: TIMEOUT_MS,
        maxBuffer: MAX_BUFFER,
        windowsHide: true,
        env: { ...process.env, GH_PROMPT_DISABLED: "1", NO_COLOR: "1" },
      },
      (error, stdout, stderr) => {
        if (error) {
          const reason = error.killed
            ? "tiempo agotado"
            : String(stderr || error.message)
                .trim()
                .split(/\r?\n/)[0];
          resolve({ ok: false, stdout: "", stderr: reason });
          return;
        }
        resolve({ ok: true, stdout, stderr });
      },
    );
  });
}

// Dirección web del repositorio a partir del remoto (SSH o HTTPS), sin credenciales.
export function repoUrlFromRemote(remote) {
  const text = String(remote ?? "").trim();
  const match =
    text.match(/^(?:https?|ssh|git):\/\/(?:[^/]*@)?([^/:@]+)(?::\d+)?\/(.+)$/) ??
    text.match(/^(?:[^/@]+@)?([^/:@]+\.[^/:@]+):(.+)$/);
  if (!match) {
    return null;
  }
  const repo = match[2].replace(/\/+$/, "").replace(/\.git$/, "");
  return /^[\w.-]+(\/[\w.-]+)+$/.test(repo) ? `https://${match[1]}/${repo}` : null;
}

// PR integradas según los commits de la rama principal: squash «… (#n)» y «Merge pull request #n».
export function parseGitPrs(log) {
  const prs = new Map();
  for (const record of String(log).split("\x1e")) {
    const [, date, subject = "", body = ""] = record.split("\x1f");
    if (!date) {
      continue;
    }
    const merge = subject.match(/^Merge pull request #(\d+) from [^/\s]+\/(\S+)/);
    const squash = subject.match(/^(.*\S)\s+\(#(\d+)\)\s*$/);
    let pr = null;
    if (merge) {
      const title = body.split("\n").find((line) => line.trim()) ?? subject;
      pr = { number: Number(merge[1]), title: title.trim(), headRefName: merge[2] };
    } else if (squash) {
      pr = { number: Number(squash[2]), title: squash[1], headRefName: "" };
    }
    if (pr && !prs.has(pr.number)) {
      prs.set(pr.number, { ...pr, mergedAt: date, closingIssuesReferences: [] });
    }
  }
  return [...prs.values()];
}

// Commit más antiguo que añade cada especificación (el registro va de nuevo a antiguo).
export function parseSpecAdds(log) {
  const adds = {};
  for (const record of String(log).split("\x1e")) {
    const [header, ...files] = record.split(/\r?\n/);
    const [sha, date] = header.split("\x1f");
    if (!date) {
      continue;
    }
    for (const file of files) {
      const match = file.match(/^docs\/specs\/([^/]+)\.md$/);
      if (match) {
        adds[match[1]] = { sha, date };
      }
    }
  }
  return adds;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export async function collectSources({ repoRoot, run = runCommand, noGh = false }) {
  const avisos = [];
  const features = readJson(path.join(repoRoot, "feature_list.json"));
  const featureList = Array.isArray(features) ? features : features.features;
  const areas = readJson(path.join(repoRoot, ".github/labels.json")).area.map((label) =>
    label.name.replace(/^area:\s*/, ""),
  );
  const asignadas = readJson(COMPONENTS_PATH).featuresSinIssue;
  const specs = {};
  for (const feature of featureList) {
    const file = path.join(repoRoot, "docs/specs", `${path.basename(feature.id)}.md`);
    if (fs.existsSync(file)) {
      specs[feature.id] = fs.readFileSync(file, "utf8");
    }
  }

  const exec = (command, args) => run(command, args, { cwd: repoRoot });

  const readGit = async () => {
    let ref = "origin/master";
    let head = await exec("git", ["rev-parse", "--verify", "--quiet", ref]);
    if (!head.ok) {
      ref = "HEAD";
      head = await exec("git", ["rev-parse", "--verify", "--quiet", ref]);
      avisos.push("No existe origin/master: se usa HEAD como referencia.");
    }
    if (!head.ok) {
      avisos.push("No se puede leer el historial de Git.");
      return { ref, commit: null, log: "", specLog: "" };
    }
    const [log, specLog] = await Promise.all([
      exec("git", ["log", "--first-parent", "--format=%x1e%H%x1f%cI%x1f%s%x1f%b", ref]),
      exec("git", [
        "log",
        "--first-parent",
        "--no-renames",
        "--diff-filter=A",
        "--name-only",
        "--format=%x1e%H%x1f%cI",
        ref,
        "--",
        "docs/specs",
      ]),
    ]);
    if (ref !== "HEAD") {
      const [published, local] = await Promise.all(
        [ref, "HEAD"].map((rev) =>
          exec("git", ["rev-parse", "--verify", "--quiet", `${rev}:feature_list.json`]),
        ),
      );
      if (published.ok && local.ok && published.stdout !== local.stdout) {
        avisos.push(
          `feature_list.json no coincide con ${ref}: los estados y las incoherencias pueden estar desfasados.`,
        );
      }
    }
    if (!log.ok || !specLog.ok) {
      avisos.push("El historial de Git está incompleto: ha fallado git log.");
    }
    return {
      ref,
      commit: head.stdout.trim(),
      log: log.stdout,
      specLog: specLog.stdout,
    };
  };

  const query = async (label, args) => {
    if (noGh) {
      return null;
    }
    const result = await exec("gh", args);
    let data = null;
    if (result.ok) {
      try {
        data = JSON.parse(result.stdout);
      } catch {
        data = null;
      }
    }
    if (!Array.isArray(data)) {
      avisos.push(
        `No se han podido consultar ${label} en GitHub (${result.ok ? "respuesta no válida" : result.stderr}).`,
      );
      return null;
    }
    if (data.length >= LIMIT) {
      avisos.push(
        `La consulta de ${label} alcanza el límite de ${LIMIT}: puede faltar información.`,
      );
    }
    return data;
  };

  const [git, remote, issues, ghPrs] = await Promise.all([
    readGit(),
    exec("git", ["remote", "get-url", "origin"]),
    query("los Issues", [
      "issue",
      "list",
      "--state",
      "all",
      "--limit",
      String(LIMIT),
      "--json",
      "number,title,state,createdAt,closedAt,labels",
    ]),
    query("las PR", [
      "pr",
      "list",
      "--state",
      "merged",
      "--limit",
      String(LIMIT),
      "--json",
      "number,title,headRefName,mergedAt,closingIssuesReferences",
    ]),
  ]);

  const repoUrl = remote.ok ? repoUrlFromRemote(remote.stdout) : null;
  if (!repoUrl) {
    avisos.push("No se reconoce el remoto «origin»: la salida no incluye enlaces.");
  }
  if (noGh) {
    avisos.push("Ejecutado sin consultar GitHub (--no-gh).");
  }

  return {
    features: featureList,
    areas,
    asignadas,
    specs,
    specAdds: parseSpecAdds(git.specLog),
    repoUrl,
    ref: git.ref,
    commit: git.commit,
    issues,
    prs: ghPrs ?? parseGitPrs(git.log),
    prSource: ghPrs ? "gh" : "git",
    avisos,
  };
}

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function madridDay(instant) {
  return instant ? dayFormat.format(new Date(instant)) : null;
}

function texts(value) {
  if (typeof value === "string") {
    return [value];
  }
  return value && typeof value === "object" ? Object.values(value).flatMap(texts) : [];
}

function numbers(text, pattern) {
  return [...String(text).matchAll(pattern)].map((match) => Number(match[1]));
}

// Cabecera: hasta el primer apartado posterior a «Feature de origen» o «Source Feature».
export function specHeader(markdown) {
  const lines = String(markdown).split(/\r?\n/);
  const headings = lines.flatMap((line, index) =>
    line.startsWith("## ") ? [index] : [],
  );
  const origin = headings.findIndex((index) =>
    /^## +(Feature de origen|Source Feature)/i.test(lines[index]),
  );
  const end = headings[origin === -1 ? 0 : origin + 1];
  return lines.slice(0, end).join("\n");
}

function issueCandidates(feature, spec) {
  const pick = (text, pattern, origen) =>
    numbers(text, pattern).map((numero) => ({ numero, origen }));
  const mention = /(?:\bIssue\s+#|\bissues\/)(\d+)/gi;
  return [
    ...pick(specHeader(spec ?? ""), /\bissues\/(\d+)/gi, "especificación"),
    ...pick(texts(feature.notes).join("\n"), mention, "notes"),
    ...pick(texts(feature.evidence).join("\n"), mention, "evidence"),
  ];
}

function prType(title) {
  return (
    String(title)
      .match(/^([a-z]+)(?:\([^)]*\))?!?:/i)?.[1]
      .toLowerCase() ?? "sin tipo"
  );
}

function compareHitos(a, b) {
  return (
    Date.parse(a.instante) - Date.parse(b.instante) ||
    HITO_ORDER[a.hito] - HITO_ORDER[b.hito] ||
    (a.numero ?? 0) - (b.numero ?? 0) ||
    String(a.trabajo ?? "").localeCompare(String(b.trabajo ?? ""))
  );
}

export function buildModel(sources, now = new Date()) {
  const {
    features,
    areas,
    asignadas,
    specs = {},
    specAdds = {},
    repoUrl,
    prs,
    issues,
  } = sources;
  const avisos = [...sources.avisos];
  const link = (kind, id) => (repoUrl ? `${repoUrl}/${kind}/${id}` : null);
  const prByNumber = new Map(prs.map((pr) => [pr.number, pr]));
  const issueByNumber = new Map((issues ?? []).map((issue) => [issue.number, issue]));
  const closing = prs.flatMap((pr) =>
    (pr.closingIssuesReferences ?? []).map((ref) => ref.number),
  );

  // Números que se sabe que son Issues. Sin la consulta, solo los declarados como tales.
  const knownIssues = new Set([...issueByNumber.keys(), ...closing]);
  const candidates = new Map(
    features.map((f) => [f.id, issueCandidates(f, specs[f.id])]),
  );
  if (!issues) {
    for (const list of candidates.values()) {
      for (const { numero } of list) {
        if (!prByNumber.has(numero)) {
          knownIssues.add(numero);
        }
      }
    }
    avisos.push(
      "Sin las áreas de los Issues hay trabajos con componente desconocido: el filtro por componente está incompleto.",
      "No se evalúan las incoherencias que dependen de los Issues.",
    );
  }
  if (sources.prSource === "git") {
    avisos.push(
      "Las PR se han reconstruido desde los commits: pueden faltar PR, ramas y cierres declarados.",
    );
  }

  const areasOf = (number) =>
    (issueByNumber.get(number)?.labels ?? [])
      .map((label) => String(label.name).match(/^area:\s*(.+)$/)?.[1])
      .filter((area) => areas.includes(area));

  const works = new Map();
  const addWork = (work) => {
    const issueAreas = work.issueNumber ? areasOf(work.issueNumber) : [];
    let componentes = issueAreas;
    let componenteEstado = "asignado";
    if (!componentes.length) {
      if (work.issueNumber && !issueByNumber.has(work.issueNumber)) {
        componenteEstado = "desconocido";
      } else {
        componentes = asignadas[work.id] ?? [];
        if (!componentes.length) {
          componenteEstado = "sin-componente";
          if (work.tipo === "feature" && !work.issueNumber && !(work.id in asignadas)) {
            avisos.push(
              `La feature «${work.id}» no tiene Issue ni figura en componentes.json: sin componente.`,
            );
          }
        }
      }
    }
    works.set(work.id, {
      ...work,
      componentes,
      componenteEstado,
      compartido: issueAreas.length > 1,
      prs: [],
    });
    return works.get(work.id);
  };

  const featuresByIssue = new Map();
  for (const feature of features) {
    const found = candidates
      .get(feature.id)
      .find(({ numero }) => knownIssues.has(numero));
    if (found) {
      featuresByIssue.set(found.numero, [
        ...(featuresByIssue.get(found.numero) ?? []),
        feature.id,
      ]);
    }
    addWork({
      id: feature.id,
      tipo: "feature",
      titulo: feature.title ?? feature.id,
      estado: feature.status ?? "desconocido",
      issueNumber: found?.numero ?? null,
      issueOrigen: found?.origen ?? null,
    });
  }
  const issueWork = (number) => {
    const id = `issue-${number}`;
    return (
      works.get(id) ??
      addWork({
        id,
        tipo: "issue",
        titulo: issueByNumber.get(number)?.title ?? `Issue #${number}`,
        estado: issueByNumber.get(number)?.state?.toLowerCase() ?? "desconocido",
        issueNumber: number,
        issueOrigen: "propio",
        featuresDelIssue: featuresByIssue.get(number) ?? [],
      })
    );
  };
  for (const number of issueByNumber.keys()) {
    if (!featuresByIssue.has(number)) {
      issueWork(number);
    }
  }

  // Regla 3: features que citan cada PR en notes o evidence.
  const citations = new Map();
  for (const feature of features) {
    const text = texts([feature.notes, feature.evidence]).join("\n");
    for (const number of new Set(numbers(text, /(?:#|\/pull\/)(\d+)/g))) {
      if (prByNumber.has(number)) {
        citations.set(number, [...(citations.get(number) ?? []), feature.id]);
      }
    }
  }
  const byCitation = (pr, ids) => {
    const cited = (citations.get(pr.number) ?? []).filter((id) => ids.includes(id));
    return cited.length === 1 ? cited[0] : null;
  };
  const byBranch = (pr, ids) => {
    const found = ids
      .filter((id) => pr.headRefName?.includes(id))
      .sort((a, b) => b.length - a.length);
    return found.length && found[0].length !== found[1]?.length ? found[0] : null;
  };

  const otrasPr = [];
  const sinAsociar = [];
  const conIssue = new Set();
  const featureIds = features.map((f) => f.id);
  const sortedPrs = [...prs].sort(
    (a, b) => Date.parse(a.mergedAt) - Date.parse(b.mergedAt) || a.number - b.number,
  );
  for (const pr of sortedPrs) {
    const attach = (work, regla, detalle) => {
      work.prs.push({ pr, regla, detalle });
      if (work.issueNumber) {
        conIssue.add(pr.number);
      }
    };
    let regla = 1;
    let issueNumbers = (pr.closingIssuesReferences ?? []).map((ref) => ref.number);
    if (!issueNumbers.length) {
      regla = 2;
      const branch = numbers(pr.headRefName ?? "", /^[^/]+\/(\d+)-/g);
      issueNumbers = [...branch, ...numbers(pr.title, /#(\d+)/g)].filter((n) =>
        knownIssues.has(n),
      );
    }
    if (issueNumbers.length) {
      conIssue.add(pr.number);
      const detalle = regla === 1 ? "cierra el Issue" : "Issue en la rama o el título";
      for (const number of new Set(issueNumbers)) {
        const ids = featuresByIssue.get(number) ?? [];
        if (ids.length <= 1) {
          attach(ids.length ? works.get(ids[0]) : issueWork(number), regla, detalle);
          continue;
        }
        const cited = byCitation(pr, ids);
        const chosen = cited ?? byBranch(pr, ids);
        if (chosen) {
          attach(
            works.get(chosen),
            regla,
            `${detalle}; elegida por la regla ${cited ? 3 : 4}`,
          );
        } else {
          attach(issueWork(number), regla, `${detalle}; Issue compartido sin decidir`);
        }
      }
      continue;
    }
    const cited = byCitation(pr, featureIds);
    if (cited) {
      attach(works.get(cited), 3, "citada en notes o evidence");
      continue;
    }
    const branchId = byBranch(pr, featureIds);
    if (branchId) {
      attach(works.get(branchId), 4, "id de la feature en la rama");
      continue;
    }
    const scope = String(pr.title)
      .match(/^[a-z]+\(([^)]+)\)!?:/i)?.[1]
      .toLowerCase();
    const componente = Object.hasOwn(SCOPES, scope ?? "") ? SCOPES[scope] : null;
    const row = {
      numero: pr.number,
      titulo: pr.title,
      tipo: prType(pr.title),
      fecha: madridDay(pr.mergedAt),
      instante: pr.mergedAt,
      enlace: link("pull", pr.number),
    };
    if (componente) {
      otrasPr.push({
        ...row,
        componente,
        asociacion: { tipo: "inferida", regla: 5, detalle: "ámbito del título" },
      });
    } else {
      sinAsociar.push({
        ...row,
        asociacion: { tipo: "sin asociar", regla: 6, detalle: "ninguna señal" },
      });
    }
  }

  const related = (id) => {
    const work = works.get(id);
    return {
      id,
      componentes: work?.componentes ?? [],
      componenteEstado: work?.componenteEstado ?? "desconocido",
    };
  };
  const dependsOn = new Map(features.map((f) => [f.id, f.depends_on ?? []]));

  const trabajos = [...works.values()].map((work) => {
    const issue = issueByNumber.get(work.issueNumber);
    const hitos = [];
    const add = (hito, instante, data) => {
      if (instante) {
        hitos.push({ hito, fecha: madridDay(instante), instante, ...data });
      }
    };
    const declared = ["especificación", "propio"].includes(work.issueOrigen);
    const issueAssociation = {
      tipo: declared ? "declarada" : "inferida",
      regla: null,
      detalle:
        work.issueOrigen === "propio"
          ? "Issue sin feature propia"
          : `Issue según ${work.issueOrigen}`,
    };
    const issueData = {
      numero: work.issueNumber,
      enlace: link("issues", work.issueNumber),
      asociacion: issueAssociation,
    };
    add("Issue abierto", issue?.createdAt, issueData);
    add("Issue cerrado", issue?.closedAt, issueData);
    const spec = work.tipo === "feature" ? specAdds[work.id] : null;
    if (spec) {
      add("Especificación", spec.date, {
        enlace: link("commit", spec.sha),
        asociacion: {
          tipo: "declarada",
          regla: null,
          detalle: `docs/specs/${work.id}.md`,
        },
      });
    }
    let firstFeat = null;
    for (const { pr, regla, detalle } of work.prs) {
      const tipo = prType(pr.title);
      const fix =
        tipo === "fix" && firstFeat !== null && Date.parse(pr.mergedAt) > firstFeat;
      if (tipo === "feat") {
        firstFeat ??= Date.parse(pr.mergedAt);
      }
      add(fix ? "Corrección" : "PR integrada", pr.mergedAt, {
        numero: pr.number,
        titulo: pr.title,
        tipo,
        enlace: link("pull", pr.number),
        asociacion: { tipo: regla === 1 ? "declarada" : "inferida", regla, detalle },
      });
    }
    hitos.sort(compareHitos);
    const prHitos = hitos.filter((h) => h.tipo);
    return {
      id: work.id,
      tipo: work.tipo,
      titulo: work.titulo,
      estado: work.estado,
      issue: work.issueNumber
        ? {
            numero: work.issueNumber,
            enlace: link("issues", work.issueNumber),
            estado: issue?.state?.toLowerCase() ?? "desconocido",
          }
        : null,
      featuresDelIssue: work.featuresDelIssue ?? [],
      componentes: work.componentes,
      componenteEstado: work.componenteEstado,
      compartido: work.compartido,
      inicio: prHitos[0]?.fecha ?? null,
      fin: prHitos.at(-1)?.fecha ?? null,
      sinPr: prHitos.length === 0,
      orden: prHitos[0]?.instante ?? hitos[0]?.instante ?? null,
      hitos,
      dependeDe: (dependsOn.get(work.id) ?? []).map(related),
      loNecesitan: features
        .filter((f) => (f.depends_on ?? []).includes(work.id))
        .map((f) => related(f.id)),
    };
  });
  const order = (work) =>
    work.orden ? Date.parse(work.orden) : Number.MAX_SAFE_INTEGER;
  trabajos.sort((a, b) => order(a) - order(b) || a.id.localeCompare(b.id));

  const model = {
    generado: madridDay(now),
    referencia: { ref: sources.ref, commit: sources.commit },
    componente: null,
    componentes: areas,
    fuentes: { issues: issues ? "gh" : "no disponibles", prs: sources.prSource },
    avisos,
    trabajos,
    otrasPr,
    sinAsociar,
    incoherencias: findInconsistencies({
      trabajos,
      features,
      featuresByIssue,
      issues,
      prs: sortedPrs,
      conIssue,
      otrasPr,
      link,
    }),
  };
  const enTrabajos = new Set(
    trabajos.flatMap((w) => w.hitos.filter((h) => h.tipo).map((h) => h.numero)),
  );
  model.recuentos = {
    prIntegradas: prByNumber.size,
    enTrabajos: enTrabajos.size,
    otrasDelComponente: otrasPr.length,
    sinAsociar: sinAsociar.length,
    cuadra: enTrabajos.size + otrasPr.length + sinAsociar.length === prByNumber.size,
    trabajos: trabajos.length,
    incoherencias: model.incoherencias.length,
  };
  return model;
}

function findInconsistencies({
  trabajos,
  features,
  featuresByIssue,
  issues,
  prs,
  conIssue,
  otrasPr,
  link,
}) {
  const found = [];
  const add = (regla, texto, enlace, componentes) =>
    found.push({ regla, texto, enlace, componentes });
  const byId = new Map(trabajos.map((w) => [w.id, w]));
  const worksOfPr = (number) =>
    trabajos.filter((w) => w.hitos.some((h) => h.tipo && h.numero === number));
  const componentsOfPr = (number) => [
    ...new Set([
      ...worksOfPr(number).flatMap((w) => w.componentes),
      ...otrasPr.filter((p) => p.numero === number).map((p) => p.componente),
    ]),
  ];

  for (const work of trabajos) {
    if (work.tipo !== "feature" || work.estado !== "not_started") {
      continue;
    }
    const code = work.hitos.filter((h) => h.tipo === "feat" || h.tipo === "fix");
    if (code.length) {
      const list = code.map((h) => `#${h.numero}`).join(", ");
      add(
        1,
        `La feature «${work.id}» está en not_started y tiene PR de código integradas: ${list}.`,
        code[0].enlace,
        work.componentes,
      );
    }
  }
  if (!issues) {
    return found;
  }

  const status = new Map(features.map((f) => [f.id, f.status]));
  for (const issue of [...issues].sort((a, b) => a.number - b.number)) {
    if (issue.state !== "OPEN") {
      continue;
    }
    const ids = featuresByIssue.get(issue.number) ?? [];
    const closers = prs.filter((pr) =>
      (pr.closingIssuesReferences ?? []).some((ref) => ref.number === issue.number),
    );
    const reasons = [];
    if (ids.length && ids.every((id) => status.get(id) === "accepted")) {
      reasons.push(`sus features están en accepted (${ids.join(", ")})`);
    }
    if (closers.length) {
      reasons.push(
        `lo declaran cerrar ${closers.map((pr) => `#${pr.number}`).join(", ")}`,
      );
    }
    if (reasons.length) {
      const componentes = [
        ...new Set(
          [...ids, `issue-${issue.number}`].flatMap(
            (id) => byId.get(id)?.componentes ?? [],
          ),
        ),
      ];
      add(
        2,
        `El Issue #${issue.number} sigue abierto y ${reasons.join(" y ")}.`,
        link("issues", issue.number),
        componentes,
      );
    }
  }

  const firstIssue = Math.min(...issues.map((issue) => Date.parse(issue.createdAt)));
  for (const pr of prs) {
    const type = prType(pr.title);
    if (
      (type === "feat" || type === "fix") &&
      Date.parse(pr.mergedAt) > firstIssue &&
      !conIssue.has(pr.number)
    ) {
      add(
        3,
        `La PR #${pr.number} (${type}) no tiene Issue asociado.`,
        link("pull", pr.number),
        componentsOfPr(pr.number),
      );
    }
  }
  return found;
}

export function filterModel(model, componente) {
  if (!componente) {
    return model;
  }
  const trabajos = model.trabajos.filter((w) => w.componentes.includes(componente));
  const otrasPr = model.otrasPr.filter((p) => p.componente === componente);
  const incoherencias = model.incoherencias.filter((i) =>
    i.componentes.includes(componente),
  );
  return {
    ...model,
    componente,
    trabajos,
    otrasPr,
    sinAsociar: [],
    incoherencias,
    recuentos: {
      ...model.recuentos,
      delComponente: {
        trabajos: trabajos.length,
        prEnTrabajos: new Set(
          trabajos.flatMap((w) => w.hitos.filter((h) => h.tipo).map((h) => h.numero)),
        ).size,
        otrasDelComponente: otrasPr.length,
        incoherencias: incoherencias.length,
        incoherenciasSinComponente: model.incoherencias.filter(
          (i) => !i.componentes.length,
        ).length,
      },
    },
  };
}

// Texto no confiable dentro de una celda Markdown.
export function escapeCell(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\\`|[\]]/g, "\\$&");
}

function componentLabel(item) {
  if (item.componentes.length) {
    return item.componentes.join(", ");
  }
  return item.componenteEstado === "desconocido"
    ? "componente desconocido"
    : "sin componente";
}

function table(headers, rows) {
  if (!rows.length) {
    return ["Ninguno."];
  }
  return [
    `| ${headers.join(" | ")} |`,
    `|${headers.map(() => "---").join("|")}|`,
    ...rows.map((row) => `| ${row.join(" | ")} |`),
  ];
}

export function renderMarkdown(model) {
  const linkTo = (url, text) =>
    url ? `[${escapeCell(text)}](${url})` : escapeCell(text);
  const itemLink = (h) => linkTo(h.enlace, h.numero ? `#${h.numero}` : "commit");
  const origin = (a) =>
    escapeCell(`${a.tipo}${a.regla ? `, regla ${a.regla}` : ""}: ${a.detalle}`);
  const prRows = (list) =>
    list.map((p) => [
      p.fecha,
      linkTo(p.enlace, `#${p.numero}`),
      escapeCell(p.tipo),
      escapeCell(p.titulo),
      origin(p.asociacion),
    ]);
  const prHeaders = ["Fecha", "PR", "Tipo", "Título", "Asociación"];

  const hitos = model.trabajos
    .flatMap((w) => w.hitos.map((h) => ({ ...h, trabajo: w.id })))
    .sort(compareHitos);
  const relations = model.trabajos.flatMap((w) => {
    const other = (r) => escapeCell(`${r.id} (${componentLabel(r)})`);
    return [
      ...w.dependeDe.map((r) => [escapeCell(w.id), "depende de", other(r)]),
      ...w.loNecesitan.map((r) => [escapeCell(w.id), "lo necesitan", other(r)]),
      ...(w.compartido
        ? [
            [
              escapeCell(w.id),
              "trabajo compartido",
              escapeCell(w.componentes.join(", ")),
            ],
          ]
        : []),
    ];
  });

  const r = model.recuentos;
  const counts = [
    `- Total: ${r.prIntegradas} PR integradas = ${r.enTrabajos} en trabajos + ${r.otrasDelComponente} en «Otras PR del componente» + ${r.sinAsociar} sin asociar (${r.cuadra ? "cuadra" : "NO cuadra"}).`,
  ];
  if (r.delComponente) {
    const c = r.delComponente;
    counts.push(
      `- ${model.componente}: ${c.trabajos} trabajos, ${c.prEnTrabajos} PR en trabajos y ${c.otrasDelComponente} otras PR.`,
    );
  }

  const lines = [
    `# Cronología: ${model.componente ?? "todos los componentes"}`,
    "",
    `Generado el ${model.generado} sobre ${escapeCell(model.referencia.ref)} (${model.referencia.commit?.slice(0, 7) ?? "commit desconocido"}).`,
    ...(model.avisos.length
      ? ["", "## Avisos", "", ...model.avisos.map((a) => `- ${escapeCell(a)}`)]
      : []),
    "",
    "## Cronología",
    "",
    ...table(
      ["Fecha", "Hito", "Trabajo", "Enlace", "Asociación"],
      hitos.map((h) => [
        h.fecha,
        h.hito,
        escapeCell(h.trabajo),
        itemLink(h),
        origin(h.asociacion),
      ]),
    ),
    "",
    "## Trabajos",
    "",
    ...table(
      ["Trabajo", "Título", "Componente", "Estado", "Issue", "PR integradas"],
      model.trabajos.map((w) => [
        escapeCell(w.id),
        escapeCell(w.titulo),
        escapeCell(componentLabel(w)),
        escapeCell(w.estado),
        w.issue ? linkTo(w.issue.enlace, `#${w.issue.numero}`) : "sin Issue",
        w.sinPr ? "sin PR integradas" : `${w.inicio} a ${w.fin}`,
      ]),
    ),
    "",
    "## Relaciones",
    "",
    ...table(["Trabajo", "Relación", "Con"], relations),
    "",
    `## Otras PR del componente (${model.otrasPr.length})`,
    "",
    ...table(
      ["Componente", ...prHeaders],
      prRows(model.otrasPr).map((row, i) => [model.otrasPr[i].componente, ...row]),
    ),
    "",
    `## Sin asociar (${model.componente ? r.sinAsociar : model.sinAsociar.length})`,
    "",
    ...(model.componente
      ? ["No pertenecen a ningún componente: se listan en la vista completa."]
      : table(prHeaders, prRows(model.sinAsociar))),
    "",
    "## Recuentos",
    "",
    ...counts,
    "",
    `## Incoherencias (${model.incoherencias.length})`,
    "",
    ...(model.incoherencias.length
      ? model.incoherencias.map(
          (i) =>
            `- Regla ${i.regla}. ${escapeCell(i.texto)}${i.enlace ? ` [Ver](${i.enlace})` : ""}`,
        )
      : ["Ninguna."]),
  ];
  if (r.delComponente?.incoherenciasSinComponente) {
    lines.push(
      "",
      `Hay ${r.delComponente.incoherenciasSinComponente} sin componente: ver la vista completa.`,
    );
  }
  return `${lines.join("\n")}\n`;
}

// Las funciones siguientes, y filterModel, se copian tal cual en el HTML:
// no pueden usar nada externo a ellas.

// Única fuente de los trabajos que muestran el gráfico y la tabla.
export function vistaFiltrada(model, componente, estado) {
  const vista = filterModel(model, componente || null);
  return estado
    ? { ...vista, trabajos: vista.trabajos.filter((w) => w.estado === estado) }
    : vista;
}

// Número de día de una fecha «AAAA-MM-DD» ya expresada en Europe/Madrid.
export function diaNumero(fecha) {
  const [year, month, day] = fecha.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

// Primer y último día de la escala, incluida la fecha de referencia.
export function rangoDias(trabajos, referencia) {
  const days = [
    diaNumero(referencia),
    ...trabajos.flatMap((w) => w.hitos.map((h) => diaNumero(h.fecha))),
  ];
  return { primero: Math.min(...days), ultimo: Math.max(...days) };
}

// De la primera a la última PR, en días desde el inicio de la escala.
export function barraDe(work, primero) {
  if (!work.inicio) {
    return null;
  }
  const desde = diaNumero(work.inicio);
  return { desde: desde - primero, dias: diaNumero(work.fin) - desde + 1 };
}

// Hitos por día; con más de dos se dibuja una sola marca con su número.
export function agruparHitos(hitos) {
  const days = new Map();
  for (const hito of hitos) {
    days.set(hito.fecha, [...(days.get(hito.fecha) ?? []), hito]);
  }
  return [...days].map(([fecha, list]) => ({
    fecha,
    hitos: list,
    agrupado: list.length > 2,
  }));
}

export function renderHtml(model, template = fs.readFileSync(TEMPLATE_PATH, "utf8")) {
  const data = JSON.stringify(model)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const logic = [
    filterModel,
    vistaFiltrada,
    diaNumero,
    rangoDias,
    barraDe,
    agruparHitos,
  ].join("\n\n");
  // Una sola pasada y con función: ni «$&» ni los marcadores de un título se sustituyen.
  return template.replace(/__CRONOLOGIA_(DATOS|LOGICA)__/g, (_, kind) =>
    kind === "DATOS" ? data : logic,
  );
}

// Abre el archivo con el navegador del sistema, sin pasar por un intérprete de órdenes.
function openInBrowser(file) {
  const [command, args] =
    process.platform === "win32"
      ? ["rundll32", ["url.dll,FileProtocolHandler", file]]
      : [process.platform === "darwin" ? "open" : "xdg-open", [file]];
  const child = spawn(command, args, { detached: true, stdio: "ignore" });
  child.on("error", () => {});
  child.unref();
}

export async function main(argv = process.argv.slice(2), io = {}, options = {}) {
  const out = io.out ?? ((text) => process.stdout.write(text));
  const err = io.err ?? ((text) => process.stderr.write(text));
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    err(`Error: ${error.message}\n${helpText()}\n`);
    return 2;
  }
  if (args.help) {
    out(`${helpText()}\n`);
    return 0;
  }
  try {
    const repoRoot = path.resolve(args.repo);
    const areas = readJson(path.join(repoRoot, ".github/labels.json")).area.map((l) =>
      l.name.replace(/^area:\s*/, ""),
    );
    if (args.componente && !areas.includes(args.componente)) {
      err(`Error: componente no válido. Valores: ${areas.join(", ")}.\n`);
      return 2;
    }
    const sources = await collectSources({
      repoRoot,
      run: options.run,
      noGh: args.noGh,
    });
    const full = buildModel(sources, options.now);
    const html = !args.md && !args.json;
    let text;
    if (html) {
      // El HTML lleva el modelo completo; --componente solo fija la selección inicial.
      text = renderHtml({ ...full, seleccionInicial: args.componente });
    } else {
      const model = filterModel(full, args.componente);
      text = args.json ? `${JSON.stringify(model, null, 2)}\n` : renderMarkdown(model);
    }
    if (!html && !args.out) {
      out(text);
      return 0;
    }
    const stamp = (options.now ?? new Date()).toISOString().replace(/[:.]/g, "-");
    const target = path.resolve(
      args.out ?? path.join(os.tmpdir(), "cronologia", `cronograma-${stamp}.html`),
    );
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text, "utf8");
    out(`Cronología generada: ${target}\n`);
    if (html && !args.noOpen) {
      (options.open ?? openInBrowser)(target);
      out("Abriendo en el navegador; si no aparece, abre la ruta anterior.\n");
    }
    return 0;
  } catch (error) {
    err(`Error: ${error.message}\n`);
    return 1;
  }
}

const isMain =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  process.exitCode = await main();
}
