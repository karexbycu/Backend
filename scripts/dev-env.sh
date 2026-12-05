#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
ENV_FILE="$ROOT/.env.dev"
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing .env.dev. Copy .env.dev.example and configure the dedicated dev DB first." >&2
  exit 1
fi
set -a
. "$ENV_FILE"
set +a
cd "$ROOT"
case "${1:-}" in
  dev) npm run dev ;;
  generate) npm run db:generate ;;
  migrate) npm run db:migrate:dev ;;
  seed) npm run db:seed ;;
  *) echo "Usage: $0 {dev|generate|migrate|seed}" >&2; exit 2 ;;
esac
