import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  collectEvidence,
  deriveFlow,
  parseArgs,
  parseSessions,
  renderDashboard,
  renderMermaid,
} from "./collect.mjs";

const NOW = "2026-12-15T10:00:00.000Z";

function baseEvidence(overrides = {}) {
  return {
    repoRoot: "/repo",
    branch: "feat/ejemplo",
    commit: "abcdef1234567890",
    commitShort: "abcdef1",
    ahead: 2,
    behind: 0,
    dirtyFiles: [],
    featureList: [],
    sessions: [],
    progressText: "",
    adrCount: 5,
    now: NOW,
    remoteConsulted: true,
    ghErrors: [],
    warnings: [],
    ...overrides,
  };
}

function l1Fixture(overrides = {}) {
  const feature = {
    id: "ejemplo",
    area: "desarrollo",
    title: "Feature de ejemplo",
    depends_on: ["bootstrap-tecnico"],
    status: "passing",
    evidence: [],
    notes: "Issue #10. Nivel L1.",
  };
  return baseEvidence({
    featureList: [feature],
    feature,
    featureId: "ejemplo",
    issueNumber: 10,
    issue: {
      number: 10,
      title: "Feature de ejemplo",
      state: "OPEN",
      body: "Alcance aprobado por el mantenedor.",
      labels: ["enhancement"],
      url: "https://example.test/issues/10",
    },
    pr: {
      number: 11,
      title: "feat: ejemplo",
      state: "OPEN",
      isDraft: false,
      url: "https://example.test/pull/11",
      reviewDecision: "",
      mergeStateStatus: "CLEAN",
      statusCheckRollup: [{ conclusion: "FAILURE", status: "COMPLETED" }],
      body: "Nivel L1.",
    },
    session: {
      number: 90,
      text: "Rama: `feat/ejemplo`. Issue #10. Nivel L1. npm run check en verde. Aprobación humana del alcance.",
    },
    specExists: true,
    specContent: "# Spec",
    ...overrides,
  });
}

test("parseArgs interpreta opciones y rechaza valores inválidos", () => {
  const args = parseArgs([
    "--feature",
    "feature-flow",
    "--issue",
    "140",
    "--level",
    "l1",
    "--pr",
    "--no-gh",
    "--no-open",
  ]);
  assert.equal(args.feature, "feature-flow");
  assert.equal(args.issue, 140);
  assert.equal(args.level, "L1");
  assert.equal(args.pr, true);
  assert.equal(args.noGh, true);
  assert.equal(args.noOpen, true);
  assert.equal(args.json, false);
  assert.throws(() => parseArgs(["--level", "L3"]), /L0, L1 o L2/);
  assert.throws(() => parseArgs(["--issue", "abc"]), /número positivo/);
  assert.throws(() => parseArgs(["--desconocida"]), /no reconocido/);
});

test("parseSessions extrae sesiones por número", () => {
  const sessions = parseSessions(
    "# Registro\n\n### Sesión 078\n\n- Rama: `feat/a`\n\n### Sesión 077\n\n- Rama: `fix/b`\n\n## Otra sección\n",
  );
  assert.equal(sessions.length, 2);
  assert.equal(sessions[0].number, 78);
  assert.match(sessions[0].text, /feat\/a/);
  assert.equal(sessions[1].number, 77);
});

test("L1 con PR abierta y CI en rojo queda bloqueada en Verificar con bucle de corrección", () => {
  const model = deriveFlow(l1Fixture());
  assert.equal(model.workUnit.featureId, "ejemplo");
  assert.equal(model.workUnit.level, "L1");
  assert.equal(model.currentPhaseId, "verificar");
  assert.equal(model.complete, false);
  const verificar = model.phases.find((phase) => phase.id === "verificar");
  assert.equal(verificar.state, "blocked");
  const revisar = model.phases.find((phase) => phase.id === "revisar");
  assert.equal(revisar.state, "pending");
  const loop = model.loops.find((item) => item.id === "correccion-pr");
  assert.equal(loop.active, true);
  const tests = model.artifacts.find((artifact) => artifact.id === "tests");
  assert.equal(tests.status, "missing");
  assert.match(model.nextStep, /Corregir/);
  const approval = model.artifacts.find((artifact) => artifact.id === "approval");
  assert.equal(approval.status, "ok");
});

test("L0 sin feature y sin gh degrada a datos locales y marca lo remoto como desconocido", () => {
  const evidence = baseEvidence({
    branch: "fix/ajuste",
    ahead: 1,
    remoteConsulted: false,
    noGh: true,
    featureList: [],
    feature: null,
    issueNumber: 12,
    issue: null,
    pr: null,
    session: {
      number: 91,
      text: "Rama: `fix/ajuste`, creada desde `origin/master`. Issue #12. Nivel L0. `npm run check` en verde. Alcance aprobado por el mantenedor.",
    },
  });
  const model = deriveFlow(evidence);
  assert.equal(model.workUnit.mode, "task");
  assert.equal(model.workUnit.level, "L0");
  const featureArtifact = model.artifacts.find((artifact) => artifact.id === "feature");
  assert.equal(featureArtifact.status, "skipped");
  const validator = model.artifacts.find((artifact) => artifact.id === "validator");
  assert.equal(validator.status, "skipped");
  const spec = model.artifacts.find((artifact) => artifact.id === "spec");
  assert.equal(spec.status, "skipped");
  const ci = model.artifacts.find((artifact) => artifact.id === "ci");
  assert.equal(ci.status, "unknown");
  const tests = model.artifacts.find((artifact) => artifact.id === "tests");
  assert.equal(tests.status, "ok");
  assert.equal(model.currentPhaseId, "verificar");
  const label = model.artifacts.find((artifact) => artifact.id === "issue");
  assert.match(label.detail, /detectado localmente/);
});

test("L2 aceptada con PR integrada completa el flujo sin discrepancias", () => {
  const feature = {
    id: "ejemplo",
    area: "datos",
    title: "Feature L2 de ejemplo",
    depends_on: ["bootstrap-tecnico"],
    status: "accepted",
    evidence: ["Validación independiente L2 aceptada por el mantenedor."],
    notes: "Issue #20. Nivel L2.",
  };
  const evidence = baseEvidence({
    branch: "feat/ejemplo",
    ahead: 0,
    behind: 0,
    featureList: [feature],
    feature,
    issueNumber: 20,
    issue: {
      number: 20,
      title: "Feature L2",
      state: "CLOSED",
      body: "Alcance aprobado por el mantenedor.",
      labels: [],
      url: "https://example.test/issues/20",
    },
    pr: {
      number: 21,
      title: "feat: ejemplo L2",
      state: "MERGED",
      isDraft: false,
      mergedAt: "2026-12-14T10:00:00Z",
      url: "https://example.test/pull/21",
      reviewDecision: "APPROVED",
      mergeStateStatus: "CLEAN",
      statusCheckRollup: [{ conclusion: "SUCCESS", status: "COMPLETED" }],
      body: "Nivel L2.",
    },
    session: {
      number: 92,
      text: "Rama: `feat/ejemplo`. Issue #20. Nivel L2. Validación independiente L2 aceptada.",
    },
    specExists: true,
    specContent: "# Spec L2",
  });
  const model = deriveFlow(evidence);
  assert.equal(model.workUnit.level, "L2");
  assert.equal(model.complete, true);
  assert.equal(model.discrepancies.length, 0);
  for (const phase of model.phases) {
    assert.equal(phase.state, "done", `La fase ${phase.id} debe estar completada`);
  }
  const validator = model.artifacts.find((artifact) => artifact.id === "validator");
  assert.equal(validator.status, "ok");
  assert.equal(validator.required, true);
  assert.match(model.nextStep, /Flujo completado/);
});

test("detecta discrepancias entre backlog, Issue y PR", () => {
  const evidence = l1Fixture();
  evidence.pr.state = "MERGED";
  evidence.pr.mergedAt = "2026-12-14T10:00:00Z";
  evidence.issue.state = "CLOSED";
  const model = deriveFlow(evidence);
  assert.equal(model.discrepancies.length, 2);
  assert.ok(
    model.discrepancies.some((item) =>
      item.includes("PR #11 está integrada pero la feature sigue en estado passing"),
    ),
  );
  assert.ok(
    model.discrepancies.some((item) =>
      item.includes("Issue #10 está cerrado pero la feature sigue en estado passing"),
    ),
  );
});

test("renderMermaid genera bloque con marcadores y sanea textos", () => {
  const model = deriveFlow(
    l1Fixture({
      branch: 'feat/peligro"<>&`',
      pr: {
        ...l1Fixture().pr,
        number: 11,
        state: "OPEN",
        statusCheckRollup: [{ conclusion: "SUCCESS", status: "COMPLETED" }],
      },
    }),
  );
  const block = renderMermaid(model);
  assert.match(block, /^<!-- feature-flow:start -->/);
  assert.match(block, /<!-- feature-flow:end -->$/);
  assert.match(block, /```mermaid\nflowchart LR/);
  assert.match(block, /classDef done/);
  assert.match(block, /\*\*Fase actual inferida:\*\* Revisar/);
  assert.match(block, /Instantánea generada el 2026-12-15 sobre el commit `abcdef1`/);
  assert.equal(block.split("<!-- feature-flow:start -->").length - 1, 1);
  assert.equal(block.split("<!-- feature-flow:end -->").length - 1, 1);
  assert.match(block, /P4\["✓ 4\. Construir<br\/>feat\/peligro"\]/);
  assert.doesNotMatch(block, /<script/i);
});

test("renderDashboard inyecta datos escapados y usa la plantilla sin CDN", () => {
  const model = deriveFlow(
    l1Fixture({
      feature: {
        ...l1Fixture().feature,
        title: "</script><script>alert(1)</script>",
      },
    }),
  );
  const template =
    '<!doctype html><script id="feature-flow-data" type="application/json">__FEATURE_FLOW_DATA__</script>';
  const html = renderDashboard(model, template);
  assert.ok(html.includes("\\u003c/script\\u003e\\u003cscript\\u003ealert(1)"));
  assert.equal(html.includes("</script><script>alert(1)</script>"), false);
  assert.equal(html.includes("__FEATURE_FLOW_DATA__"), false);
  assert.throws(() => renderDashboard(model, "<html></html>"), /marcador/);

  const realHtml = renderDashboard(model);
  assert.equal(realHtml.includes("<script src="), false);
  assert.equal(/cdn\.|unpkg|jsdelivr/i.test(realHtml), false);
  assert.match(realHtml, /role="tablist"/);
  assert.match(realHtml, /aria-current/);
  assert.match(realHtml, /prefers-reduced-motion/);
});

test("collectEvidence usa fixture local sin gh y resuelve la feature desde la rama", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "feature-flow-test-"));
  try {
    fs.writeFileSync(
      path.join(tmp, "feature_list.json"),
      JSON.stringify([
        {
          id: "demo-local",
          area: "desarrollo",
          title: "Demo local",
          depends_on: [],
          status: "in_progress",
          evidence: [],
          notes: "Issue #33. Nivel L1.",
        },
      ]),
      "utf8",
    );
    fs.mkdirSync(path.join(tmp, "docs", "specs"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "docs", "specs", "demo-local.md"), "# Demo", "utf8");
    fs.writeFileSync(
      path.join(tmp, "PROGRESS.md"),
      "# Registro\n\n### Sesión 099\n\n- Rama: `feat/demo-local`. Nivel L1. `npm run check` en verde. Alcance aprobado por el mantenedor.\n",
      "utf8",
    );
    const fakeRun = (command, args) => {
      if (command === "git" && args[0] === "rev-parse" && args[1] === "--abbrev-ref") {
        return { ok: true, stdout: "feat/demo-local\n", stderr: "" };
      }
      if (command === "git" && args[0] === "rev-parse" && args[1] === "HEAD") {
        return { ok: true, stdout: "1234567890abcdef\n", stderr: "" };
      }
      if (command === "git" && args[0] === "rev-parse" && args[1] === "--short") {
        return { ok: true, stdout: "1234567\n", stderr: "" };
      }
      if (command === "git" && args[0] === "rev-list") {
        return { ok: true, stdout: "0\t3\n", stderr: "" };
      }
      if (command === "git" && args[0] === "status") {
        return { ok: true, stdout: "", stderr: "" };
      }
      return { ok: false, stdout: "", stderr: "no debería llamarse" };
    };
    const evidence = collectEvidence({
      repoRoot: tmp,
      args: { noGh: true },
      run: fakeRun,
      now: NOW,
    });
    const model = deriveFlow(evidence);
    assert.equal(model.workUnit.featureId, "demo-local");
    assert.equal(model.workUnit.level, "L1");
    assert.equal(model.workUnit.branch, "feat/demo-local");
    assert.equal(model.workUnit.ahead, 3);
    assert.equal(model.workUnit.remoteConsulted, false);
    assert.equal(model.artifacts.find((artifact) => artifact.id === "spec").status, "ok");
    assert.equal(model.artifacts.find((artifact) => artifact.id === "pr").status, "unknown");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
