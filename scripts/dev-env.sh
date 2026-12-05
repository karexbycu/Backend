#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if [ ! -f "$ROOT/.env.dev" ] || [ ! -f "$ROOT/apps/web/.env.dev" ]; then
  echo "Missing .env.dev or apps/web/.env.dev. Copy the matching .env.dev.example files first." >&2
  exit 1
fi

set -a
. "$ROOT/.env.dev"
. "$ROOT/apps/web/.env.dev"
set +a
cd "$ROOT"

case "${1:-}" in
  dev) npm run dev ;;
  generate) npm run db:generate ;;
  migrate) npm run db:migrate ;;
  seed) npm run db:seed ;;
  *) echo "Usage: $0 {dev|generate|migrate|seed}" >&2; exit 2 ;;
esac
