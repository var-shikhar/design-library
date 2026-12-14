# One image for the API (which also serves the portal), the worker and the MCP server.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS web
COPY tsconfig.json ./
COPY apps/web ./apps/web
COPY packages ./packages
RUN npm run web:build

FROM node:22-bookworm-slim
# Chromium captures pages for the worker; fonts keep screenshots readable. No other browser code runs.
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium fonts-dejavu-core fonts-liberation postgresql-client ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production DIL_CHROMIUM_PATH=/usr/bin/chromium DIL_API_HOST=0.0.0.0 DIL_STORAGE_DIR=/data/storage
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY packages ./packages
COPY apps ./apps
COPY knowledge ./knowledge
COPY scripts ./scripts
COPY --from=web /app/apps/web/dist ./apps/web/dist
RUN useradd --create-home --uid 10001 adl && mkdir -p /data/storage && chown -R adl /data
USER adl
EXPOSE 8080
CMD ["node", "apps/api/src/index.ts"]
