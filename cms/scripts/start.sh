#!/usr/bin/env bash
# Starts the CMS and, when staging is a folder on this computer, the
# staging site it publishes to. Ctrl-C stops them all.
#
#   CMS:      https://mokira-cms.localhost
#   Staging:  STAGING_URL in .env, e.g. http://localhost:4330
#
# Staging is a checkout of the website at STAGING_FOLDER, on whatever
# branch it's on. The CMS writes posts into it, uncommitted; committing
# and pushing them is up to you.
#
# Usage: cms/scripts/start.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

shims="$HOME/.claude/plugins/data/reboot/runtime/shims"
if [ -d "$shims" ]; then
  PATH="$shims:$PATH"
fi
# `rbt dev run --portless` needs `portless` on PATH; npm installs it.
PATH="$root/frontend/node_modules/.bin:$PATH"
export PATH

if [ ! -f .env ]; then
  echo "Copy .env.example to .env and fill it in first." >&2
  exit 1
fi

# One setting from .env, without running the file.
setting() {
  sed -n "s/^$1=//p" .env | tail -n 1 | sed -e 's/^"\(.*\)"$/\1/'
}

[ -d .venv ] || uv sync
[ -d backend/api ] && [ -d frontend/api ] || uv run rbt generate
[ -d frontend/node_modules ] || (cd frontend && npm install)

pids=()
stop_tree() {
  local child
  for child in $(pgrep -P "$1"); do
    stop_tree "$child"
  done
  kill "$1" 2>/dev/null || true
}
# The application outlives an `rbt` that's stopped before it, so it's
# found by its own path, in this checkout only.
stop_backend() {
  pkill -f "$root/backend/src/main.py" 2>/dev/null || true
}
stop() {
  trap - EXIT INT TERM
  for pid in ${pids[@]+"${pids[@]}"}; do
    stop_tree "$pid"
  done
  stop_backend
  wait
}
trap stop EXIT INT TERM
stop_backend

folder="$(setting STAGING_FOLDER)"
folder="${folder/#\~/$HOME}"
if [ -n "$folder" ]; then
  if [ ! -d "$folder/src/content/blog" ]; then
    echo "STAGING_FOLDER isn't a checkout of the website: $folder" >&2
    exit 1
  fi
  [ -d "$folder/node_modules" ] || (cd "$folder" && npm ci)
  url="$(setting STAGING_URL)"
  port="${url##*:}"
  port="${port%%/*}"
  case "$port" in
    ''|*[!0-9]*) port=4330 ;;
  esac
  # Without --ignore-lock, Astro moves to the background when a coding
  # agent starts it, and this script would think it had stopped.
  (cd "$folder" && exec node_modules/.bin/astro dev --ignore-lock --port "$port") &
  pids+=("$!")
fi

portless proxy start >/dev/null 2>&1 || true

(cd frontend && exec npm run dev) &
pids+=("$!")

uv run rbt dev run --no-chaos &
pids+=("$!")

# When any of them stops, stop the rest.
while :; do
  for pid in "${pids[@]}"; do
    kill -0 "$pid" 2>/dev/null || exit 1
  done
  sleep 2
done
