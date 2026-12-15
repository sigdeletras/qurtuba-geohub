# Feature Implementation Spec: Visualizar el estado del flujo de una feature desde la sesión

## Source Feature

- `id`: `feature-flow`
- `area`: `desarrollo`
- `depends_on`: `bootstrap-tecnico`
- `status`: `accepted`
- `source`: `feature_list.json`
- `issue`: https://github.com/sigdeletras/qurtuba-geohub/issues/140
- `accepted`: 2026-12-15, a petición del mantenedor, tras la integración de la PR #143 (merge `c638c9b`), el cierre del Issue #140 y la verificación con CI en verde y `feature-flow` sin discrepancias. Cierre documental integrado mediante la PR #146 (merge `0a2b573`, 2026-12-15).

## Goal

Ofrecer una skill de repositorio, `feature-flow`, que al invocarse durante una sesión derive la fase del flujo de desarrollo de la unidad de trabajo actual y la muestre en un dashboard HTML autocontenido e interactivo. La misma skill dispone de un modo compacto `feature-flow --pr` que genera un bloque Markdown + Mermaid para la descripción de la Pull Request.

La skill es de solo lectura sobre el repositorio y sobre GitHub, funciona sin red en modo degradado y no introduce estados nuevos ni fuentes de verdad paralelas: presenta la fase como inferida a partir de evidencia enlazada.

## Non-Goals

- Automatizar GitHub Actions, etiquetas o lanzamiento de agentes.
- Escribir en GitHub o modificar el repositorio desde el colector.
- Sustituir `feature_list.json`, el Issue, la spec, `PROGRESS.md` o la PR como fuentes de verdad.
- Añadir servidor local, base de datos, dependencias npm o archivos al bundle público `dist/`.
- Editar automáticamente la descripción de la PR: el bloque generado se entrega al agente para que lo inserte o actualice.

## Job Story

Cuando estoy trabajando en una rama o feature durante una sesión, quiero ver de un vistazo en qué fase del flujo está, qué artefactos y puertas humanas tiene cubiertos o pendientes y qué siguiente paso corresponde, para no reconstruir el estado entre Issue, backlog, spec, rama, PR y CI.

## Users And Permissions

- Mantenedor: invoca la skill y consulta el dashboard o el bloque Mermaid; conserva la aprobación humana de alcance, validación y merge.
- Agente: ejecuta el colector en solo lectura y presenta el resultado; no aprueba, no integra y no cambia estados del backlog.
- El contenido de Issues, PR y ficheros de sesión se trata como entrada no confiable: se escapa al renderizar y nunca se ejecuta.

## Acceptance Scenarios

### Scenario 1: Dashboard interactivo de la rama actual

Given una sesión en una rama de trabajo con o sin feature en `feature_list.json`
When se invoca `node .agents/skills/feature-flow/scripts/collect.mjs --no-open --json`
Then se obtiene un JSON con la unidad detectada, la fase inferida, el nivel, las fases, artefactos, bucles, discrepancias y referencias, y al ejecutar sin `--no-open` se genera un HTML autocontenido en la carpeta temporal con enlaces a la evidencia.

### Scenario 2: Feature L1 con spec y PR abierta

Given una feature L1 con entrada en `feature_list.json`, spec en `docs/specs/`, rama con commits y PR abierta
When se deriva el flujo
Then las fases previas se muestran completadas, la fase actual es `revisar`, la PR y sus checks aparecen como evidencia y se listan los artefactos pendientes de revisión humana.

### Scenario 3: Tarea L0 sin feature y sin `gh`

Given una rama sin entrada en `feature_list.json`, un Issue deducible del contexto local y `--no-gh`
When se deriva el flujo
Then el nivel es L0, los artefactos no aplicables (spec, feature, validación independiente) se marcan como omitidos y lo no consultado aparece como desconocido, sin errores.

### Scenario 4: Bloque compacto para PR

Given una unidad de trabajo con evidencia suficiente
When se ejecuta `collect.mjs --pr`
Then se obtiene un bloque entre `<!-- feature-flow:start -->` y `<!-- feature-flow:end -->` con un diagrama Mermaid reducido, una alternativa textual con siguiente puerta y evidencia, y una nota de instantánea con commit y fecha; los caracteres especiales de ramas o identificadores no rompen la sintaxis Mermaid.

### Scenario 5: Fallo de `gh` o de red

Given un entorno sin `gh`, sin autenticación o con error de red
When se ejecuta la recolección
Then la skill continúa con los datos locales, registra el motivo en avisos y marca las fuentes remotas como desconocidas.

## Repository Research

### Files Inspected

- `AGENTS.md` — reglas de proceso, calidad y artefactos obligatorios.
- `docs/development/change-planning.md` — niveles L0/L1/L2 y clasificación.
- `docs/development/github-issue-workflow.md` — flujo operativo de 7 pasos, etiquetas y responsabilidades.
- `docs/development/review-and-fix-flow.md` — bucle de corrección de PR y hooks.
- `docs/specs/` — formato y estilo de especificaciones existentes.
- `feature_list.json` — 49 features, estados y áreas; feature nueva al final.
- `PROGRESS.md` — formato de estado actual y sesiones.
- `src/como-se-construye.ts` y `src/style.css` — flujo visual de seis etapas y tokens de identidad.
- `DESIGN.md` — paleta papel/niebla/tinta, verde de señal y burdeos de dominio.
- `.github/ISSUE_TEMPLATE/*.yml` — formularios de Issue.
- `.pre-commit-config.yaml`, `package.json`, `eslint.config.js`, `init.sh` — gates y runtimes.
- `.agents/skills/feature-spec/SKILL.md` y `references/spec-template.md` — convención de skills y specs.
- `.claude/skills` — junction hacia `.agents/skills`.

### Existing Patterns To Follow

- Skills en `.agents/skills/<id>/` con `SKILL.md` y recursos de apoyo; `.claude/skills` es un junction al mismo directorio.
- Node.js 24 con ESM y sin dependencias para scripts (`scripts/cuaderno.mjs`).
- Verificación estándar: `npm run check`, `npm run build` y `./init.sh`; Vitest para pruebas frontend y Node test runner disponible sin dependencias.
- Identidad visual: papel `#FFFFFF`, niebla `#F6F8F6`, tinta `#0B1B13`, verde de señal `#0B7A4B`, burdeos de dominio `#6F1B32`; sin CDN ni fuentes externas.
- Arquitectura estática: sin servidor, base de datos ni servicios propios.

### Current Gaps

- No existe una vista unificada del estado del flujo; la información está repartida entre artefactos.
- Las etiquetas `status:` documentadas son una convención no creada en el repositorio; la inferencia no debe depender de ellas.
- Las sesiones de `PROGRESS.md` no siguen un orden estricto; la sesión más reciente se localiza por número máximo.

## Technical Approach

La skill se compone de:

1. `scripts/collect.mjs`: módulo ESM sin dependencias con funciones puras exportadas (`deriveFlow`, `renderMermaid`, `renderDashboard`, `parseArgs`) y CLI. Recoge evidencia con `fs` y comandos git/gh de solo lectura con timeout; `--no-gh` desactiva la consulta remota; `--json` imprime el modelo; `--pr` imprime el bloque Mermaid; el modo por defecto escribe el HTML temporal y lo abre salvo `--no-open`.
2. `assets/dashboard.html`: plantilla autocontenida con marcador de datos JSON incrustado de forma segura (`<` escapado como `\u003c`), CSS con tokens de `DESIGN.md`, JS y SVG en línea, sin CDN ni `fetch`. Incluye stepper de seis fases con subpasos, estados diferenciados por color, icono y texto, panel de detalle accesible por teclado, pestañas de flujo/artefactos/referencias, selector de nivel y tabla alternativa.
3. `references/flow-model.md`: modelo de fases, artefactos por nivel, señales de evidencia y bucles, enlazando las guías normativas sin duplicar su contenido.
4. `SKILL.md`: orquestación fina, resolución de unidad, modos de salida, apertura en el entorno (vista previa si existe o navegador del sistema) y reglas de seguridad.

La derivación separa dimensión de nivel (L0/L1/L2), estado en `feature_list.json` y fase inferida. Cada artefacto tiene estado `ok`, `pending`, `missing`, `skipped`, `optional` o `unknown` y evidencia enlazada. La fase actual es la última con evidencia suficiente; los bucles de corrección de PR y escalado se muestran como avisos.

## Expected File Changes

- `.agents/skills/feature-flow/SKILL.md` — crear; instrucciones de invocación y modos.
- `.agents/skills/feature-flow/references/flow-model.md` — crear; modelo de fases y artefactos por nivel.
- `.agents/skills/feature-flow/scripts/collect.mjs` — crear; colector, derivación y renderizadores.
- `.agents/skills/feature-flow/scripts/collect.test.mjs` — crear; pruebas con `node:test`.
- `.agents/skills/feature-flow/assets/dashboard.html` — crear; plantilla interactiva autocontenida.
- `package.json` — modificar; encadenar las pruebas de la skill en `npm test`.
- `docs/specs/feature-flow.md` — crear; esta especificación.
- `docs/development/github-issue-workflow.md` — modificar; documentar la skill y el bloque de estado en la PR.
- `feature_list.json` — modificar; alta de la feature y evidencia de verificación.
- `PROGRESS.md` — modificar; sesión y estado verificable de la feature.

## Visual Design Impact

- UI involved: sí (dashboard HTML local, no forma parte del sitio público).
- Design source: `DESIGN.md` y `src/como-se-construye.ts`.
- Screens or states affected: stepper de seis fases, estados completado/actual/pendiente/omitido/bloqueado/desconocido, detalle de fase, matriz de artefactos, avisos y pestañas.
- New design artifact required: no; se reutilizan tokens y motivo editorial sin añadir dependencias.
- Requisitos: foco visible, navegación por teclado, `aria-current`, contraste, símbolos además de color, `prefers-reduced-motion`, responsive desde 320 px y tabla alternativa.

## Durable Documentation Impact

- `ARCHITECTURE.md`: not needed — no cambia la arquitectura estática ni introduce runtime de producto.
- `CONSTRAINTS.md`: not needed — no añade reglas MUST/MUST NOT nuevas; las existentes se respetan.
- `AGENTS.md`: not needed — no cambia el arranque ni las reglas operativas globales.
- `docs/development/github-issue-workflow.md`: update — añadir la skill y el uso recomendado del bloque de estado en la PR.
- `docs/specs/feature-flow.md`: create — contrato de la feature.

## Implementation Plan

1. Crear el colector con detección de unidad, fuentes locales/`gh`, derivación de nivel y fases, discrepancias y renderizado Mermaid/JSON.
2. Crear la plantilla HTML autocontenida con interacción, accesibilidad y alternativa tabular.
3. Crear `SKILL.md` y `references/flow-model.md` con instrucciones de invocación y apertura en el entorno.
4. Añadir pruebas con `node:test` y encadenarlas en `npm test`.
5. Actualizar la documentación del procedimiento y los artefactos de continuidad.
6. Ejecutar los gates y verificar el bloque Mermaid y el dashboard.

## Implementation Tasks

- [ ] Implementar `collect.mjs` con `parseArgs`, `deriveFlow`, `renderMermaid` y CLI de solo lectura.
- [ ] Implementar `dashboard.html` con datos inyectados, pestañas, selector de nivel y detalle por fase.
- [ ] Redactar `SKILL.md` y `references/flow-model.md`.
- [ ] Añadir `collect.test.mjs` con escenarios L0, L1, L2, degradación sin `gh`, Mermaid y escape de datos.
- [ ] Integrar pruebas de la skill en `package.json`.
- [ ] Actualizar `docs/development/github-issue-workflow.md`, `feature_list.json` y `PROGRESS.md`.

## Verification Plan

- `node --test .agents/skills/feature-flow/scripts/collect.test.mjs` — pruebas de derivación, degradación y renderizado.
- `node .agents/skills/feature-flow/scripts/collect.mjs --json --no-open` sobre la rama `feat/feature-flow` — modelo coherente con el estado real.
- `node .agents/skills/feature-flow/scripts/collect.mjs --pr --no-gh` — bloque Mermaid bien formado y con marcadores.
- `npm run check` — lint, formato, tipos y tests (Vitest + skill).
- `npm run build` — compilación estática.
- `./init.sh` — bootstrap, pre-commit completo y build sin procesos de larga duración.
- Revisión manual en navegador del HTML generado en 320, 375, 768 y 1280 px, con teclado, pestañas y selector de nivel; contraste y ausencia de peticiones externas.
- No existe comando E2E persistente en el repositorio; la comprobación de interfaz se realiza con navegador y métricas manuales.

## Evidence To Capture

- Salida resumida de las pruebas de la skill y número total de tests.
- Salida de `collect.mjs --json` y del bloque `--pr`.
- Resultado de `npm run check`, `npm run build` y `./init.sh`.
- Comprobación visual del dashboard y del bloque Mermaid en la PR.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] Persistent E2E coverage was not applicable and is justified in the spec.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
