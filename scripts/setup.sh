#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
if [ ! -e .env ]; then
  db_password=$(openssl rand -hex 24)
  jwt_secret=$(openssl rand -hex 32)
  printf 'POSTGRES_PASSWORD=%s\nJWT_SECRET=%s\n' "$db_password" "$jwt_secret" > .env
fi
docker compose up -d --build
docker compose exec -T postgres psql -U pitch -d pitch -v ON_ERROR_STOP=1 < database/demo.sql
docker compose exec -T postgres psql -U pitch -d pitch -v ON_ERROR_STOP=1 < database/photos.sql
docker compose exec -T postgres psql -U pitch -d pitch -v ON_ERROR_STOP=1 < database/price-trends.sql
printf '\nPizzaPitch  http://localhost:5173\nAPI         http://localhost:18089/health\n'
