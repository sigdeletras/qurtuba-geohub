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
run uv run --directory data-pipeline pre-commit install
run uv run --directory data-pipeline pre-commit run --all-files
run npm run build

printf 'Initialization and verification completed successfully.\n'
