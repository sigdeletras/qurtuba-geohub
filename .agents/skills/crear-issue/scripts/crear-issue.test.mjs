import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  auditar,
  crear,
  etiquetasDeIssueNuevo,
  incumplimientos,
  leerArgumentos,
  taxonomia,
} from "./crear-issue.mjs";

const raiz = new URL("../../../../", import.meta.url);
const leer = (ruta) => fs.readFileSync(new URL(ruta, raiz), "utf8");
const cuerpo = fileURLToPath(import.meta.url);
const todas = Object.values(taxonomia)
  .flat()
  .map((e) => e.name);

function ghFalso(etiquetasGuardadas) {
  const llamadas = [];
  const gh = (args) => {
    llamadas.push(args);
    if (args[1] === "create") return "https://example.test/issues/1\n";
    return JSON.stringify({ labels: etiquetasGuardadas.map((name) => ({ name })) });
  };
  return { gh, llamadas };
}

test("la taxonomía es válida para GitHub y no repite nombres", () => {
  assert.equal(new Set(todas).size, todas.length);
  for (const [familia, etiquetas] of Object.entries(taxonomia)) {
    for (const { name, color, description } of etiquetas) {
      assert.ok(name.startsWith(`${familia}: `), name);
      assert.match(color, /^[0-9a-f]{6}$/);
      assert.ok(description.length > 0 && description.length <= 100, name);
    }
  }
});

test("un Issue claro recibe tipo, áreas y temas, sin estado ni prioridad", () => {
  assert.deepEqual(
    etiquetasDeIssueNuevo({ type: ["bug"], area: ["gemelo", "explorador"], topic: ["ux"] }),
    ["type: bug", "area: gemelo", "area: explorador", "topic: ux"],
  );
});

test("sin área, o con duda declarada, queda pendiente de triage", () => {
  assert.deepEqual(etiquetasDeIssueNuevo({ type: ["idea"] }), [
    "type: idea",
    "status: needs-triage",
  ]);
  assert.ok(
    etiquetasDeIssueNuevo({ type: ["idea"], area: ["gemelo"], needsTriage: true }).includes(
      "status: needs-triage",
    ),
  );
});

test("rechaza cero o varios tipos y valores desconocidos", () => {
  assert.throws(() => etiquetasDeIssueNuevo({ area: ["gemelo"] }), /exactamente una/);
  assert.throws(
    () => etiquetasDeIssueNuevo({ type: ["bug", "feature"], area: ["gemelo"] }),
    /exactamente una/,
  );
  assert.throws(() => etiquetasDeIssueNuevo({ type: ["bug"], area: ["visor"] }), /taxonomía/);
});

test("no hay forma de pedir aprobación, otros estados ni prioridad", () => {
  for (const opcion of ["--status", "--priority", "--label"]) {
    assert.throws(() => leerArgumentos([opcion, "approved-for-implementation"]));
  }
  for (const familia of ["type", "area", "topic"]) {
    const base = { type: ["bug"], area: ["gemelo"] };
    for (const valor of ["status: approved-for-implementation", "priority: high"]) {
      assert.throws(() => etiquetasDeIssueNuevo({ ...base, [familia]: [valor] }));
    }
  }
});

test("las etiquetas viajan en la misma llamada que crea el Issue", () => {
  const { gh, llamadas } = ghFalso(["type: bug", "area: gemelo"]);
  const opciones = { title: "Prueba", "body-file": cuerpo, type: ["bug"], area: ["gemelo"] };
  crear(opciones, gh);
  assert.deepEqual(llamadas[0].slice(0, 2), ["issue", "create"]);
  assert.ok(llamadas[0].includes("--label=type: bug"));
  assert.ok(llamadas[0].includes("--label=area: gemelo"));
  assert.ok(llamadas.every((args) => args[1] !== "edit"));
});

test("avisa si GitHub no guardó las etiquetas", () => {
  const { gh } = ghFalso([]);
  const opciones = { title: "Prueba", "body-file": cuerpo, type: ["bug"], area: ["gemelo"] };
  assert.throws(() => crear(opciones, gh), /no lo repitas/);
});

test("el simulacro y los datos no válidos no llaman a GitHub", () => {
  const gh = () => assert.fail("no debe llamar a gh");
  const opciones = { title: "Prueba", "body-file": cuerpo, type: ["bug"], area: ["gemelo"] };
  assert.deepEqual(crear({ ...opciones, "dry-run": true }, gh).etiquetas, [
    "type: bug",
    "area: gemelo",
  ]);
  assert.throws(() => crear({ ...opciones, type: [] }, gh));
  assert.throws(() => crear({ ...opciones, title: " " }, gh), /--title/);
  assert.throws(() => crear({ ...opciones, "body-file": "no-existe.md" }, gh), /--body-file/);
});

test("la auditoría detecta Issues y etiquetas que faltan", () => {
  const gh = (args) =>
    args[0] === "label"
      ? JSON.stringify(todas.slice(1).map((name) => ({ name })))
      : JSON.stringify([
          { number: 1, labels: [{ name: "type: bug" }, { name: "area: gemelo" }] },
          { number: 2, labels: [{ name: "bug" }] },
        ]);
  const informe = auditar(gh);
  assert.deepEqual(informe.etiquetasAusentes, [todas[0]]);
  assert.deepEqual(
    informe.incumplen.map((i) => i.number),
    [2],
  );
});

test("los formularios asignan un tipo y needs-triage, y nada más", () => {
  const formularios = fs
    .readdirSync(new URL(".github/ISSUE_TEMPLATE/", raiz))
    .filter((f) => f !== "config.yml");
  for (const formulario of formularios) {
    const linea = leer(`.github/ISSUE_TEMPLATE/${formulario}`).match(/^labels: (\[.*\])$/m);
    assert.ok(linea, formulario);
    const etiquetas = JSON.parse(linea[1]);
    assert.deepEqual(incumplimientos(etiquetas), [], formulario);
    assert.equal(etiquetas.length, 2, formulario);
    assert.ok(etiquetas.includes("status: needs-triage"), formulario);
  }
});

test("la documentación solo nombra etiquetas de la taxonomía", () => {
  for (const ruta of [
    "AGENTS.md",
    "docs/development/issue-labels.md",
    "docs/development/github-issue-workflow.md",
    "docs/development/autonomous-mode.md",
    ".agents/skills/crear-issue/SKILL.md",
    ".agents/skills/factoria/SKILL.md",
  ]) {
    for (const [, nombre] of leer(ruta).matchAll(/`((?:area|type|topic|status|priority): [^`]+)`/g)) {
      assert.ok(todas.includes(nombre), `${ruta}: ${nombre}`);
    }
  }
});
