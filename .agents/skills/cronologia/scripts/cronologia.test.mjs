import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  agruparHitos,
  barraDe,
  buildModel,
  diaNumero,
  escapeCell,
  filterModel,
  madridDay,
  main,
  parseArgs,
  parseGitPrs,
  parseSpecAdds,
  rangoDias,
  renderHtml,
  renderMarkdown,
  repoUrlFromRemote,
  specHeader,
  vistaFiltrada,
} from "./cronologia.mjs";

const AREAS = [
  "explorador",
  "gemelo",
  "visor-3d",
  "catalogo",
  "cuaderno",
  "plataforma",
];
const URL_BASE = "https://github.com/o/r";

const at = (day) => `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`;
const feature = (id, extra = {}) => ({
  id,
  title: id,
  status: "accepted",
  depends_on: [],
  ...extra,
});
const issue = (number, areas, extra = {}) => ({
  number,
  title: `Issue ${number}`,
  state: "CLOSED",
  createdAt: at(1),
  closedAt: at(28),
  labels: areas.map((area) => ({ name: `area: ${area}` })),
  ...extra,
});
const pr = (number, title, extra = {}) => ({
  number,
  title,
  headRefName: "rama",
  mergedAt: at(number - 100),
  closingIssuesReferences: [],
  ...extra,
});

function model(data = {}) {
  return buildModel(
    {
      features: [],
      areas: AREAS,
      asignadas: {},
      repoUrl: URL_BASE,
      ref: "origin/master",
      commit: "abcdef1234567890",
      issues: [],
      prs: [],
      prSource: "gh",
      avisos: [],
      ...data,
    },
    new Date("2027-01-02T12:00:00Z"),
  );
}

const work = (m, id) => m.trabajos.find((w) => w.id === id);
const prsOf = (m, id) =>
  work(m, id)
    .hitos.filter((h) => h.tipo)
    .map((h) => h.numero);
const rules = (m, id) =>
  work(m, id)
    .hitos.filter((h) => h.tipo)
    .map((h) => h.asociacion.regla);

test("el Issue de una feature sale de la cabecera, notes y evidence, y solo si es un Issue", () => {
  const m = model({
    features: [
      feature("a", { notes: "Issue #9" }),
      feature("b", { notes: ["Sigue el Issue #2"] }),
      feature("c", { evidence: [{ texto: `${URL_BASE}/issues/3` }] }),
      feature("d", { notes: "Issue #105" }),
      feature("e"),
    ],
    specs: {
      a: `# A\n\n## Feature de origen\n\n- [#1](${URL_BASE}/issues/1)\n\n## Objetivo\n\nissues/9`,
    },
    issues: [1, 2, 3, 9].map((n) => issue(n, ["gemelo"])),
    prs: [pr(105, "docs: x")],
  });
  assert.deepEqual(
    ["a", "b", "c", "d", "e"].map((id) => work(m, id).issue?.numero ?? null),
    [1, 2, 3, null, null],
  );
  assert.equal(work(m, "a").hitos[0].asociacion.tipo, "declarada");
  assert.equal(work(m, "b").hitos[0].asociacion.tipo, "inferida");
  assert.equal(
    specHeader("intro\n## Source Feature\nx\n## Otro\ny"),
    "intro\n## Source Feature\nx",
  );
});

test("componentes: etiquetas del Issue, tabla, lista vacía y aviso fuera de la tabla", () => {
  const m = model({
    features: [
      feature("con-issue", { notes: "Issue #1" }),
      feature("de-tabla"),
      feature("iot"),
      feature("huerfana"),
    ],
    asignadas: { "con-issue": ["cuaderno"], "de-tabla": ["catalogo"], iot: [] },
    issues: [issue(1, ["gemelo"])],
  });
  assert.deepEqual(work(m, "con-issue").componentes, ["gemelo"]);
  assert.deepEqual(work(m, "de-tabla").componentes, ["catalogo"]);
  assert.equal(work(m, "iot").componenteEstado, "sin-componente");
  assert.equal(m.avisos.length, 1);
  assert.match(m.avisos[0], /huerfana/);
  assert.deepEqual(
    filterModel(m, "catalogo").trabajos.map((w) => w.id),
    ["de-tabla"],
  );
});

test("componentes.json recoge las 27 features sin Issue con componentes válidos", () => {
  const file = fileURLToPath(
    new URL("../references/componentes.json", import.meta.url),
  );
  const table = JSON.parse(fs.readFileSync(file, "utf8")).featuresSinIssue;
  assert.equal(Object.keys(table).length, 27);
  assert.ok(
    Object.values(table)
      .flat()
      .every((area) => AREAS.includes(area)),
  );
  assert.deepEqual(table["visor-navegacion-3d"], ["explorador", "gemelo", "visor-3d"]);
  assert.deepEqual(
    [table["seleccionar-feed-iot"], table["instantaneas-iot"]],
    [[], []],
  );
});

test("varias áreas: el trabajo sale en ambas y una vez en la vista completa", () => {
  const m = model({ issues: [issue(1, ["gemelo", "catalogo"])] });
  assert.equal(m.trabajos.length, 1);
  assert.equal(work(m, "issue-1").compartido, true);
  assert.equal(filterModel(m, "gemelo").trabajos.length, 1);
  assert.equal(filterModel(m, "catalogo").trabajos.length, 1);
  assert.equal(filterModel(m, "cuaderno").trabajos.length, 0);
  assert.match(renderMarkdown(m), /trabajo compartido \| gemelo, catalogo/);
});

test("reglas 1 a 6 de asociación de PR, en orden", () => {
  const m = model({
    features: [
      feature("alfa", { notes: "Issue #1. PR #103" }),
      feature("visor"),
      feature("visor-toolbar"),
      feature("citada-1", { notes: "PR #108" }),
      feature("citada-2", { notes: "PR #108" }),
    ],
    issues: [issue(1, ["gemelo"]), issue(2, ["gemelo"]), issue(3, ["cuaderno"])],
    prs: [
      pr(101, "feat: cierra (#2)", {
        closingIssuesReferences: [{ number: 1 }, { number: 3 }],
      }),
      pr(102, "feat: por rama", { headRefName: "feat/2-algo" }),
      pr(103, "docs: citada"),
      pr(104, "feat: por id", { headRefName: "feat/visor-toolbar" }),
      pr(105, "feat(datos): ámbito"),
      pr(106, "feat(visor): ámbito ambiguo"),
      pr(107, "docs: no es un Issue (#105)"),
      pr(108, "docs: citada dos veces"),
      pr(109, "fix: por título (#2, #3)"),
    ],
  });
  assert.deepEqual(prsOf(m, "alfa"), [101, 103]);
  assert.deepEqual(rules(m, "alfa"), [1, 3]);
  assert.deepEqual(prsOf(m, "issue-3"), [101, 109]);
  assert.deepEqual(prsOf(m, "issue-2"), [102, 109]);
  assert.deepEqual(rules(m, "issue-2"), [2, 2]);
  assert.deepEqual(prsOf(m, "visor-toolbar"), [104]);
  assert.deepEqual(rules(m, "visor-toolbar"), [4]);
  assert.deepEqual(prsOf(m, "visor"), []);
  assert.deepEqual(
    m.otrasPr.map((p) => [p.numero, p.componente]),
    [[105, "catalogo"]],
  );
  assert.deepEqual(
    m.sinAsociar.map((p) => p.numero),
    [106, 107, 108],
  );
  assert.deepEqual(m.recuentos, {
    ...m.recuentos,
    prIntegradas: 9,
    enTrabajos: 5,
    cuadra: true,
  });
});

test("Issue compartido: las reglas 3 y 4 deciden o la PR queda en la fila del Issue", () => {
  const m = model({
    features: [
      feature("uno", { notes: "Issue #1. PR #101" }),
      feature("dos", { notes: "Issue #1" }),
    ],
    issues: [issue(1, ["gemelo"])],
    prs: [
      pr(101, "feat: a (#1)"),
      pr(102, "feat: b (#1)", { headRefName: "feat/dos" }),
      pr(103, "feat: c (#1)"),
    ],
  });
  assert.deepEqual(prsOf(m, "uno"), [101]);
  assert.deepEqual(prsOf(m, "dos"), [102]);
  assert.deepEqual(prsOf(m, "issue-1"), [103]);
  assert.deepEqual(work(m, "issue-1").featuresDelIssue, ["uno", "dos"]);
  assert.deepEqual(rules(m, "issue-1"), [2]);
});

test("hitos con fecha y enlace, correcciones y orden cronológico", () => {
  const m = model({
    features: [feature("a", { notes: "Issue #1" }), feature("b")],
    specAdds: { a: { sha: "fff", date: at(2) } },
    issues: [issue(1, ["gemelo"])],
    prs: [
      pr(103, "fix: antes (#1)"),
      pr(104, "feat: base (#1)"),
      pr(105, "fix: después (#1)"),
    ],
  });
  const a = work(m, "a");
  assert.deepEqual(
    a.hitos.map((h) => h.hito),
    [
      "Issue abierto",
      "Especificación",
      "PR integrada",
      "PR integrada",
      "Corrección",
      "Issue cerrado",
    ],
  );
  assert.ok(a.hitos.every((h) => h.fecha && h.enlace && h.asociacion.tipo));
  assert.deepEqual([a.inicio, a.fin], ["2026-12-03", "2026-12-05"]);
  assert.equal(work(m, "b").sinPr, true);
  assert.equal(madridDay("2026-12-31T23:30:00Z"), "2027-01-01");
  assert.equal(madridDay("2027-01-01T00:30:00+02:00"), "2026-12-31");
});

test("relaciones: depende de y lo necesitan, también entre componentes", () => {
  const m = model({
    features: [feature("base"), feature("uso", { depends_on: ["base"] })],
    asignadas: { base: ["plataforma"], uso: ["gemelo"] },
  });
  assert.deepEqual(
    work(m, "uso").dependeDe.map((r) => r.id),
    ["base"],
  );
  assert.deepEqual(
    work(m, "base").loNecesitan.map((r) => r.id),
    ["uso"],
  );
  assert.match(
    renderMarkdown(filterModel(m, "gemelo")),
    /uso \| depende de \| base \(plataforma\)/,
  );
});

test("incoherencia 1: not_started con PR de código", () => {
  const build = (status, title) =>
    model({
      features: [feature("a", { status, notes: "PR #101" })],
      prs: [pr(101, title)],
    }).incoherencias.filter((i) => i.regla === 1).length;
  assert.equal(build("not_started", "feat: x"), 1);
  assert.equal(build("not_started", "fix: x"), 1);
  assert.equal(build("not_started", "docs: x"), 0);
  assert.equal(build("accepted", "feat: x"), 0);
});

test("incoherencia 2: Issue abierto ya resuelto", () => {
  const build = ({ state = "OPEN", statuses = [], closes = false }) =>
    model({
      features: statuses.map((status, i) =>
        feature(`f${i}`, { status, notes: "Issue #1" }),
      ),
      issues: [issue(1, ["gemelo"], { state })],
      prs: closes
        ? [pr(101, "docs: x", { closingIssuesReferences: [{ number: 1 }] })]
        : [],
    }).incoherencias.filter((i) => i.regla === 2).length;
  assert.equal(build({ statuses: ["accepted", "accepted"] }), 1);
  assert.equal(build({ closes: true }), 1);
  assert.equal(build({ statuses: ["accepted", "passing"] }), 0);
  assert.equal(build({}), 0);
  assert.equal(build({ state: "CLOSED", statuses: ["accepted"], closes: true }), 0);
});

test("incoherencia 3: código sin Issue después del primer Issue", () => {
  const build = (extra, notes = "") =>
    model({
      features: [feature("a", { notes: `PR #105 ${notes}` })],
      issues: [issue(1, ["gemelo"], { createdAt: at(3) })],
      prs: [pr(105, "feat: x", extra)],
    }).incoherencias.filter((i) => i.regla === 3).length;
  assert.equal(build({}), 1);
  assert.equal(build({ title: "fix: x" }), 1);
  assert.equal(build({ title: "docs: x" }), 0);
  assert.equal(build({ mergedAt: at(2) }), 0);
  assert.equal(build({ headRefName: "feat/1-x" }), 0);
  assert.equal(build({}, "Issue #1"), 0);
});

test("PR y especificaciones reconstruidas desde Git", () => {
  const log = [
    "\x1ea\x1f2026-12-03T10:00:00+01:00\x1ffeat: x (#269) (#7)\x1f",
    "\x1eb\x1f2026-12-02T10:00:00+01:00\x1fMerge pull request #4 from o/feat/base\x1f\nfeat: base\n",
    "\x1ec\x1f2026-12-01T10:00:00+01:00\x1fdocs: sin número\x1f",
  ].join("");
  assert.deepEqual(
    parseGitPrs(log).map((p) => [p.number, p.title, p.headRefName]),
    [
      [7, "feat: x (#269)", ""],
      [4, "feat: base", "feat/base"],
    ],
  );
  const adds =
    "\x1enew\x1f2026-12-03\n\ndocs/specs/a.md\n\x1eold\x1f2026-12-01\n\ndocs/specs/a.md\n";
  assert.deepEqual(parseSpecAdds(adds), { a: { sha: "old", date: "2026-12-01" } });
});

test("enlaces desde remotos SSH y HTTPS, sin credenciales", () => {
  for (const remote of [
    "https://github.com/o/r.git",
    "https://user:token@github.com/o/r",
    "git@github.com:o/r.git",
    "ssh://git@github.com/o/r.git",
  ]) {
    assert.equal(repoUrlFromRemote(remote), URL_BASE, remote);
  }
  assert.equal(repoUrlFromRemote("C:/repos/r"), null);
  assert.equal(repoUrlFromRemote(""), null);
});

test("el contenido no confiable no rompe la tabla", () => {
  const title = "a | b\r\nc <script>alert(1)</script> [x](javascript:y)";
  const md = renderMarkdown(
    model({
      issues: [issue(1, ["gemelo"], { title })],
      prs: [pr(101, `docs: ${title}`)],
    }),
  );
  assert.ok(!md.includes("<script>"));
  assert.ok(!md.includes("[x]("));
  const rows = md.split("\n").filter((line) => line.includes("alert(1)"));
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => row.startsWith("|") && row.endsWith("|")));
  assert.equal(escapeCell("\\|"), "\\\\\\|");
});

test("argumentos", () => {
  assert.equal(
    parseArgs(["--md", "--no-gh", "--componente", "gemelo"]).componente,
    "gemelo",
  );
  assert.deepEqual([parseArgs([]).md, parseArgs([]).json], [false, false]);
  assert.equal(parseArgs(["--no-open"]).noOpen, true);
  assert.throws(() => parseArgs(["--md", "--json"]), /una sola salida/);
  assert.throws(() => parseArgs(["--otra"]), /no reconocido/);
  assert.throws(() => parseArgs(["--md", "--out"]), /Falta el valor/);
});

function fixtureRepo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cronologia-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, ".github"));
  fs.writeFileSync(
    path.join(root, ".github/labels.json"),
    JSON.stringify({ area: AREAS.map((a) => ({ name: `area: ${a}` })) }),
  );
  fs.writeFileSync(
    path.join(root, "feature_list.json"),
    JSON.stringify([feature("a", { notes: "Issue #1" }), feature("registro-fuentes")]),
  );
  return root;
}

function fakeRun(calls, gh) {
  const ok = (stdout) => ({ ok: true, stdout, stderr: "" });
  return async (command, args) => {
    calls.push([command, ...args]);
    if (command === "gh") {
      return gh(args[0]);
    }
    if (args[0] === "rev-parse") {
      return ok("abcdef1234567890\n");
    }
    if (args[0] === "remote") {
      return ok("git@github.com:o/r.git\n");
    }
    return ok(
      args.includes("--name-only")
        ? ""
        : "\x1ea\x1f2026-12-03T10:00:00Z\x1ffeat(gemelo): x (#1) (#7)\x1f",
    );
  };
}

async function runMain(argv, run, options = {}) {
  let stdout = "";
  let stderr = "";
  const code = await main(
    argv,
    { out: (x) => (stdout += x), err: (x) => (stderr += x) },
    { run, open: () => assert.fail("no debe abrir el navegador"), ...options },
  );
  return { code, stdout, stderr };
}

test("solo ejecuta órdenes de lectura permitidas", async (t) => {
  const root = fixtureRepo(t);
  const before = fs.readdirSync(root, { recursive: true });
  const calls = [];
  const empty = () => ({ ok: true, stdout: "[]", stderr: "" });
  const { code } = await runMain(["--json", "--repo", root], fakeRun(calls, empty));
  assert.equal(code, 0);
  const allowed = [
    "git log",
    "git rev-parse",
    "git remote get-url",
    "gh issue list",
    "gh pr list",
  ];
  for (const call of calls) {
    assert.ok(
      allowed.some((prefix) => `${call.join(" ")} `.startsWith(`${prefix} `)),
      call.join(" "),
    );
  }
  assert.equal(calls.filter(([c]) => c === "gh").length, 2);
  assert.deepEqual(fs.readdirSync(root, { recursive: true }), before);
});

test("sin GitHub hay resultado, avisos y código 0", async (t) => {
  const root = fixtureRepo(t);
  for (const reason of ["spawn gh ENOENT", "HTTP 401", "tiempo agotado"]) {
    const run = fakeRun([], () => ({ ok: false, stdout: "", stderr: reason }));
    const { code, stdout } = await runMain(["--json", "--repo", root], run);
    const m = JSON.parse(stdout);
    assert.equal(code, 0);
    assert.ok(m.avisos.some((a) => a.includes(reason)));
    assert.equal(work(m, "a").componenteEstado, "desconocido");
    assert.deepEqual(work(m, "registro-fuentes").componentes, ["catalogo"]);
    assert.deepEqual(prsOf(m, "a"), [7]);
    assert.equal(m.recuentos.cuadra, true);
  }
  const calls = [];
  const noGh = await runMain(
    ["--md", "--no-gh", "--repo", root],
    fakeRun(calls, assert.fail),
  );
  assert.equal(noGh.code, 0);
  assert.match(noGh.stdout, /componente desconocido/);
  assert.ok(calls.every(([command]) => command === "git"));
});

test("avisa si feature_list.json no coincide con la referencia", async (t) => {
  const root = fixtureRepo(t);
  const base = fakeRun([], () => ({ ok: true, stdout: "[]", stderr: "" }));
  const avisos = async (published) => {
    const run = (command, args) =>
      args.at(-1) === "origin/master:feature_list.json"
        ? { ok: true, stdout: published, stderr: "" }
        : base(command, args);
    const { stdout } = await runMain(["--json", "--repo", root], run);
    return JSON.parse(stdout).avisos.filter((a) => a.includes("no coincide"));
  };
  assert.equal((await avisos("otro\n")).length, 1);
  assert.equal((await avisos("abcdef1234567890\n")).length, 0);
});

test("si falla una sola consulta de gh se usa la otra", async (t) => {
  const root = fixtureRepo(t);
  const run = fakeRun([], (kind) =>
    kind === "issue"
      ? { ok: true, stdout: JSON.stringify([issue(1, ["gemelo"])]), stderr: "" }
      : { ok: false, stdout: "", stderr: "error" },
  );
  const m = JSON.parse((await runMain(["--json", "--repo", root], run)).stdout);
  assert.deepEqual(m.fuentes, { issues: "gh", prs: "git" });
  assert.deepEqual(work(m, "a").componentes, ["gemelo"]);
});

test("componente no válido: error con la lista de valores; --out escribe el archivo", async (t) => {
  const root = fixtureRepo(t);
  const run = fakeRun([], () => ({ ok: true, stdout: "[]", stderr: "" }));
  const bad = await runMain(["--md", "--componente", "otro", "--repo", root], run);
  assert.equal(bad.code, 2);
  assert.match(
    bad.stderr,
    /explorador, gemelo, visor-3d, catalogo, cuaderno, plataforma/,
  );
  const target = path.join(root, "salida", "c.md");
  const done = await runMain(["--md", "--out", target, "--repo", root], run);
  assert.equal(done.code, 0);
  assert.match(fs.readFileSync(target, "utf8"), /^# Cronología/);
});

const datos = (html) => {
  const blocks = [
    ...html.matchAll(
      /<script type="application\/json" id="datos">([\s\S]*?)<\/script>/g,
    ),
  ];
  assert.equal(blocks.length, 1);
  return JSON.parse(blocks[0][1]);
};

test("HTML: datos hostiles íntegros en un solo bloque y código sin alterar", () => {
  const title =
    "</script><script>alert(1)</script> $& $' $` <img src=x onerror=alert(1)> <!-- __CRONOLOGIA_LOGICA__ \u2028\u2029";
  const m = model({ issues: [issue(1, ["gemelo"], { title })] });
  const html = renderHtml(m);
  assert.equal(datos(html).trabajos[0].titulo, title);
  assert.equal(html.match(/<\/script>/g).length, 2);
  assert.ok(!html.includes("<img src=x"));
  assert.ok(!/[\u2028\u2029]/.test(html));
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script));
  assert.match(script, /function filterModel\(/);
  assert.match(script, /function vistaFiltrada\(/);
});

test("HTML: autocontenido, con CSP y sin innerHTML", () => {
  const html = renderHtml(model());
  assert.match(html, /Content-Security-Policy[\s\S]*default-src 'none'/);
  assert.ok(!/<(?:link|img|iframe)\b|\ssrc=|@import|url\(|@font-face/i.test(html));
  assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(html));
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(html));
  assert.deepEqual(
    [...html.matchAll(/https?:\/\/[\w.-]+/g)].map((x) => x[0]),
    ["http://www.w3.org"],
  );
});

test("filtrado, escala, barras y agrupación", () => {
  const m = model({
    features: [
      feature("a", { notes: "Issue #1" }),
      feature("b", { status: "in_progress" }),
    ],
    asignadas: { b: ["gemelo"] },
    issues: [issue(1, ["catalogo"])],
    prs: [pr(103, "feat: x (#1)"), pr(105, "fix: y (#1)")],
  });
  const ids = (c, e) => vistaFiltrada(m, c, e).trabajos.map((w) => w.id);
  assert.deepEqual(ids("", ""), ["a", "b"]);
  assert.deepEqual(ids("gemelo", ""), ["b"]);
  assert.deepEqual(ids("", "in_progress"), ["b"]);
  assert.deepEqual(ids("catalogo", "in_progress"), []);
  assert.deepEqual(
    vistaFiltrada(m, "gemelo", "").otrasPr,
    filterModel(m, "gemelo").otrasPr,
  );

  assert.equal(diaNumero("2027-01-01") - diaNumero("2026-12-31"), 1);
  const range = rangoDias(m.trabajos, "2026-12-30");
  assert.deepEqual(range, {
    primero: diaNumero("2026-12-01"),
    ultimo: diaNumero("2026-12-30"),
  });
  assert.deepEqual(barraDe(work(m, "a"), range.primero), { desde: 2, dias: 3 });
  assert.equal(barraDe(work(m, "b"), range.primero), null);

  const hitos = [1, 1, 2, 2, 2].map((d, i) => ({ fecha: `2026-12-0${d}`, i }));
  assert.deepEqual(
    agruparHitos(hitos).map((g) => [g.hitos.length, g.agrupado]),
    [
      [2, false],
      [3, true],
    ],
  );
});

test("sin --md ni --json: HTML completo, --out, --no-open y apertura", async (t) => {
  const root = fixtureRepo(t);
  const run = fakeRun([], () => ({ ok: true, stdout: "[]", stderr: "" }));
  const opened = [];
  const open = (file) => opened.push(file);
  const target = path.join(root, "salida", "c.html");
  const argv = ["--componente", "catalogo", "--out", target, "--repo", root];

  const silent = await runMain([...argv, "--no-open"], run, { open });
  assert.equal(silent.code, 0);
  assert.ok(silent.stdout.includes(target));
  assert.deepEqual(opened, []);
  const m = datos(fs.readFileSync(target, "utf8"));
  assert.equal(m.seleccionInicial, "catalogo");
  assert.equal(m.componente, null);
  assert.equal(m.trabajos.length, 2);

  await runMain(argv, run, { open });
  assert.deepEqual(opened, [target]);

  const temp = await runMain(["--repo", root], run, {
    open,
    now: new Date("2027-01-02T12:00:00Z"),
  });
  const file = opened.at(-1);
  t.after(() => fs.rmSync(file, { force: true }));
  assert.equal(temp.code, 0);
  assert.equal(path.dirname(file), path.join(os.tmpdir(), "cronologia"));
  assert.ok(temp.stdout.includes(file));
});
