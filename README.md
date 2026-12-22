# VibeMovies — Movie Streaming Frontend

Ứng dụng Frontend xem phim trực tuyến xây dựng bằng **React 19 + TypeScript + Vite + HLS.js**, tách biệt hoàn toàn cấu hình nguồn API qua biến môi trường (`.env` / GitHub Secrets).

> Xem tài liệu hướng dẫn đầy đủ (cấu hình `.env`, cấu trúc thư mục, phím tắt xem phim, tối ưu hiệu năng và CI/CD) tại [`read.md`](./read.md).

## Chạy nhanh (Local)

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
