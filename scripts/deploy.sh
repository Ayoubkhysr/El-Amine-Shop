#!/usr/bin/env bash
# =============================================================================
# El Amine Shop — Production Deployment Script (3-container Docker stack)
# Usage: ./scripts/deploy.sh [--no-pull]
# =============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

COMPOSE_FILE="docker-compose.prod.yml"
ENV_FILE=".env.production"

if [ ! -f "$ENV_FILE" ]; then
  echo "[deploy] ERROR: $ENV_FILE not found. Copy .env.production.example to .env.production first." >&2
  exit 1
fi

NO_PULL="${1:-}"
if [ "$NO_PULL" != "--no-pull" ] && [ -d ".git" ]; then
  echo "[deploy] Pulling latest changes..."
  git pull --ff-only
fi

echo "[deploy] Building and starting 3-container stack (db, backend, frontend)..."
echo "[deploy] Note: backend entrypoint runs 'prisma migrate deploy' + 'ensure-admin' automatically."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up --build -d --remove-orphans

echo "[deploy] Waiting for all containers to become healthy..."
for service in db backend frontend; do
  container="alamine-shop-${service}"
  for i in $(seq 1 30); do
    status="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container" 2>/dev/null || echo "missing")"
    if [ "$status" = "healthy" ]; then
      echo "[deploy] $container is healthy."
      break
    fi
    if [ "$i" -eq 30 ]; then
      echo "[deploy] ERROR: $container did not become healthy (last status: $status)." >&2
      docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs --tail=60 "$service"
      exit 1
    fi
    sleep 2
  done
done

echo "[deploy] Current stack status:"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps
echo "[deploy] Deployment completed successfully."
