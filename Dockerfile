# ── Stage 1: Build Go API ─────────────────────────────────────────────
FROM golang:1.26-bookworm AS go-builder

WORKDIR /build
COPY devis-api/go.mod devis-api/go.sum ./
RUN go mod download
COPY devis-api/ .
RUN CGO_ENABLED=0 go build -o /devis-api .

# ── Stage 2: Build Next.js frontend (standalone) ─────────────────────
FROM node:22-bookworm-slim AS next-builder

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /build
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY frontend/ .
RUN pnpm build

# ── Stage 3: Runtime ─────────────────────────────────────────────────
FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
        caddy \
        libreoffice-calc \
        fonts-dejavu-core \
        nodejs \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Go API binary + data files
COPY --from=go-builder /devis-api ./devis-api
COPY devis-api/template/ ./template/
COPY devis-api/data/ ./data/
RUN mkdir -p ./tmp ./data/devis

# Next.js standalone output
COPY --from=next-builder /build/.next/standalone ./frontend/
COPY --from=next-builder /build/.next/static ./frontend/.next/static
COPY --from=next-builder /build/public ./frontend/public

# Caddy config
COPY Caddyfile /etc/caddy/Caddyfile

# Startup script
COPY start.sh ./start.sh
RUN chmod +x ./start.sh

EXPOSE 80

CMD ["./start.sh"]
