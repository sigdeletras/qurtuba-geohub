#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_PATH = path.resolve(SCRIPT_DIR, "../assets/dashboard.html");
const DEFAULT_BRANCH = "master";
const GH_TIMEOUT_MS = 8000;

export const PHASES = [
  {
    id: "descubrir",
    number: 1,
    title: "Descubrir",
    summary: "Necesidad, Issue y triage con nivel propuesto.",
  },
  {
    id: "definir",
    number: 2,
    title: "Definir",
    summary: "Alcance, análisis y especificación según nivel.",
  },
  {
    id: "autorizar",
    number: 3,
    title: "Autorizar",
    summary: "Revisión y aprobación humana del alcance.",
    humanGate: true,
  },
  {
    id: "construir",
    number: 4,
    title: "Construir",
    summary: "Implementación en una rama específica.",
  },
  {
    id: "verificar",
    number: 5,
    title: "Verificar",
    summary: "Tests, gates, CI y validación según nivel.",
  },
  {
    id: "revisar",
    number: 6,
    title: "Revisar",
    summary: "Pull Request, revisión humana, integración y cierre.",
    humanGate: true,
  },
];

export const LEVEL_MATRIX = [
  { artifact: "Issue", L0: "required", L1: "required", L2: "required" },
  { artifact: "Feature en feature_list.json", L0: "not_applicable", L1: "required", L2: "required" },
  { artifact: "Especificación versionada (docs/specs)", L0: "not_applicable", L1: "required", L2: "required" },
  { artifact: "Descubrimiento con build-brief", L0: "not_applicable", L1: "not_applicable", L2: "optional" },
  { artifact: "Revisión de ADR", L0: "optional", L1: "optional", L2: "required_when_needed" },
  { artifact: "Aprobación humana del alcance", L0: "required", L1: "required", L2: "required" },
  { artifact: "Rama específica", L0: "required", L1: "required", L2: "required" },
  { artifact: "Tests y gates automáticos", L0: "required", L1: "required", L2: "required" },
  { artifact: "CI en verde", L0: "required", L1: "required", L2: "required" },
  { artifact: "Validación independiente (feature-validator)", L0: "not_applicable", L1: "optional", L2: "required" },
  { artifact: "Pull Request y revisión humana", L0: "required", L1: "required", L2: "required" },
  { artifact: "Cierre y aceptación con evidencia", L0: "required", L1: "required", L2: "required" },
];

export function parseArgs(argv) {
  const args = {
    feature: null,
    issue: null,
    level: null,
    repo: process.cwd(),
    out: null,
    json: false,
    pr: false,
    noGh: false,
    noOpen: false,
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
      case "--feature":
        args.feature = next();
        break;
      case "--issue": {
        const value = Number(next());
        if (!Number.isInteger(value) || value <= 0) {
          throw new Error("--issue debe ser un número positivo");
        }
        args.issue = value;
        break;
      }
      case "--level": {
        const value = next().toUpperCase();
        if (!["L0", "L1", "L2"].includes(value)) {
          throw new Error("--level debe ser L0, L1 o L2");
        }
        args.level = value;
        break;
      }
      case "--repo":
        args.repo = next();
        break;
      case "--out":
        args.out = next();
        break;
      case "--json":
        args.json = true;
        break;
      case "--pr":
        args.pr = true;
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
  return args;
}

export function parseSessions(progressText) {
  if (!progressText) {
    return [];
  }
  const sessions = [];
  let current = null;
  for (const line of progressText.split(/\r?\n/)) {
    const match = line.match(/^###\s+Sesi[oó]n\s+(\d+)\s*$/i);
    if (match) {
      if (current) {
        sessions.push(current);
      }
      current = { number: Number(match[1]), lines: [line] };
    } else if (current) {
      if (/^##\s+/.test(line)) {
        sessions.push(current);
        current = null;
      } else {
        current.lines.push(line);
      }
    }
  }
  if (current) {
    sessions.push(current);
  }
  return sessions.map((session) => ({
    number: session.number,
    text: session.lines.join("\n"),
  }));
}

function parseDeclaredLevels(text, source) {
  if (!text) {
    return [];
  }
  const found = new Set();
  const regex = /nivel\s*:?\s*(L[012])\b(?!\s*\/)/gi;
  let match = regex.exec(text);
  while (match) {
    found.add(match[1].toUpperCase());
    match = regex.exec(text);
  }
  return [...found].map((level) => ({ level, source }));
}

function hasApprovalEvidence(text) {
  if (!text) {
    return false;
  }
  const regex =
    /(aprobaci[oó]n humana|aprobado por|alcance aprobado|aprobaci[oó]n del alcance|approved-for-implementation|autorizad[oa] por|autorizaci[oó]n humana|aprobado el alcance)/gi;
  let match = regex.exec(text);
  while (match) {
    const start = Math.max(0, match.index - 45);
    const context = text.slice(start, match.index + match[0].length + 45).toLowerCase();
    const negative =
      /(aprobaci[oó]n\s+pendiente|pendiente\s+(de\s+)?(aprobaci[oó]n|autorizaci[oó]n)|por\s+aprobar|sin\s+aprobaci[oó]n|no\s+autorizad[oa]|requiere\s+(aprobaci[oó]n|autorizaci[oó]n)|necesita\s+(aprobaci[oó]n|autorizaci[oó]n)|falta\s+(la\s+)?(aprobaci[oó]n|autorizaci[oó]n))/.test(
        context,
      );
    if (!negative) {
      return true;
    }
    match = regex.exec(text);
  }
  return false;
}

function hasTestEvidence(text) {
  if (!text) {
    return false;
  }
  return /(npm run check|npm run build|\.\/init\.sh|\binit\.sh\b|pre-commit|ruff check|mypy|pytest|vitest|npm test|npm run test)/i.test(
    text,
  );
}

function hasValidatorEvidence(text, feature) {
  if (feature?.status === "accepted") {
    return true;
  }
  if (!text) {
    return false;
  }
  return /(validaci[oó]n independiente[^.\n]{0,90}(aceptad|superad|completad|confirmad)|feature-validator[^.\n]{0,90}(accept|aceptad|superad)|accept[^.\n]{0,50}validator)/i.test(
    text,
  );
}

function mentionsValidatorPending(text) {
  return /(pendiente de validaci[oó]n|validaci[oó]n independiente[^.\n]{0,60}pendiente)/i.test(
    text ?? "",
  );
}

function summarizeChecks(statusCheckRollup) {
  const checks = Array.isArray(statusCheckRollup) ? statusCheckRollup : [];
  let success = 0;
  let failure = 0;
  let pending = 0;
  for (const check of checks) {
    const conclusion = String(check.conclusion ?? check.state ?? "").toUpperCase();
    const status = String(check.status ?? "").toUpperCase();
    if (["SUCCESS", "SUCCESSFUL", "NEUTRAL", "SKIPPED"].includes(conclusion)) {
      success += 1;
    } else if (
      ["FAILURE", "ERROR", "CANCELLED", "TIMED_OUT", "ACTION_REQUIRED", "STARTUP_FAILURE"].includes(
        conclusion,
      )
    ) {
      failure += 1;
    } else if (status === "COMPLETED" && ["SUCCESS", "SKIPPED", "NEUTRAL"].includes(conclusion)) {
      success += 1;
    } else {
      pending += 1;
    }
  }
  let state = "none";
  if (checks.length > 0) {
    if (failure > 0) {
      state = "failure";
    } else if (pending > 0) {
      state = "pending";
    } else {
      state = "success";
    }
  }
  return { total: checks.length, success, failure, pending, state };
}

function normalizeBranchName(branch) {
  return String(branch ?? "").replace(
    /^(feat|fix|docs|chore|refactor|test|style|perf|build|ci)\//i,
    "",
  );
}

function resolveFeature(featureList, { featureArg, branch, session, issueNumber }) {
  if (featureArg) {
    return featureList.find((item) => item.id === featureArg) ?? null;
  }
  const branchName = String(branch ?? "");
  const normalized = normalizeBranchName(branchName);
  const exact = featureList.find(
    (item) => item.id === branchName || item.id === normalized,
  );
  if (exact) {
    return exact;
  }
  if (normalized.length >= 5) {
    const partial = featureList.filter(
      (item) =>
        normalized.includes(item.id) ||
        (item.id.includes(normalized) && normalized.length >= 5),
    );
    if (partial.length > 0) {
      partial.sort((a, b) => b.id.length - a.id.length);
      if (partial.length === 1 || partial[0].id.length > partial[1].id.length) {
        return partial[0];
      }
    }
  }
  if (session?.text) {
    const mentioned = featureList.filter((item) => session.text.includes(item.id));
    if (mentioned.length === 1) {
      return mentioned[0];
    }
    const active = mentioned.filter((item) => item.status !== "accepted");
    if (active.length === 1) {
      return active[0];
    }
  }
  if (issueNumber) {
    const pattern = new RegExp(`(#${issueNumber}\\b|/issues/${issueNumber}\\b)`);
    const related = featureList.filter((item) => {
      const haystack = [item.notes ?? "", ...(item.evidence ?? [])].join("\n");
      return pattern.test(haystack);
    });
    if (related.length === 1) {
      return related[0];
    }
  }
  return null;
}

function findSessionForUnit(sessions, { branch, featureId, issueNumber }) {
  const matching = sessions
    .filter((session) => {
      const text = session.text;
      if (branch && branch !== DEFAULT_BRANCH && text.includes(branch)) {
        return true;
      }
      if (featureId && text.includes(featureId)) {
        return true;
      }
      if (issueNumber && new RegExp(`(#${issueNumber}\\b|/issues/${issueNumber}\\b)`).test(text)) {
        return true;
      }
      return false;
    })
    .sort((a, b) => b.number - a.number);
  return matching[0] ?? null;
}

function findIssueNumberFromText(text) {
  if (!text) {
    return null;
  }
  const patterns = [
    /Issue\s*#(\d+)/i,
    /\/issues\/(\d+)/i,
    /\bIssue:\s*#?(\d+)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return Number(match[1]);
    }
  }
  return null;
}

function findPrNumberFromText(text) {
  if (!text) {
    return null;
  }
  const match = text.match(/\bPR\s*#(\d+)/i);
  return match ? Number(match[1]) : null;
}

function buildFileHref(repoRoot, relativePath) {
  return pathToFileURL(path.resolve(repoRoot, relativePath)).href;
}

function artifactStatusLabel(status) {
  return (
    {
      ok: "ok",
      pending: "pendiente",
      missing: "falta",
      skipped: "no aplica",
      optional: "opcional",
      unknown: "desconocido",
    }[status] ?? status
  );
}

function levelRequirement(artifact, level) {
  if (artifact.levels) {
    return artifact.levels[level];
  }
  return artifact.required ? "required" : "not_applicable";
}

export function deriveFlow(evidence) {
  const featureList = Array.isArray(evidence.featureList) ? evidence.featureList : [];
  const branch = evidence.branch || "(desconocida)";
  const repoRoot = evidence.repoRoot || process.cwd();
  const remoteConsulted = Boolean(evidence.remoteConsulted);
  const ghErrors = evidence.ghErrors ?? [];
  const warnings = [...(evidence.warnings ?? [])];
  const sessions = evidence.sessions ?? [];

  const feature = evidence.feature ?? null;
  const issue = evidence.issue ?? null;
  const issueNumber = evidence.issueNumber ?? issue?.number ?? null;
  const pr = evidence.pr ?? null;
  const session = evidence.session ?? null;
  const specRelPath = feature ? `docs/specs/${feature.id}.md` : null;
  const specExists = Boolean(evidence.specExists);
  const levelDeclarations = [
    ...parseDeclaredLevels(session?.text, "sesión de PROGRESS.md"),
    ...parseDeclaredLevels(issue?.body, "Issue"),
    ...parseDeclaredLevels(feature?.notes, "feature_list.json"),
    ...parseDeclaredLevels(evidence.specContent, "especificación"),
    ...parseDeclaredLevels(pr?.body, "PR"),
  ];
  const declaredLevels = [...new Set(levelDeclarations.map((item) => item.level))];
  let level = evidence.levelOverride || null;
  let levelSource = level ? "argumento --level" : "";
  if (!level) {
    const preferredSources = ["sesión de PROGRESS.md", "Issue", "feature_list.json", "especificación", "PR"];
    for (const source of preferredSources) {
      const match = levelDeclarations.find((item) => item.source === source);
      if (match) {
        level = match.level;
        levelSource = source;
        break;
      }
    }
  }
  if (!level) {
    level = feature ? "L1" : "L0";
    levelSource = "valor por defecto";
    warnings.push(`No se ha declarado el nivel; se asume ${level} por defecto.`);
  }
  if (declaredLevels.length > 1) {
    warnings.push(
      `Hay declaraciones de nivel distintas en las fuentes: ${declaredLevels.join(", ")}.`,
    );
  }

  const evidenceText = [
    session?.text ?? "",
    issue?.body ?? "",
    feature?.notes ?? "",
    ...(feature?.evidence ?? []),
    pr?.body ?? "",
    evidence.specContent ?? "",
  ].join("\n");

  const checks = summarizeChecks(pr?.statusCheckRollup);
  const ahead = Number.isInteger(evidence.ahead) ? evidence.ahead : null;
  const behind = Number.isInteger(evidence.behind) ? evidence.behind : null;
  const dirtyFiles = Array.isArray(evidence.dirtyFiles) ? evidence.dirtyFiles.length : 0;
  const localPrNumber =
    pr?.number ??
    findPrNumberFromText(session?.text) ??
    findPrNumberFromText((feature?.evidence ?? []).join("\n"));
  const approvalOk = hasApprovalEvidence(evidenceText);
  const testsOk = hasTestEvidence(
    [session?.text ?? "", ...(feature?.evidence ?? []), pr?.body ?? ""].join("\n"),
  );
  const validatorOk = hasValidatorEvidence(evidenceText, feature);
  const validatorPending = mentionsValidatorPending(evidenceText);
  const isTask = !feature;

  const artifacts = [];

  artifacts.push({
    id: "issue",
    phase: "descubrir",
    label: "Issue",
    required: true,
    status: issue
      ? "ok"
      : issueNumber && !remoteConsulted
        ? "ok"
        : issueNumber && remoteConsulted
          ? "unknown"
          : "missing",
    detail: issue
      ? `#${issue.number} · ${issue.state}${issue.labels?.length ? ` · ${issue.labels.join(", ")}` : ""}`
      : issueNumber
        ? `#${issueNumber} detectado localmente${remoteConsulted ? "; no se pudo consultar en GitHub" : "; sin consultar en GitHub"}`
        : level === "L0"
          ? "No detectado; una corrección documental trivial de L0 puede trazarse en la PR."
          : "No se ha detectado Issue para esta unidad de trabajo.",
    href: issue?.url ?? null,
    repoPath: null,
    source: "GitHub / PROGRESS.md / feature_list.json",
  });

  if (level === "L0") {
    artifacts.push({
      id: "l0-definition",
      phase: "definir",
      label: "Resultado esperado y comprobación",
      required: true,
      status: issue || pr || issueNumber ? "ok" : "pending",
      detail:
        "L0 no requiere especificación versionada: el resultado esperado, alcance y método de comprobación deben constar en el Issue o la PR.",
      href: issue?.url ?? pr?.url ?? null,
      repoPath: null,
      source: "Issue / PR",
    });
  }

  artifacts.push({
    id: "feature",
    phase: "definir",
    label: "Feature en feature_list.json",
    required: level !== "L0",
    levels: { L0: "not_applicable", L1: "required", L2: "required" },
    status: feature ? "ok" : level === "L0" ? "skipped" : "missing",
    detail: feature
      ? `${feature.id} · estado ${feature.status}${feature.depends_on?.length ? ` · depende de ${feature.depends_on.join(", ")}` : ""}${level === "L0" ? " · opcional en L0" : ""}`
      : level === "L0"
        ? "No requerida para L0."
        : "No hay entrada asociada en feature_list.json.",
    href: null,
    repoPath: "feature_list.json",
    source: "feature_list.json",
  });

  artifacts.push({
    id: "spec",
    phase: "definir",
    label: "Especificación versionada",
    required: ["L1", "L2"].includes(level),
    levels: { L0: "not_applicable", L1: "required", L2: "required" },
    status: specExists ? "ok" : level === "L0" ? "skipped" : "missing",
    detail:
      level === "L0"
        ? "No aplica en L0; puede existir documentación adicional sin ser requisito."
        : specExists
          ? `Especificación presente: ${specRelPath}`
          : `No se encuentra ${specRelPath ?? "docs/specs/<feature-id>.md"}.`,
    href: null,
    repoPath: specExists ? specRelPath : null,
    source: "docs/specs",
  });

  if (level === "L2") {
    artifacts.push({
      id: "brief",
      phase: "definir",
      label: "Descubrimiento con build-brief",
      required: false,
      levels: { L0: "not_applicable", L1: "not_applicable", L2: "optional" },
      status: "optional",
      detail: "Solo cuando existan ambigüedades relevantes de producto o dominio.",
      href: null,
      repoPath: null,
      source: "docs/development/change-planning.md",
    });
  }

  artifacts.push({
    id: "adr",
    phase: "definir",
    label: "Revisión de ADR",
    required: false,
    levels: {
      L0: "optional",
      L1: "optional",
      L2: "required_when_needed",
    },
    status: "optional",
    detail: `Consultar los ADR relacionados${evidence.adrCount ? ` (${evidence.adrCount} registrados)` : ""}; si se modifica una decisión aceptada, preparar un ADR para aprobación explícita.`,
    href: null,
    repoPath: "docs/adr",
    source: "docs/adr",
  });

  artifacts.push({
    id: "approval",
    phase: "autorizar",
    label: "Aprobación humana del alcance",
    required: true,
    status: approvalOk ? "ok" : "pending",
    detail: approvalOk
      ? "Se detecta evidencia de autorización o aprobación del alcance en Issue, sesión o documentación."
      : "No se detecta evidencia de autorización humana del alcance; un Issue abierto o una etiqueta no autorizan por sí solos.",
    href: issue?.url ?? null,
    repoPath: null,
    source: "Issue / PROGRESS.md / feature_list.json",
  });

  artifacts.push({
    id: "branch",
    phase: "construir",
    label: "Rama específica",
    required: true,
    status: branch && branch !== DEFAULT_BRANCH ? "ok" : "missing",
    detail:
      branch && branch !== DEFAULT_BRANCH
        ? `Rama actual: ${branch}.`
        : `La rama actual es ${branch}; el trabajo debe realizarse en una rama específica distinta de ${DEFAULT_BRANCH}.`,
    href: null,
    repoPath: null,
    source: "git",
  });

  artifacts.push({
    id: "commits",
    phase: "construir",
    label: "Cambios en la rama",
    required: true,
    status:
      ahead !== null && ahead > 0
        ? "ok"
        : pr?.state === "MERGED"
          ? "ok"
          : ahead === 0 && branch !== DEFAULT_BRANCH
            ? "pending"
            : "unknown",
    detail:
      ahead === null
        ? "No se ha podido comparar la rama con origin/master."
        : pr?.state === "MERGED"
          ? `La PR está integrada; la rama está ${ahead} commit(s) por delante y ${behind ?? 0} por detrás de origin/master.`
          : `La rama está ${ahead} commit(s) por delante y ${behind ?? 0} por detrás de origin/master.${dirtyFiles > 0 ? ` Hay ${dirtyFiles} archivo(s) con cambios sin confirmar.` : ""}`,
    href: null,
    repoPath: null,
    source: "git",
  });

  artifacts.push({
    id: "tests",
    phase: "verificar",
    label: "Tests y gates automáticos",
    required: true,
    status:
      checks.state === "failure"
        ? "missing"
        : checks.state === "success" || testsOk
          ? "ok"
          : ahead !== null && ahead > 0
            ? "pending"
            : "pending",
    detail:
      checks.state === "failure"
        ? `CI con fallos: ${checks.failure} check(s) fallido(s) de ${checks.total}.`
        : checks.state === "success"
          ? `CI en verde (${checks.success} check(s)).`
          : testsOk
            ? "Hay evidencia de verificaciones en PROGRESS.md, feature_list.json o la PR."
            : "No se detecta evidencia de tests y gates; ejecutar ./init.sh y los gates que correspondan.",
    href: pr?.url ?? null,
    repoPath: testsOk ? "PROGRESS.md" : null,
    source: "GitHub checks / PROGRESS.md / feature_list.json",
  });

  artifacts.push({
    id: "ci",
    phase: "verificar",
    label: "Checks de CI en la PR",
    required: true,
    status:
      checks.state === "success"
        ? "ok"
        : checks.state === "failure"
          ? "missing"
          : checks.state === "pending"
            ? "pending"
            : !remoteConsulted
              ? "unknown"
              : "pending",
    detail:
      checks.state === "success"
        ? `${checks.success} check(s) en verde.`
        : checks.state === "failure"
          ? `${checks.failure} check(s) fallido(s) de ${checks.total}; revisar el registro del workflow.`
          : checks.state === "pending"
            ? `${checks.pending} check(s) pendiente(s) de ${checks.total}.`
            : !remoteConsulted
              ? "No consultado: sin gh, --no-gh o sin PR detectable."
              : pr
                ? "La PR no tiene checks registrados."
                : "Sin PR todavía.",
    href: pr?.url ?? null,
    repoPath: null,
    source: "GitHub checks",
  });

  artifacts.push({
    id: "validator",
    phase: "verificar",
    label: "Validación independiente (feature-validator)",
    required: level === "L2",
    levels: { L0: "not_applicable", L1: "optional", L2: "required" },
    status:
      level === "L0"
        ? "skipped"
        : level === "L1" && !validatorOk
          ? "optional"
          : validatorOk
            ? "ok"
            : "pending",
    detail:
      level === "L0"
        ? "No es automática en L0."
        : level === "L1"
          ? validatorOk
            ? "Se detecta validación independiente o aceptación."
            : "Proporcional según el riesgo; no es automática en L1."
          : validatorOk
            ? "Se detecta validación independiente o feature accepted."
            : validatorPending
              ? "Validación independiente L2 pendiente (sesión distinta de la implementación)."
              : "Validación independiente L2 pendiente con feature-validator en una sesión distinta.",
    href: null,
    repoPath: validatorOk ? "PROGRESS.md" : null,
    source: "PROGRESS.md / feature_list.json",
  });

  artifacts.push({
    id: "pr",
    phase: "revisar",
    label: "Pull Request",
    required: true,
    status: pr
      ? "ok"
      : remoteConsulted
        ? "pending"
        : localPrNumber
          ? "ok"
          : "unknown",
    detail: pr
      ? `#${pr.number} · ${pr.state}${pr.isDraft ? " (borrador)" : ""}`
      : remoteConsulted
        ? "No se ha encontrado PR para la rama actual."
        : localPrNumber
          ? `PR #${localPrNumber} referenciada localmente; sin verificar en GitHub.`
          : "No consultado: sin gh, --no-gh o sin rama asociada.",
    href: pr?.url ?? null,
    repoPath: null,
    source: "GitHub / PROGRESS.md / feature_list.json",
  });

  artifacts.push({
    id: "review-merge",
    phase: "revisar",
    label: "Revisión humana e integración",
    required: true,
    status: pr
      ? pr.state === "MERGED"
        ? "ok"
        : "pending"
      : remoteConsulted
        ? "pending"
        : "unknown",
    detail: pr
      ? pr.state === "MERGED"
        ? `PR integrada${pr.mergedAt ? ` el ${String(pr.mergedAt).slice(0, 10)}` : ""}.`
        : pr.reviewDecision === "CHANGES_REQUESTED"
          ? "Revisión humana con cambios solicitados."
          : pr.reviewDecision === "APPROVED"
            ? "PR aprobada; pendiente de integración humana."
            : "Revisión humana y merge pendientes; el agente no aprueba ni integra."
      : remoteConsulted
        ? "Sin PR que revisar todavía."
        : "No consultado: sin gh o sin conexión.",
    href: pr?.url ?? null,
    repoPath: null,
    source: "GitHub",
  });

  artifacts.push({
    id: "closure",
    phase: "revisar",
    label: "Cierre y aceptación con evidencia",
    required: true,
    status: feature
      ? feature.status === "accepted"
        ? "ok"
        : "pending"
      : issue
        ? issue.state === "CLOSED" || pr?.state === "MERGED"
          ? "ok"
          : "pending"
        : remoteConsulted && pr?.state === "MERGED"
          ? "ok"
          : "pending",
    detail: feature
      ? feature.status === "accepted"
        ? "Feature en estado accepted con evidencia registrada."
        : `Feature en estado ${feature.status}; la aceptación se registra tras la evidencia y la revisión humana.`
      : issue
        ? issue.state === "CLOSED" || pr?.state === "MERGED"
          ? "Issue cerrado o PR integrada."
          : "Issue abierto y PR sin integrar."
        : "Cierre pendiente de evidencia verificable.",
    href: feature ? null : (issue?.url ?? pr?.url ?? null),
    repoPath: feature ? "feature_list.json" : "PROGRESS.md",
    source: "feature_list.json / GitHub",
  });

  const correctionReasons = [];
  if (pr && pr.state !== "MERGED") {
    if (checks.state === "failure") {
      correctionReasons.push(`CI con ${checks.failure} check(s) fallido(s)`);
    }
    if (pr.mergeStateStatus === "CONFLICTING" || pr.mergeable === "CONFLICTING") {
      correctionReasons.push("conflictos con master");
    }
    if (pr.reviewDecision === "CHANGES_REQUESTED") {
      correctionReasons.push("cambios solicitados en revisión");
    }
  }
  const loops = [
    {
      id: "correccion-pr",
      label: "Bucle de corrección de PR",
      active: correctionReasons.length > 0,
      detail:
        correctionReasons.length > 0
          ? `Activo: ${correctionReasons.join("; ")}. Seguir docs/development/review-and-fix-flow.md.`
          : "Sin incidencias activas de CI, conflictos o cambios solicitados.",
      href: buildFileHref(repoRoot, "docs/development/review-and-fix-flow.md"),
    },
    {
      id: "escalado",
      label: "Escalado de nivel",
      active: false,
      detail:
        "Si aparecen riesgos nuevos, dependencias no previstas o cambios de alcance/ADR, detener la parte afectada y solicitar aprobación del nivel superior.",
      href: buildFileHref(repoRoot, "docs/development/change-planning.md"),
    },
  ];

  const phaseStates = {};
  let currentPhaseId = null;
  let complete = true;
  for (const phase of PHASES) {
    const phaseArtifacts = artifacts.filter((artifact) => artifact.phase === phase.id);
    const requiredArtifacts = phaseArtifacts.filter((artifact) => artifact.required);
    const allOk = requiredArtifacts.every((artifact) =>
      ["ok", "skipped", "optional"].includes(artifact.status),
    );
    if (allOk) {
      phaseStates[phase.id] = "done";
    } else if (currentPhaseId === null) {
      currentPhaseId = phase.id;
      const canBeBlockedByLoop =
        (phase.id === "verificar" || phase.id === "revisar") &&
        correctionReasons.length > 0;
      phaseStates[phase.id] = canBeBlockedByLoop ? "blocked" : "current";
      complete = false;
    } else {
      phaseStates[phase.id] = "pending";
    }
  }
  if (currentPhaseId === null) {
    currentPhaseId = "revisar";
  }

  const phases = PHASES.map((phase) => {
    const phaseArtifacts = artifacts.filter((artifact) => artifact.phase === phase.id);
    return {
      ...phase,
      state: phaseStates[phase.id],
      artifacts: phaseArtifacts,
      pending: phaseArtifacts
        .filter(
          (artifact) =>
            artifact.required &&
            !["ok", "skipped", "optional"].includes(artifact.status),
        )
        .map((artifact) => artifact.label),
    };
  });

  const discrepancies = [];
  if (feature && feature.status === "accepted" && pr && pr.state !== "MERGED") {
    discrepancies.push(
      `feature_list.json marca accepted pero la PR #${pr.number} no consta integrada.`,
    );
  }
  if (
    feature &&
    ["in_progress", "passing"].includes(feature.status) &&
    pr?.state === "MERGED"
  ) {
    discrepancies.push(
      `La PR #${pr.number} está integrada pero la feature sigue en estado ${feature.status}.`,
    );
  }
  if (feature && ["L1", "L2"].includes(level) && !specExists) {
    discrepancies.push(
      `La feature ${feature.id} es ${level} y no se encuentra ${specRelPath}.`,
    );
  }
  if (issue && issue.state === "CLOSED" && feature && feature.status !== "accepted") {
    discrepancies.push(
      `El Issue #${issue.number} está cerrado pero la feature sigue en estado ${feature.status}.`,
    );
  }
  if (behind !== null && behind > 0 && branch !== DEFAULT_BRANCH) {
    discrepancies.push(
      `La rama está ${behind} commit(s) por detrás de origin/master; puede requerir actualización.`,
    );
  }

  let nextStep;
  const currentPhase = currentPhaseId;
  if (currentPhase === "descubrir") {
    nextStep = "Registrar o completar el Issue y proponer el nivel de cambio.";
  } else if (currentPhase === "definir") {
    nextStep =
      level === "L0"
        ? "Registrar resultado esperado, alcance y comprobación en el Issue o la PR."
        : `Completar la feature y ${specRelPath ?? "la especificación"} en docs/specs.`;
  } else if (currentPhase === "autorizar") {
    nextStep = "Solicitar la aprobación humana del alcance antes de implementar.";
  } else if (currentPhase === "construir") {
    nextStep = "Implementar en la rama actual y registrar los cambios.";
  } else if (currentPhase === "verificar") {
    nextStep =
      checks.state === "failure" || correctionReasons.length > 0
        ? "Corregir los fallos de CI y repetir los gates."
        : "Ejecutar tests y gates; completar la validación que exija el nivel.";
  } else if (correctionReasons.length > 0) {
    nextStep =
      "Corregir los fallos de CI o los cambios solicitados y actualizar la PR.";
  } else if (complete) {
    nextStep = "Flujo completado: continuar con la siguiente unidad del backlog.";
  } else if (pr?.state === "MERGED") {
    nextStep =
      "Integración realizada; actualizar PROGRESS.md y accepted en feature_list.json con evidencia.";
  } else {
    nextStep =
      "Abrir o actualizar la PR y solicitar revisión humana; el agente no aprueba ni integra.";
  }

  const references = [
    {
      label: "Planificación y gestión de cambios (L0/L1/L2)",
      repoPath: "docs/development/change-planning.md",
      href: buildFileHref(repoRoot, "docs/development/change-planning.md"),
    },
    {
      label: "Flujo de trabajo mediante GitHub Issues y SDD",
      repoPath: "docs/development/github-issue-workflow.md",
      href: buildFileHref(repoRoot, "docs/development/github-issue-workflow.md"),
    },
    {
      label: "Flujo de revisión y corrección de Pull Requests",
      repoPath: "docs/development/review-and-fix-flow.md",
      href: buildFileHref(repoRoot, "docs/development/review-and-fix-flow.md"),
    },
    {
      label: "Decisiones arquitectónicas (ADR)",
      repoPath: "docs/adr",
      href: buildFileHref(repoRoot, "docs/adr"),
    },
    {
      label: "Backlog de features",
      repoPath: "feature_list.json",
      href: buildFileHref(repoRoot, "feature_list.json"),
    },
    {
      label: "Registro de progreso y sesiones",
      repoPath: "PROGRESS.md",
      href: buildFileHref(repoRoot, "PROGRESS.md"),
    },
  ];
  if (specRelPath && specExists) {
    references.push({
      label: `Especificación de ${feature.id}`,
      repoPath: specRelPath,
      href: buildFileHref(repoRoot, specRelPath),
    });
  }
  if (issue?.url) {
    references.push({
      label: `Issue #${issue.number}`,
      repoPath: null,
      href: issue.url,
    });
  }
  if (pr?.url) {
    references.push({
      label: `Pull Request #${pr.number}`,
      repoPath: null,
      href: pr.url,
    });
  }

  if (ghErrors.length > 0) {
    warnings.push(
      `No se ha podido completar la consulta a GitHub (${ghErrors.join("; ")}). Se muestran solo datos locales y lo remoto queda como desconocido.`,
    );
  }

  const snapshotDate = evidence.now || new Date().toISOString();
  const commitShort = evidence.commitShort || (evidence.commit ? String(evidence.commit).slice(0, 7) : "desconocido");

  return {
    kind: "feature-flow",
    version: 1,
    generatedAt: snapshotDate,
    snapshot: {
      date: snapshotDate.slice(0, 10),
      commit: evidence.commit || null,
      commitShort,
      branch,
      remoteConsulted,
    },
    workUnit: {
      mode: isTask ? "task" : "feature",
      featureId: feature?.id ?? null,
      feature: feature
        ? {
            id: feature.id,
            title: feature.title ?? feature.id,
            area: feature.area ?? null,
            status: feature.status ?? "desconocido",
            depends_on: feature.depends_on ?? [],
          }
        : null,
      issue: issue
        ? {
            number: issue.number,
            title: issue.title ?? "",
            state: issue.state ?? "",
            url: issue.url ?? null,
            labels: issue.labels ?? [],
          }
        : issueNumber
          ? { number: issueNumber, title: "", state: "desconocido", url: null, labels: [] }
          : null,
      pr: pr
        ? {
            number: pr.number,
            title: pr.title ?? "",
            state: pr.state ?? "",
            isDraft: Boolean(pr.isDraft),
            url: pr.url ?? null,
            reviewDecision: pr.reviewDecision ?? "",
            checks,
          }
        : null,
      localPrNumber,
      branch,
      defaultBranch: DEFAULT_BRANCH,
      ahead,
      behind,
      dirtyFiles,
      level,
      levelSource,
      status: feature?.status ?? null,
      ghAvailable: evidence.ghAvailable ?? !evidence.noGh,
      remoteConsulted,
    },
    complete,
    currentPhaseId,
    currentPhaseTitle:
      PHASES.find((phase) => phase.id === currentPhaseId)?.title ?? currentPhaseId,
    nextStep,
    phases,
    artifacts,
    loops,
    discrepancies,
    warnings: [...new Set(warnings)],
    references,
    levelMatrix: LEVEL_MATRIX,
  };
}

function cleanMermaidText(value) {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[<>"&`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function shortBranch(branch) {
  const cleaned = cleanMermaidText(branch);
  return cleaned.length > 26 ? `${cleaned.slice(0, 23)}...` : cleaned;
}

const PHASE_SYMBOL = {
  done: "✓",
  current: "▶",
  pending: "○",
  blocked: "✕",
};

function mermaidPhaseLabel(phase, model) {
  const symbol = PHASE_SYMBOL[phase.state] ?? "○";
  const unit = model.workUnit;
  let detail = "";
  if (phase.id === "descubrir") {
    detail = unit.issue?.number ? `Issue #${unit.issue.number}` : "Sin Issue";
  } else if (phase.id === "definir") {
    detail =
      unit.level === "L0"
        ? "L0 · sin spec"
        : unit.feature
          ? `${unit.level} · spec`
          : `${unit.level} · sin feature`;
  } else if (phase.id === "autorizar") {
    const approval = model.artifacts.find((artifact) => artifact.id === "approval");
    detail = approval?.status === "ok" ? "Aprobado" : "Pendiente";
  } else if (phase.id === "construir") {
    detail = shortBranch(unit.branch);
  } else if (phase.id === "verificar") {
    const ci = model.artifacts.find((artifact) => artifact.id === "ci");
    detail =
      unit.level === "L2"
        ? "Tests + validator"
        : ci?.status === "ok"
          ? "Tests/CI ok"
          : "Tests/gates";
  } else if (phase.id === "revisar") {
    detail = unit.pr?.number ? `PR #${unit.pr.number}` : "PR pendiente";
  }
  return `${symbol} ${phase.number}. ${phase.title}<br/>${cleanMermaidText(detail)}`;
}

function mermaidPhaseClass(phaseState) {
  if (phaseState === "done") {
    return "done";
  }
  if (phaseState === "blocked") {
    return "blocked";
  }
  if (phaseState === "current") {
    return "current";
  }
  return "pending";
}

export function renderMermaid(model) {
  const lines = ["```mermaid", "flowchart LR"];
  const classes = [];
  model.phases.forEach((phase, index) => {
    const id = `P${index + 1}`;
    const label = mermaidPhaseLabel(phase, model);
    lines.push(`  ${id}["${label}"]`);
    classes.push(`  class ${id} ${mermaidPhaseClass(phase.state)}`);
  });
  lines.push(`  ${model.phases.map((_, index) => `P${index + 1}`).join(" --> ")}`);
  lines.push("  classDef done fill:#E6F2EC,stroke:#0B7A4B,color:#064D2F");
  lines.push(
    "  classDef current fill:#FFFFFF,stroke:#0B7A4B,color:#0B1B13,stroke-width:2px",
  );
  lines.push(
    "  classDef pending fill:#F6F8F6,stroke:#8C959F,color:#57606A,stroke-dasharray:4 3",
  );
  lines.push("  classDef blocked fill:#F5E7EA,stroke:#6F1B32,color:#6F1B32");
  lines.push(...classes);
  lines.push("```");

  const pending = model.artifacts
    .filter(
      (artifact) =>
        artifact.required && !["ok", "skipped", "optional"].includes(artifact.status),
    )
    .map((artifact) => artifact.label);
  const evidence = model.artifacts
    .filter((artifact) => artifact.status === "ok" && artifact.required)
    .map((artifact) => artifact.label);
  const summaryLines = [];
  summaryLines.push("<!-- feature-flow:start -->");
  summaryLines.push("### Estado del flujo");
  summaryLines.push("");
  summaryLines.push(...lines);
  summaryLines.push("");
  summaryLines.push(
    `**Fase actual inferida:** ${model.currentPhaseTitle} (${model.workUnit.level} · ${model.artifacts.find((artifact) => artifact.id === "approval")?.status === "ok" ? "alcance autorizado" : "autorización pendiente"}).`,
  );
  summaryLines.push(
    pending.length > 0
      ? `**Pendiente:** ${pending.join(", ")}.`
      : "**Pendiente:** sin artefactos obligatorios pendientes.",
  );
  summaryLines.push(`**Siguiente paso:** ${model.nextStep}`);
  summaryLines.push(
    evidence.length > 0 ? `**Evidencia:** ${evidence.join(", ")}.` : "**Evidencia:** sin evidencia registrada.",
  );
  if (model.workUnit.issue?.number) {
    summaryLines.push(`**Issue:** #${model.workUnit.issue.number}.`);
  }
  if (model.workUnit.featureId) {
    summaryLines.push(`**Feature:** \`${model.workUnit.featureId}\`.`);
  }
  if (model.discrepancies.length > 0) {
    summaryLines.push(`**Discrepancias:** ${model.discrepancies.join(" ")}`);
  }
  summaryLines.push(
    `*Instantánea generada el ${model.snapshot.date} sobre el commit \`${model.snapshot.commitShort}\`; puede no reflejar cambios posteriores. La fuente de verdad son el Issue, \`feature_list.json\`, la especificación y la PR.*`,
  );
  summaryLines.push("<!-- feature-flow:end -->");
  return summaryLines.join("\n");
}

export function renderDashboard(model, templateHtml = null) {
  const template = templateHtml ?? fs.readFileSync(TEMPLATE_PATH, "utf8");
  const safeJson = JSON.stringify(model)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  if (!template.includes("__FEATURE_FLOW_DATA__")) {
    throw new Error("La plantilla del dashboard no contiene el marcador __FEATURE_FLOW_DATA__");
  }
  return template.replace("__FEATURE_FLOW_DATA__", () => safeJson);
}

function runCommand(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    encoding: "utf8",
    timeout: options.timeout ?? 15000,
    windowsHide: true,
    env: { ...process.env, GH_PROMPT_DISABLED: "1", NO_COLOR: "1" },
  });
  if (result.error) {
    return { ok: false, stdout: "", stderr: String(result.error.message ?? result.error) };
  }
  return {
    ok: result.status === 0,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function readLocalEvidence({ repoRoot, run = runCommand }) {
  const warnings = [];
  let featureList = [];
  let featureListError = null;
  const featureListPath = path.join(repoRoot, "feature_list.json");
  try {
    featureList = JSON.parse(fs.readFileSync(featureListPath, "utf8"));
    if (!Array.isArray(featureList)) {
      throw new Error("feature_list.json no contiene un array");
    }
  } catch (error) {
    featureList = [];
    featureListError = error instanceof Error ? error.message : String(error);
    warnings.push(`No se ha podido leer feature_list.json: ${featureListError}`);
  }

  let progressText = "";
  try {
    progressText = fs.readFileSync(path.join(repoRoot, "PROGRESS.md"), "utf8");
  } catch {
    warnings.push("No se ha podido leer PROGRESS.md.");
  }

  const git = (args) => run("git", args, { cwd: repoRoot, timeout: 10000 });
  const branchResult = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  const branch = branchResult.ok ? branchResult.stdout.trim() : "";
  const commitResult = git(["rev-parse", "HEAD"]);
  const commit = commitResult.ok ? commitResult.stdout.trim() : null;
  const shortCommitResult = git(["rev-parse", "--short", "HEAD"]);
  const commitShort = shortCommitResult.ok
    ? shortCommitResult.stdout.trim()
    : commit
      ? commit.slice(0, 7)
      : null;
  let ahead = null;
  let behind = null;
  const compare = git(["rev-list", "--left-right", "--count", `origin/${DEFAULT_BRANCH}...HEAD`]);
  if (compare.ok) {
    const [behindValue, aheadValue] = compare.stdout
      .trim()
      .split(/\s+/)
      .map((value) => Number(value));
    behind = Number.isFinite(behindValue) ? behindValue : null;
    ahead = Number.isFinite(aheadValue) ? aheadValue : null;
  }
  const statusResult = git(["status", "--porcelain"]);
  const dirtyFiles = statusResult.ok
    ? statusResult.stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];

  let adrCount = 0;
  try {
    adrCount = fs
      .readdirSync(path.join(repoRoot, "docs", "adr"))
      .filter((name) => name.endsWith(".md")).length;
  } catch {
    adrCount = 0;
  }

  return {
    repoRoot,
    branch,
    commit,
    commitShort,
    ahead,
    behind,
    dirtyFiles,
    featureList,
    featureListError,
    progressText,
    sessions: parseSessions(progressText),
    adrCount,
    warnings,
    specExists: false,
    specContent: "",
  };
}

function readSpec(repoRoot, featureId) {
  if (!featureId) {
    return { exists: false, content: "" };
  }
  const specPath = path.join(repoRoot, "docs", "specs", `${featureId}.md`);
  try {
    return { exists: true, content: fs.readFileSync(specPath, "utf8") };
  } catch {
    return { exists: false, content: "" };
  }
}

export function collectEvidence(options = {}) {
  const repoRoot = path.resolve(options.repoRoot ?? process.cwd());
  const args = options.args ?? {};
  const run = options.run ?? runCommand;
  const now = options.now ?? new Date().toISOString();
  const local = readLocalEvidence({ repoRoot, run });
  const remoteConsulted = !args.noGh;
  const ghErrors = [];
  const warnings = [...local.warnings];

  let session = findSessionForUnit(local.sessions, {
    branch: local.branch,
    issueNumber: args.issue ?? null,
  });
  let feature = resolveFeature(local.featureList, {
    featureArg: args.feature,
    branch: local.branch,
    session,
    issueNumber: args.issue ?? null,
  });
  if (args.feature && !feature) {
    warnings.push(`No se encuentra la feature ${args.feature} en feature_list.json.`);
  }

  const featureText = feature
    ? [feature.notes ?? "", ...(feature.evidence ?? [])].join("\n")
    : "";
  let issueNumber =
    args.issue ??
    findIssueNumberFromText(featureText) ??
    findIssueNumberFromText(session?.text ?? "") ??
    null;
  let issue = null;
  let pr = null;
  let ghAvailable = !args.noGh;

  if (remoteConsulted) {
    if (local.branch && local.branch !== DEFAULT_BRANCH) {
      const prResult = run(
        "gh",
        [
          "pr",
          "list",
          "--head",
          local.branch,
          "--state",
          "all",
          "--limit",
          "5",
          "--json",
          "number,title,state,isDraft,url,mergedAt,reviewDecision,mergeStateStatus,statusCheckRollup,closingIssuesReferences,body",
        ],
        { cwd: repoRoot, timeout: GH_TIMEOUT_MS },
      );
      if (prResult.ok) {
        try {
          const prs = JSON.parse(prResult.stdout.trim() || "[]");
          if (Array.isArray(prs) && prs.length > 0) {
            const sorted = [...prs].sort((a, b) => {
              if (a.state === "OPEN" && b.state !== "OPEN") return -1;
              if (b.state === "OPEN" && a.state !== "OPEN") return 1;
              return (b.number ?? 0) - (a.number ?? 0);
            });
            pr = sorted[0];
          }
        } catch {
          ghErrors.push("respuesta JSON inválida al consultar la PR");
        }
      } else {
        const reason = (prResult.stderr || "").split(/\r?\n/).find(Boolean) ?? "error desconocido";
        if (/not found|no such file|ENOENT/i.test(reason)) {
          ghAvailable = false;
        }
        ghErrors.push(`PR: ${reason.slice(0, 120)}`);
      }
    }
    if (!issueNumber && Array.isArray(pr?.closingIssuesReferences)) {
      const ref = pr.closingIssuesReferences.find((item) => Number.isInteger(item?.number));
      if (ref) {
        issueNumber = ref.number;
      }
    }
    if (issueNumber) {
      const issueResult = run(
        "gh",
        [
          "issue",
          "view",
          String(issueNumber),
          "--json",
          "number,title,state,body,labels,url,closedAt",
        ],
        { cwd: repoRoot, timeout: GH_TIMEOUT_MS },
      );
      if (issueResult.ok) {
        try {
          const raw = JSON.parse(issueResult.stdout);
          issue = {
            number: raw.number,
            title: raw.title ?? "",
            state: raw.state ?? "",
            body: raw.body ?? "",
            url: raw.url ?? null,
            closedAt: raw.closedAt ?? null,
            labels: Array.isArray(raw.labels)
              ? raw.labels.map((label) => label?.name ?? String(label)).filter(Boolean)
              : [],
          };
        } catch {
          ghErrors.push("respuesta JSON inválida al consultar el Issue");
        }
      } else {
        const reason = (issueResult.stderr || "").split(/\r?\n/).find(Boolean) ?? "error desconocido";
        if (/not found|no such file|ENOENT/i.test(reason)) {
          ghAvailable = false;
        }
        ghErrors.push(`Issue: ${reason.slice(0, 120)}`);
      }
    }
  }

  session = findSessionForUnit(local.sessions, {
    branch: local.branch,
    featureId: feature?.id ?? null,
    issueNumber,
  });
  feature = resolveFeature(local.featureList, {
    featureArg: args.feature,
    branch: local.branch,
    session,
    issueNumber,
  });
  const spec = readSpec(repoRoot, feature?.id ?? null);

  return {
    ...local,
    now,
    feature,
    featureListError: local.featureListError,
    session,
    issueNumber,
    issue,
    pr,
    specExists: spec.exists,
    specContent: spec.content,
    remoteConsulted,
    noGh: Boolean(args.noGh),
    ghAvailable,
    ghErrors,
    levelOverride: args.level,
  };
}

function defaultOutputPath(model) {
  const dir = path.join(os.tmpdir(), "feature-flow");
  fs.mkdirSync(dir, { recursive: true });
  const stamp = model.generatedAt.replace(/[:.]/g, "-");
  const safeId = String(
    model.workUnit.featureId ?? model.workUnit.issue?.number ?? model.workUnit.branch ?? "sesion",
  )
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(0, 60);
  return path.join(dir, `${safeId}-${stamp}.html`);
}

function openInBrowser(filePath) {
  try {
    let command;
    let args;
    if (process.platform === "win32") {
      command = "cmd";
      args = ["/c", "start", "", filePath];
    } else if (process.platform === "darwin") {
      command = "open";
      args = [filePath];
    } else {
      command = "xdg-open";
      args = [filePath];
    }
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.on("error", () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

export function helpText() {
  return [
    "Uso: node .agents/skills/feature-flow/scripts/collect.mjs [opciones]",
    "",
    "Opciones:",
    "  --feature <id>   Feature de feature_list.json que se quiere visualizar",
    "  --issue <n>      Número de Issue para la unidad de trabajo",
    "  --level <L0|L1|L2>  Nivel de cambio explícito",
    "  --pr             Imprime el bloque Markdown + Mermaid reducido para la PR",
    "  --json           Imprime el modelo de evidencia en JSON",
    "  --out <ruta>     Escribe el dashboard HTML en la ruta indicada",
    "  --no-gh          No consulta GitHub con gh (solo lectura local)",
    "  --no-open        No intenta abrir el navegador",
    "  --repo <ruta>    Raíz del repositorio (por defecto, directorio actual)",
    "  --help           Muestra esta ayuda",
  ].join("\n");
}

export function main(argv = process.argv.slice(2), io = console) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    io.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    io.error(helpText());
    return 2;
  }
  if (args.help) {
    io.log(helpText());
    return 0;
  }
  const evidence = collectEvidence({ repoRoot: args.repo, args });
  const model = deriveFlow(evidence);
  if (args.json) {
    io.log(JSON.stringify(model, null, 2));
    return 0;
  }
  if (args.pr) {
    io.log(renderMermaid(model));
    return 0;
  }
  const html = renderDashboard(model);
  const outputPath = args.out
    ? path.resolve(args.out)
    : defaultOutputPath(model);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html, "utf8");
  io.log(`Dashboard feature-flow generado: ${outputPath}`);
  if (!args.noOpen) {
    const opened = openInBrowser(outputPath);
    io.log(
      opened
        ? "Abriendo en el navegador del sistema; si no aparece, abre la ruta anterior."
        : "No se ha podido abrir el navegador automáticamente; abre la ruta anterior manualmente.",
    );
  }
  return 0;
}

const isMain =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  process.exitCode = main();
}

export { artifactStatusLabel, levelRequirement };
