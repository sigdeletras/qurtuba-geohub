---
name: factoria
description: Modo autónomo. Lleva un Issue L0 o L1 aprobado hasta una Pull Request lista para revisar, sin intervención humana. Solo por orden expresa del mantenedor.
argument-hint: <número de Issue>
disable-model-invocation: true
---

# Factoría

Orquesta una unidad de cambio completa. Las reglas están en `docs/development/autonomous-mode.md`: léelo entero antes de actuar. Esta skill solo fija el orden de ejecución. Si ambos discrepan, manda el documento.

Tú orquestas: compruebas, delegas, ejecutas los gates y publicas. No preguntes al mantenedor durante la ejecución; ante una parada, sigue la sección «Paradas».

## 0. Comprobaciones previas

Sin Issue indicado, termina. Comprueba los requisitos previos del documento:

```bash
gh api "repos/{owner}/{repo}/rules/branches/master" --jq '.[]|[.type, (.parameters.required_status_checks // [] | map(.context) | join(","))]|@tsv'
# debe incluir pull_request, required_status_checks (con quality), non_fast_forward y deletion
gh repo view --json owner --jq .owner.login          # autor exigido del Issue
gh issue view <n> --json number,title,body,author,labels,state
git fetch origin --prune
git branch -a --list "*/<n>-*"
git worktree list --porcelain
gh pr list --state all --search "<n> in:body" --json number,state,headRefName,isCrossRepository
```

Lee de `feature_list.json` y `PROGRESS.md` solo lo relativo a la unidad.

**Reanudación.** Solo se reanuda una rama del propio repositorio, con nombre `<tipo>/<n>-*`, creada por una ejecución anterior de la factoría y cuyos commits sean todos del mantenedor o del agente. Si hay worktree, no debe tener cambios que no reconozcas. En cualquier otro caso (PR desde un fork, rama con trabajo ajeno o en curso), para sin ejecutar nada de ella.

## 1. Espacio de trabajo

```bash
git worktree add -b <tipo>/<n>-<slug> "$HOME/worktrees/<repo>-<n>" origin/master   # rama nueva
git worktree add "$HOME/worktrees/<repo>-<n>" <rama>                              # reanudación sin worktree
```

Ejecuta `./init.sh` en el worktree. Si falla, es una parada. Las skills no versionadas no existen en el worktree nuevo: pasa a los subagentes la ruta de su `SKILL.md` en el worktree principal.

## 2. Especificación (L1)

Crea primero la entrada en `feature_list.json` (`id`, `title`, `user_visible_behavior`, `depends_on`, `verification`), derivada solo del Issue, y confirma que sus dependencias están `accepted`.

Lanza un subagente, modelo `opus`, effort `high`, con el Issue, el identificador, la ruta del worktree y la orden de seguir `feature-spec`. Debe dejar `docs/specs/<feature-id>.md` sin ampliar el alcance.

Revisa que cada criterio del Issue tenga su escenario. Haz commit.

En L0 no hay especificación: anota resultado esperado y comprobación para la PR.

## 3. Implementación

Subagente, modelo `sonnet`, effort `medium`. Entrega: especificación (o Issue en L0), ruta del worktree, `AGENTS.md`, límites y checks. Implementa con tests y documentación afectada y hace commits locales, sin `--no-verify` y sin push.

## 4. Gates

Ejecuta tú `./init.sh` en el worktree. No aceptes el resultado declarado por el implementador. Exige `git status --porcelain` vacío y revisa `git diff origin/master...HEAD` contra el alcance. Con los gates en verde, marca la feature `passing` con evidencia y haz commit.

## 5. Validación (L1)

Subagente nuevo (nunca un fork ni el implementador), modelo `opus`, effort `high`. Entrega solo: ruta del worktree, identificador de la feature, el rango `origin/master...HEAD` y la ruta de `feature-validator`. No le des tu opinión ni el resumen del implementador. Que devuelva el veredicto sin editar ficheros.

Con `revise`, pasa el informe al implementador (a `opus` si repite el mismo fallo), repite gates y valida con un subagente nuevo. Máximo dos vueltas en total, contando las de CI. Con `block`, parada.

## 6. Publicación

1. Añade a `PROGRESS.md` la entrada de la sesión, «pendiente de integración» (también en L0). Commit.
2. `git push -u origin <rama>` y `gh pr create --draft` hacia `master` con la plantilla del repositorio y `Closes #<n>`.
3. La descripción incluye además:
   - **Qué debes probar tú**: pasos concretos, con URL local y resultado esperado.
   - **No verificado**: lo que ningún test ni agente comprobó.
   - **Decisiones tomadas sin consultarte**.
   - **Ejecución**: modelo y effort reales por fase, vueltas de corrección y veredicto.
   - Capturas, si el entorno permite obtenerlas.
4. Espera a que aparezcan los checks (`gh pr checks <n>`; justo tras crear la PR puede no haber ninguno) y ejecuta `gh pr checks <n> --watch`. Un check rojo o cualquier cambio de código vuelve a los pasos 3 a 5, dentro del límite de vueltas.
5. Con checks verdes y veredicto `accept` (L1): `accepted` y evidencia en `feature_list.json`, incluidas las comprobaciones manuales pendientes. Commit, push y espera de nuevo los checks.
6. Con los checks verdes, `gh pr ready <n>`.

Termina con el enlace a la PR, el veredicto y lo que queda en manos del mantenedor. No mergees.
