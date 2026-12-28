---
name: factoria-cierre
description: Elimina la rama local, la rama remota y el worktree de una Pull Request ya mergeada. Solo por orden expresa del mantenedor.
argument-hint: <número de PR>
disable-model-invocation: true
---

# Cierre de factoría

Limpia lo que dejó una Pull Request mergeada. Ante cualquier comprobación fallida, no borres nada y explica cuál.

## Comprobaciones

```bash
gh pr view <n> --json state,headRefName,headRefOid,baseRefName,isCrossRepository
git fetch origin --prune
git worktree list --porcelain
```

1. `state` es `MERGED`, la base es `master`, la PR no viene de un fork y la rama no es `master`.
2. Ninguna PR abierta usa la rama: `gh pr list --state open --head <rama>` y `gh pr list --state open --base <rama>` salen vacías.
3. La rama local, si existe, no tiene commits fuera de la PR: `git merge-base --is-ancestor <rama> <headRefOid>`.
4. La rama remota, si existe (`git ls-remote origin refs/heads/<rama>`), apunta a `headRefOid`.
5. El worktree de la rama, si existe, no es el principal ni el directorio actual.
6. En ese worktree, `git status --porcelain --ignored` solo muestra regenerables: `node_modules/`, `dist/`, `coverage/`, `.venv/`, `__pycache__/`, `*.egg-info/` y cachés de pytest, mypy y ruff. `git worktree remove` borra los ignorados (por ejemplo `data-pipeline/out/`).
7. No contiene enlaces que apunten fuera de él, porque el borrado podría seguirlos: `Get-ChildItem <ruta> -Recurse -Force -Attributes ReparsePoint | Select-Object FullName, Target`.

## Borrado

En este orden, omitiendo lo que ya no exista:

```bash
git worktree remove <ruta>                 # nunca con --force
git branch -D <rama>                       # -D porque el squash no deja la rama como mergeada
git push --force-with-lease=<rama>:<headRefOid> origin :<rama>
```

Si `git worktree remove` falla (ficheros bloqueados en Windows), no lo fuerces ni borres la carpeta a mano: informa.

Si el worktree principal está en `master` y limpio, `git pull --ff-only`. Si no, déjalo como está.

Informa de lo eliminado, lo que ya no existía y lo que quedó pendiente.
