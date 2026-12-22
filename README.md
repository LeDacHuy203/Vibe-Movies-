# VibeMovies — Movie Streaming Frontend

Ứng dụng Frontend xem phim trực tuyến xây dựng bằng **React 19 + TypeScript + Vite + HLS.js**, đóng gói sẵn **Docker & Docker Compose** (chỉ cần có Docker là chạy được trên mọi máy mà không cần cài Node.js) và tách biệt hoàn toàn cấu hình nguồn API qua biến môi trường (`.env` / GitHub Secrets).

> Xem tài liệu hướng dẫn đầy đủ (Docker Compose, cấu hình `.env`, cấu trúc thư mục, phím tắt xem phim, tối ưu hiệu năng và CI/CD) tại [`read.md`](./read.md).

## Chạy 1 chạm (Không cần mở IDE hay cài Node.js)

- **Windows**: Bấm đúp chuột vào **[`start.bat`](./start.bat)** (tự kiểm tra Docker Desktop, hỗ trợ tải nếu chưa cài, tự bật Docker Desktop nếu đang tắt, build & mở trình duyệt tại `http://localhost:8080`). Để tắt: bấm đúp **[`stop.bat`](./stop.bat)**.
- **macOS / Linux**: Chạy `chmod +x start.sh stop.sh && ./start.sh` (dừng bằng `./stop.sh`).

## Chạy nhanh bằng Docker CLI (Không cần cài Node.js)

```bash
# 1. Tạo file .env từ file mẫu và điền VITE_MOVIE_API_BASE_URL, VITE_MOVIE_IMG_CDN
cp .env.example .env    # Windows CMD: copy .env.example .env

# 2. Build & khởi chạy ứng dụng (mặc định mở tại http://localhost:8080)
docker compose up -d --build
```

Chạy chế độ Development (Hot Reload) hoàn toàn trong Docker (`http://localhost:5173`):

```bash
docker compose --profile dev up --build
```

## Chạy nhanh trực tiếp trên máy (Local Node.js)

```bash
npm install
copy .env.example .env
# Điền VITE_MOVIE_API_BASE_URL và VITE_MOVIE_IMG_CDN vào .env
npm run dev
```

Build production:

```bash
npm run build
```
