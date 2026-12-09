#!/usr/bin/env bash
# =============================================================================
# El Amine Shop — Automated Production Backup Script (PostgreSQL + Uploads)
# =============================================================================
# Creates timestamped backups in ./backups (or BACKUP_DIR):
#   - db_<timestamp>.sql.gz       (pg_dump custom/plain SQL compressed)
#   - uploads_<timestamp>.tar.gz  (persistent uploads volume archive)
#
# Usage:
#   ./scripts/backup.sh
#   RETENTION_DAYS=14 BACKUP_DIR=/var/backups/elamine ./scripts/backup.sh
#
# Cron example (daily at 03:00):
#   0 3 * * * cd /opt/elamine-shop && ./scripts/backup.sh >> /var/log/elamine-backup.log 2>&1
#
# Restore instructions:
#   1. Restore PostgreSQL:
#      gunzip -c backups/db_YYYYMMDD_HHMMSS.sql.gz | \
#        docker compose -f docker-compose.prod.yml --env-file .env.production \
#        exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
#   2. Restore uploads volume:
#      docker compose -f docker-compose.prod.yml --env-file .env.production \
#        run --rm --no-deps -v "$(pwd)/backups:/backup:ro" --entrypoint sh backend \
#        -c "rm -rf /app/uploads/* && tar -xzf /backup/uploads_YYYYMMDD_HHMMSS.tar.gz -C /app/uploads"
# =============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

COMPOSE_FILE="docker-compose.prod.yml"
ENV_FILE=".env.production"
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

if [ ! -f "$ENV_FILE" ]; then
  echo "[backup] ERROR: $ENV_FILE not found." >&2
  exit 1
fi

set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

POSTGRES_USER="${POSTGRES_USER:-alamine}"
POSTGRES_DB="${POSTGRES_DB:-alamine_shop}"

mkdir -p "$BACKUP_DIR"

DB_BACKUP_FILE="$BACKUP_DIR/db_${TIMESTAMP}.sql.gz"
UPLOADS_BACKUP_FILE="$BACKUP_DIR/uploads_${TIMESTAMP}.tar.gz"

echo "[backup] Dumping PostgreSQL database ($POSTGRES_DB)..."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T db \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-privileges \
  | gzip -9 > "$DB_BACKUP_FILE"

echo "[backup] Archiving uploads volume..."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T backend \
  tar -czf - -C /app/uploads . > "$UPLOADS_BACKUP_FILE"

echo "[backup] Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f \( -name "db_*.sql.gz" -o -name "uploads_*.tar.gz" \) -mtime +"$RETENTION_DAYS" -delete

echo "[backup] Done:"
ls -lh "$DB_BACKUP_FILE" "$UPLOADS_BACKUP_FILE"
