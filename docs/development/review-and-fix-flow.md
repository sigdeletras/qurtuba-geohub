# Flujo de revisión y corrección de Pull Requests

Estado: procedimiento operativo. Complementa el [flujo de trabajo mediante Issues](github-issue-workflow.md); la clasificación L0/L1/L2 y los controles exigibles se rigen por [Planificación y gestión de cambios](change-planning.md).

## Cuándo se aplica

- La CI de una PR está en rojo o un check requerido queda pendiente.
- La revisión humana solicita cambios.
- La rama tiene conflictos con `master`.
- El hook local impide crear el commit.

La corrección de una PR no cambia su nivel L0/L1/L2 ni sustituye la aprobación humana. Si el arreglo altera el alcance o introduce riesgos nuevos, se detiene la parte afectada y se solicita revisión.

## 1. Diagnóstico

1. Identificar el check fallido: pestaña *Checks* de la PR en GitHub o VS Code, `gh pr checks <n>` o la pestaña *Actions*.
2. Leer el registro del trabajo fallido, no solo el resumen:
   ```powershell
   gh run view <run-id> --log-failed
   ```
3. Localizar el job y el paso exactos (`quality`, `Build static frontend`, etc.) y el primer error real.
4. Tener en cuenta que `npm run check` encadena lint, formato, tipos y tests con `&&`: se detiene en el primer fallo. Corregirlo y repetir para descubrir el siguiente.
5. `UNKNOWN` o un check ausente no equivalen a éxito: comprobar que el workflow se ejecutó sobre el commit actual.

La CI ejecuta `uv run --directory data-pipeline pre-commit run --all-files` con `SKIP=frontend-format` y, después, `npm run build`. El formateo de frontend se valida pero no se aplica automáticamente en CI.

## 2. Reproducción local

```powershell
git fetch origin
git switch <rama>
git status
./init.sh
```

`./init.sh` instala desde los lockfiles, instala el hook y ejecuta los gates. En correcciones documentales L0 sin impacto en código puede omitirse el bootstrap completo, pero deben ejecutarse los gates afectados (`npm run check`, `npm run build`, ruff, mypy o pytest según el caso).

## 3. Correcciones frecuentes

| Fallo | Comprobación o corrección |
|---|---|
| Prettier (`format:check`) | `npx prettier --write <archivo>`. No existe script `format`; solo `format:check`. |
| ESLint | `npm run lint`; corregir el código, no la configuración. |
| Tipos | `npm run typecheck`. |
| Tests de frontend | `npm test` o `npx vitest run src/<archivo>.test.ts`. |
| `ruff`, formato Python | `uv run --directory data-pipeline ruff check --fix src tests` y `uv run --directory data-pipeline ruff format src tests`. |
| `mypy` | `uv run --directory data-pipeline mypy src`. |
| `pytest` | `uv run --directory data-pipeline pytest`. |
| Build estático | `npm run build`; revisar rutas e importaciones antes de tocar el workflow. |
| Hook ausente o roto | Ver sección 7. |
| Conflicto con `master` | Ver sección 4. |

No se relajan reglas de verificación, `tsconfig`, ESLint, Prettier ni hooks para hacer pasar un check. Las excepciones, si alguna vez fueran necesarias, requieren decisión explícita del mantenedor.

## 4. Actualizar la rama con `master`

El repositorio integra con squash y mantiene commits de merge en las ramas de trabajo. No se reescribe el historial de una rama ya publicada con `rebase` salvo indicación expresa.

```powershell
git fetch origin
git merge origin/master
```

- Sin conflictos, aceptar el mensaje de merge por defecto (o `git merge origin/master --no-edit` para no abrir editor).
- Con conflictos: resolver cada archivo, `git add <archivo>`, `git merge --continue`, y repetir los gates.
- Para abandonar el merge sin perder commits propios: `git merge --abort`.

Antes de commitear, comprobar que no queda nada por integrar:

```powershell
git rev-list --left-right --count origin/master...HEAD
```

El primer número debe ser `0`; el segundo son los commits propios de la rama.

## 5. Commit y hooks

El commit ejecuta `.pre-commit-config.yaml`:

1. `frontend-format` aplica `prettier --write` a los archivos preparados (autofix, no se ejecuta en CI).
2. `frontend-quality` ejecuta `npm run check`.
3. Se ejecutan `ruff`, `ruff format --check`, `mypy` y `pytest` sobre `data-pipeline`.

Si el autofix modifica archivos, el hook falla con `files were modified by this hook`: volver a preparar los archivos modificados y repetir el commit. No usar `--no-verify`. Mensajes de commit con conventional commits (`fix(...)`, `style(...)`, `docs(...)`, etc.).

## 6. Push, verificación y cierre

```powershell
git push
gh pr checks <n> --watch
```

- Actualizar la descripción de la PR con el fallo corregido, los comandos ejecutados y las evidencias (tests, build, comprobaciones manuales).
- El agente no aprueba ni integra la PR ni modifica protecciones.
- Tras el merge, el mantenedor actualiza `PROGRESS.md` y, cuando corresponda, `feature_list.json`.
- En cambios de interfaz, incluir revisión responsive (320, 375, 768 y 1280 px) y de accesibilidad.

## 7. Hooks y worktrees (causa conocida)

`pre-commit install` escribe en `.git/hooks/pre-commit` la ruta absoluta del intérprete desde el que se ejecutó (`INSTALL_PYTHON`). Si se instala desde un worktree enlazado, la ruta apunta al venv de ese worktree; al eliminarlo, cualquier commit falla con:

```
`pre-commit` not found.  Did you forget to activate your virtualenv?
```

Desde 2026-12-14 `init.sh` instala el hook usando el entorno del worktree principal, aunque se ejecute en un worktree enlazado, y muestra la ruta resultante (`pre-commit hook interpreter`). Si el hook vuelve a romperse, reinstalarlo desde el worktree principal:

```powershell
uv run --directory data-pipeline pre-commit install
```

Diagnóstico rápido:

```powershell
Select-String -Path .git/hooks/pre-commit -Pattern INSTALL_PYTHON
```

La ruta mostrada debe existir y pertenecer al repositorio principal, no a un directorio temporal.

## 8. Checklist de corrección

- [ ] Fallo identificado con el registro del workflow, no solo con el resumen.
- [ ] Reproducido en local sobre la rama correcta.
- [ ] Corregido en el código, la documentación o la configuración adecuada.
- [ ] `npm run check`, `npm run build` y gates Python en verde.
- [ ] Rama actualizada con `origin/master` y conflictos resueltos.
- [ ] Commit creado con los hooks activos.
- [ ] Push realizado y CI en verde sobre el último commit.
- [ ] PR actualizada con evidencias y lista para revisión humana.
- [ ] `PROGRESS.md` y `feature_list.json` actualizados solo tras el merge, cuando corresponda.
