#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "============================================================"
echo "  VibeMovies — Dừng container Docker Compose"
echo "============================================================"
echo

docker compose down
echo
echo "[OK] Đã dừng ứng dụng VibeMovies thành công!"
