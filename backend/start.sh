#!/usr/bin/env bash
# Startup script for the FloodGuard FastAPI backend.
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV_DIR="$BACKEND_DIR/.venv"

echo "[floodguard] Creating virtual environment (if missing)..."
if [ ! -d "$VENV_DIR" ]; then
  python3 -m venv "$VENV_DIR"
fi

echo "[floodguard] Installing dependencies..."
"$VENV_DIR/bin/pip" install --upgrade pip >/dev/null 2>&1
"$VENV_DIR/bin/pip" install -r "$BACKEND_DIR/requirements.txt"

echo "[floodguard] Starting server on http://localhost:8000 ..."
exec "$VENV_DIR/bin/uvicorn" main:app --host 0.0.0.0 --port 8000 --reload --app-dir "$BACKEND_DIR"
