#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
ENV_FILE="$ROOT/.env.dev"
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing .env.dev. Copy .env.dev.example and configure the dedicated dev DB first." >&2
  exit 1
fi
unset DATABASE_URL JWT_SECRET JWT_EXPIRES_IN REFRESH_TOKEN_DAYS API_PORT WEB_ORIGIN
unset LINE_CHANNEL_ID LINE_CHANNEL_ACCESS_TOKEN LINE_CHANNEL_SECRET DEV_LINE_OA_BASIC_ID
set -a
. "$ENV_FILE"
set +a
cd "$ROOT"
npm run dev:switch-role -- "$@"
