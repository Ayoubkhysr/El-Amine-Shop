#!/bin/sh
set -eu

echo "[backend] Applying Prisma migrations..."
/app/node_modules/.bin/prisma migrate deploy --schema=./prisma/schema.prisma

echo "[backend] Ensuring initial admin user and baseline settings..."
node dist/scripts/ensure-admin.js

echo "[backend] Starting El Amine Shop API..."
exec node dist/index.js
