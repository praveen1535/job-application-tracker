# syntax=docker/dockerfile:1

# ---- Build frontend (Next.js static export, same-origin /api) ----
FROM node:24-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV NEXT_OUTPUT_EXPORT=1
# Empty = same-origin API calls (fetch("/api/...")) in production.
ENV NEXT_PUBLIC_API_URL=""
RUN npm run build

# ---- Build backend (Express + TypeScript) ----
FROM node:24-alpine AS backend-build
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

# ---- Runtime: single server (API + static frontend) ----
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
ENV PORT=10000
ENV STATIC_DIR=/app/frontend/out
ENV DATABASE_PATH=/app/backend/data/job-tracker.db
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=backend-build /app/backend/dist ./dist
COPY --from=frontend-build /app/frontend/out /app/frontend/out
RUN mkdir -p /app/backend/data && chown -R node:node /app
USER node
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1
CMD ["node", "dist/index.js"]
