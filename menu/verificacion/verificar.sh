#!/bin/bash
# Uso: verificar.sh <dir-sitio> <dir-salida-captura> [puerto]
set -e
SITIO="$1"; SALIDA="$2"; PORT="${3:-8899}"
rm -rf "$SALIDA"; mkdir -p "$SALIDA"
cd "$SITIO"
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
trap "kill $SRV 2>/dev/null || true" EXIT
sleep 1.5
OUT="$SALIDA" PORT="$PORT" node /home/claude/verif/capturar.js
kill $SRV 2>/dev/null || true
