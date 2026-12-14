#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$repo_root"

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf 'Required command not found: %s\n' "$1" >&2
    exit 1
  fi
}

run() {
  printf '+'
  printf ' %q' "$@"
  printf '\n'
  "$@"
}

for command in node npm uv; do
  require_command "$command"
done

node_major="$(node -p "Number(process.versions.node.split('.')[0])")"
if (( node_major < 24 )); then
  printf 'Node.js 24 or later is required; found %s.\n' "$(node --version)" >&2
  exit 1
fi

printf 'Repository: %s\n' "$repo_root"
printf 'Node.js: %s\n' "$(node --version)"

run npm ci
run uv sync --locked --directory data-pipeline
printf 'Python environment: '
uv run --directory data-pipeline python --version

# pre-commit guarda la ruta absoluta del intérprete con el que se instala el
# hook. Si se instala desde un worktree enlazado, la ruta queda dentro de ese
# worktree y el hook deja de funcionar al eliminarlo. Instalar siempre desde el
# worktree principal.
main_worktree="$(git worktree list --porcelain | sed -n '1s/^worktree //p')"
if [ -z "$main_worktree" ]; then
  main_worktree="$repo_root"
fi
if [ "$(git rev-parse --git-dir)" != "$(git rev-parse --git-common-dir)" ]; then
  printf 'Linked worktree: %s\n' "$repo_root"
fi
printf 'Hook environment: %s\n' "$main_worktree/data-pipeline"
run uv run --directory "$main_worktree/data-pipeline" pre-commit install
hooks_dir="$(git rev-parse --git-path hooks)"
hook_python="$(sed -n "s/^INSTALL_PYTHON='\(.*\)'$/\1/p" "$hooks_dir/pre-commit" 2>/dev/null || true)"
printf 'pre-commit hook interpreter: %s\n' "${hook_python:-unknown}"

run uv run --directory data-pipeline pre-commit run --all-files
run npm run build

printf 'Initialization and verification completed successfully.\n'
