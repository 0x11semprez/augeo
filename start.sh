#!/bin/sh
set -e

# Start Go API in the background
mkdir -p ./data/devis
./devis-api -addr :8080 -template ./template/devis_template.xlsx -operateurs ./data/operateurs.xlsx -workdir ./tmp -datadir ./data/devis -db ./data/devis.db &

# Start Next.js standalone server in the background
cd frontend
PORT=3000 HOSTNAME=0.0.0.0 node server.js &
cd ..

# Run Caddy in the foreground (PID 1)
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
