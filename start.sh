#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

NO_OPEN=0
for arg in "$@"; do
  if [ "$arg" = "--no-open" ]; then
    NO_OPEN=1
  fi
done

echo "============================================================"
echo "  VibeMovies — One-Click Launcher (Docker Compose)"
echo "============================================================"
echo

# 1. Kiểm tra Docker / Docker Desktop
echo "[1/5] Đang kiểm tra Docker trên máy tính..."

OS_NAME="$(uname -s)"
HAS_DOCKER_CLI=0
HAS_DOCKER_DESKTOP=0

if command -v docker >/dev/null 2>&1; then
  HAS_DOCKER_CLI=1
fi

if [ "$OS_NAME" = "Darwin" ] && [ -d "/Applications/Docker.app" ]; then
  HAS_DOCKER_DESKTOP=1
fi

if [ "$HAS_DOCKER_DESKTOP" -eq 1 ]; then
  echo "[OK] Đã phát hiện Docker Desktop (/Applications/Docker.app)."
elif [ "$HAS_DOCKER_CLI" -eq 1 ]; then
  echo "[OK] Đã phát hiện Docker CLI ($(command -v docker))."
else
  echo "[X] Máy tính của bạn CHƯA cài đặt Docker Desktop!"
  echo
  echo "Ứng dụng VibeMovies cần Docker để chạy (không cần cài Node.js)."
  echo "Trang tải chính thức: https://www.docker.com/products/docker-desktop/"
  if [ "$NO_OPEN" -eq 0 ]; then
    if [ "$OS_NAME" = "Darwin" ]; then
      open "https://www.docker.com/products/docker-desktop/" || true
    elif command -v xdg-open >/dev/null 2>&1; then
      xdg-open "https://www.docker.com/products/docker-desktop/" >/dev/null 2>&1 || true
    fi
  fi
  echo "Vui lòng cài đặt Docker Desktop rồi chạy lại ./start.sh."
  exit 1
fi

echo

# 2. Kiểm tra Docker Engine; nếu chưa bật thì tự khởi động
echo "[2/5] Đang kiểm tra trạng thái Docker Engine..."

if docker info >/dev/null 2>&1; then
  echo "[OK] Docker Engine đang hoạt động."
else
  if [ "$OS_NAME" = "Darwin" ] && [ "$HAS_DOCKER_DESKTOP" -eq 1 ]; then
    echo "[!] Docker Desktop chưa được bật. Đang tự động khởi động Docker Desktop..."
    open -a Docker
  elif [ "$OS_NAME" = "Linux" ]; then
    echo "[!] Docker daemon chưa chạy. Đang thử bật dịch vụ Docker..."
    if command -v systemctl >/dev/null 2>&1; then
      systemctl --user start docker-desktop >/dev/null 2>&1 || sudo systemctl start docker || true
    fi
  else
    echo "[X] Docker Engine chưa hoạt động. Vui lòng mở Docker Desktop rồi chạy lại ./start.sh."
    exit 1
  fi

  READY=0
  for i in $(seq 1 60); do
    sleep 3
    if docker info >/dev/null 2>&1; then
      READY=1
      break
    fi
    echo "    [$i/60] Đang chờ Docker Engine sẵn sàng..."
  done

  if [ "$READY" -ne 1 ]; then
    echo "[X] Hết thời gian chờ Docker khởi động (180 giây). Vui lòng kiểm tra Docker Desktop."
    exit 1
  fi
  echo "[OK] Docker Engine đã sẵn sàng!"
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "[X] Không tìm thấy 'docker compose' v2. Vui lòng cập nhật Docker."
  exit 1
fi

echo

# 3. Kiểm tra file .env và đọc APP_PORT
echo "[3/5] Đang kiểm tra file cấu hình .env..."
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  cp .env.example .env
  echo "[!] Đã tự động tạo .env từ .env.example."
  echo "[!] Hãy điền VITE_MOVIE_API_BASE_URL và VITE_MOVIE_IMG_CDN thật trong file .env."
else
  echo "[OK] Đã tìm thấy file .env."
fi

APP_PORT="8080"
if [ -f ".env" ]; then
  PARSED_PORT="$(grep -E '^APP_PORT=' .env | tail -n 1 | cut -d'=' -f2- | tr -d ' \r' || true)"
  if [ -n "$PARSED_PORT" ]; then
    APP_PORT="$PARSED_PORT"
  fi
fi

echo

# 4. Build và khởi chạy bằng Docker Compose
echo "[4/5] Đang build và khởi chạy VibeMovies bằng Docker Compose..."
docker compose up -d --build

echo

# 5. Kiểm tra healthcheck và mở trình duyệt
echo "[5/5] Đang kiểm tra trạng thái ứng dụng tại http://localhost:${APP_PORT}/healthz ..."
HEALTHY=0
for _ in $(seq 1 15); do
  if curl -fsS "http://localhost:${APP_PORT}/healthz" >/dev/null 2>&1; then
    HEALTHY=1
    break
  fi
  sleep 2
done

echo
echo "============================================================"
if [ "$HEALTHY" -eq 1 ]; then
  echo "  [OK] VibeMovies ĐÃ CHẠY THÀNH CÔNG!"
else
  echo "  [!] Container đã lên nhưng /healthz chưa kịp phản hồi."
fi
echo "  - Truy cập ứng dụng : http://localhost:${APP_PORT}"
echo "  - Healthcheck       : http://localhost:${APP_PORT}/healthz"
echo "  - Để dừng ứng dụng  : chạy ./stop.sh"
echo "============================================================"

if [ "$NO_OPEN" -eq 0 ]; then
  if [ "$OS_NAME" = "Darwin" ]; then
    open "http://localhost:${APP_PORT}" || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "http://localhost:${APP_PORT}" >/dev/null 2>&1 || true
  fi
fi
