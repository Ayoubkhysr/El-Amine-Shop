# syntax=docker/dockerfile:1

# --- Stage 1: Build shared + backend and prune to production dependencies ---
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY shared/package.json ./shared/package.json
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

RUN --mount=type=cache,target=/root/.npm \
  npm ci --workspace=shared --workspace=backend \
  --fetch-retries=5 --fetch-retry-mintimeout=15000 --fetch-retry-maxtimeout=90000 --maxsockets=5

COPY shared ./shared
COPY backend ./backend

RUN npm run prisma:generate --workspace=backend \
  && npm run build --workspace=shared \
  && npm run build --workspace=backend \
  && npm prune --omit=dev --workspace=shared --workspace=backend \
  && npm run prisma:generate --workspace=backend

# --- Stage 2: Minimal non-root runtime ---
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000
ENV UPLOADS_DIR=/app/uploads

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/shared/package.json ./shared/package.json
COPY --from=builder --chown=node:node /app/shared/dist ./shared/dist
COPY --from=builder --chown=node:node /app/backend/package.json ./backend/package.json
COPY --from=builder --chown=node:node /app/backend/dist ./backend/dist
COPY --from=builder --chown=node:node /app/backend/prisma ./backend/prisma
COPY --chown=node:node backend/docker-entrypoint.sh ./backend/docker-entrypoint.sh

RUN sed -i 's/\r$//' ./backend/docker-entrypoint.sh \
  && chmod +x ./backend/docker-entrypoint.sh \
  && mkdir -p /app/uploads \
  && chown node:node /app/uploads

USER node
WORKDIR /app/backend

EXPOSE 4000

ENTRYPOINT ["./docker-entrypoint.sh"]
