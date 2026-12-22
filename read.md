# VibeMovies — Tài Liệu Hướng Dẫn Dự Án

Ứng dụng Frontend xem phim trực tuyến xây dựng bằng **React 19 + TypeScript + Vite + HLS.js**, tối ưu hiệu năng tải trang, cache thông minh, đóng gói chuẩn **Docker & Docker Compose** để chạy trên mọi máy tính mà không cần cài môi trường Node.js, và tách biệt hoàn toàn cấu hình nguồn API qua biến môi trường để không lộ domain API trên Git.

---

## 1. Chạy nhanh bằng Docker Compose (Khuyến nghị — Không cần cài Node.js)

Nếu máy tính chưa cài Node.js, npm hay bất kỳ môi trường lập trình nào, bạn **chỉ cần cài Docker** là có thể build và chạy trọn vẹn ứng dụng.

### Yêu cầu duy nhất

- **Windows / macOS**: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (đã tích hợp sẵn `docker compose`).
- **Linux**: Docker Engine + Docker Compose plugin v2.

### Cách nhanh nhất: Chạy 1 chạm bằng file khởi chạy (Không cần mở IDE hay gõ lệnh)

- **Windows**: Chỉ cần **bấm đúp chuột vào file [`start.bat`](./start.bat)** ngay trong thư mục dự án.
- **macOS / Linux**: Chạy `./start.sh` (lần đầu cấp quyền: `chmod +x start.sh stop.sh`).

File khởi chạy sẽ tự động thực hiện toàn bộ quy trình:
1. **Kiểm tra Docker Desktop**: In rõ thông báo máy đã cài Docker Desktop hay chưa. Nếu chưa có, tự động đề xuất tải/cài qua `winget` (Windows) hoặc mở trang tải chính thức của Docker Desktop.
2. **Tự động bật Docker Desktop**: Nếu đã cài nhưng chưa bật, tự mở Docker Desktop và chờ cho đến khi Docker Engine sẵn sàng.
3. **Kiểm tra `.env`**: Nếu chưa có `.env`, tự sao chép từ `.env.example` và mở sẵn để bạn điền domain API / CDN.
4. **Build & khởi chạy**: Tự chạy `docker compose up -d --build`, kiểm tra `/healthz` và tự mở trình duyệt tại `http://localhost:8080`.
5. **Dừng ứng dụng**: Bấm đúp [`stop.bat`](./stop.bat) (Windows) hoặc chạy `./stop.sh` (macOS/Linux).

---

### Cách thủ công bằng dòng lệnh (Docker CLI)

### Bước 1: Tạo file `.env` từ file mẫu

```bash
# Windows (CMD)
copy .env.example .env

# Windows (PowerShell) / macOS / Linux
cp .env.example .env
```

Mở file `.env` và điền thông tin nguồn API / CDN thực tế của bạn:

```env
VITE_MOVIE_API_BASE_URL=https://api.example.com
VITE_MOVIE_IMG_CDN=https://cdn.example.com

# Tùy chọn: đổi cổng nếu 8080 hoặc 5173 đang bị chiếm
APP_PORT=8080
DEV_PORT=5173
```

### Bước 2: Build và khởi chạy ứng dụng (Production — Nginx)

```bash
docker compose up -d --build
```

Sau khi container khởi động xong:
- Mở ứng dụng tại: **`http://localhost:8080`** (hoặc cổng bạn đặt trong `APP_PORT`).
- Kiểm tra sức khỏe container (healthcheck): **`http://localhost:8080/healthz`** (trả về `200 OK`).

> **Điểm mạnh của kiến trúc Docker trong dự án**:
> - **Build once, deploy everywhere**: Biến môi trường được tiêm lúc container khởi động (`docker/40-env-config.sh` → `/env-config.js`), không bao giờ bị đóng cứng vào Docker image. Khi bạn sửa file `.env`, chỉ cần chạy lại `docker compose up -d` là nhận cấu hình mới ngay mà **không cần build lại image**.
> - **An toàn & nhẹ**: Multi-stage build (`node:22.14-alpine` → `nginxinc/nginx-unprivileged:1.27-alpine`), chạy bằng **non-root user** (`UID 101`), tắt `server_tokens`, bật nén Gzip và tối ưu cache cho static assets.

### Tùy chọn: Chạy chế độ Development (Hot Reload) trong Docker

Nếu bạn muốn sửa mã nguồn và xem thay đổi tức thì (HMR) mà vẫn **không cần cài Node.js trên máy**:

```bash
docker compose --profile dev up --build
```

Truy cập ứng dụng tại **`http://localhost:5173`**.

### Các lệnh Docker Compose hữu ích

| Nhu cầu | Lệnh |
|---|---|
| Xem trạng thái & healthcheck | `docker compose ps` |
| Xem log realtime | `docker compose logs -f web` |
| Áp dụng cấu hình `.env` mới (không cần rebuild) | `docker compose up -d` |
| Chạy trên cổng khác tạm thời (macOS/Linux) | `APP_PORT=3000 docker compose up -d` |
| Dừng và gỡ container | `docker compose down` |
| Rebuild sạch khi cập nhật `package.json` (chế độ dev) | `docker compose --profile dev down -v && docker compose --profile dev up --build` |

---

## 2. Chạy trực tiếp trên máy (Local không dùng Docker)

### Yêu cầu môi trường

- **Node.js** `>= 18` (khuyến nghị Node 20 / 22 LTS)
- **npm** `>= 9`

### Cài đặt & Chạy local

Toàn bộ địa chỉ máy chủ API và CDN ảnh **không được lưu cứng trong mã nguồn**. Tạo file `.env` (file này đã được `.gitignore` chặn commit nên không bị đẩy lên Git):

```bash
# 1. Cài đặt dependencies
npm install

# 2. Tạo file .env từ file mẫu
copy .env.example .env

# 3. Điền VITE_MOVIE_API_BASE_URL và VITE_MOVIE_IMG_CDN vào .env rồi chạy:
npm run dev
```

Mặc định ứng dụng chạy tại `http://localhost:5173`.

### Build Production & Xem trước bản build

```bash
# Kiểm tra TypeScript
npm run typecheck

# Build bản tối ưu vào thư mục dist/
npm run build

# Xem trước bản production build tại local
npm run preview
```

---

## 3. Biến môi trường

| Biến | Bắt buộc | Nơi cấu hình | Mô tả |
|---|---|---|---|
| `VITE_MOVIE_API_BASE_URL` | Có | `.env` (local / Docker) / GitHub Secrets (CI/CD) | Base URL của Movie API nguồn |
| `VITE_MOVIE_IMG_CDN` | Có | `.env` (local / Docker) / GitHub Secrets (CI/CD) | Domain CDN chứa ảnh poster/thumbnail |
| `APP_PORT` | Không (mặc định `8080`) | `.env` / Shell env | Cổng host ánh xạ cho service `web` trong Docker Compose |
| `DEV_PORT` | Không (mặc định `5173`) | `.env` / Shell env | Cổng host ánh xạ cho service `web-dev` trong Docker Compose |

> **Lưu ý bảo mật**:
> - File `.env` đã nằm trong `.gitignore` và `.dockerignore`, tuyệt đối không dùng `git add -f .env`.
> - Trên GitHub, cấu hình `VITE_MOVIE_API_BASE_URL` và `VITE_MOVIE_IMG_CDN` tại **Settings → Secrets and variables → Actions → Repository secrets**.
> - Với ứng dụng SPA thuần Frontend, trình duyệt vẫn gửi request trực tiếp từ máy người dùng; nếu muốn ẩn nguồn API khỏi cả tab Network trên trình duyệt người dùng cuối, hãy đặt thêm một lớp **Reverse Proxy / BFF** (Cloudflare Worker, Vercel Edge Function, Nginx hoặc Spring Boot) đứng giữa.

---

## 4. Lớp tích hợp API (`src/api/movieApi.ts`)

SDK đã đóng gói đầy đủ 13 hàm nghiệp vụ:

- **Danh sách mới cập nhật**: `getNewMoviesV1`, `getNewMoviesV2`, `getNewMoviesV3`
- **Chi tiết & nguồn phát**: `getMovieDetail(slug)`, `getMovieByTmdb(type, id)`, `prefetchMovieDetail(slug)`
- **Danh mục & bộ lọc nâng cao**: `getMovieList(typeList, params)`, `searchMovies(keyword, params)`
- **Phân loại (Master Data & Chi tiết)**: `getCategories()`, `getMoviesByCategory(slug, params)`, `getCountries()`, `getMoviesByCountry(slug, params)`, `getMoviesByYear(year, params)`
- **Xử lý ảnh CDN**: `resolveImageUrl`, `getWebpProxyUrl`

Bộ tham số lọc (`MovieFilterParams`) hỗ trợ: `page`, `sort_field` (`modified.time` | `_id` | `year`), `sort_type` (`desc` | `asc`), `sort_lang` (`vietsub` | `thuyet-minh` | `long-tieng`), `category`, `country`, `year`, `limit` (tối đa `64`).

---

## 5. Cấu trúc thư mục

```text
vibe-movies/
├── .github/workflows/
│   ├── ci.yml                   # CI: typecheck, audit, build artifact
│   ├── deploy-pages.yml         # CD: build & deploy GitHub Pages bằng Secrets
│   └── api-health.yml           # Health check định kỳ theo Secret cấu hình
├── docker/
│   ├── nginx.conf               # Cấu hình Nginx production (gzip, cache, SPA fallback, /healthz)
│   └── 40-env-config.sh         # Entrypoint tiêm biến môi trường runtime vào /tmp/env-config.js
├── public/
│   └── env-config.js            # Cấu hình runtime mặc định (local / GitHub Pages)
├── Dockerfile                   # Multi-stage build (dev + builder + nginx non-root production)
├── docker-compose.yml           # Chạy ngay bằng Docker (web production + profile dev hot-reload)
├── start.bat                    # Khởi chạy 1 chạm trên Windows (tự kiểm tra & bật Docker Desktop)
├── stop.bat                     # Dừng ứng dụng 1 chạm trên Windows
├── start.sh                     # Khởi chạy 1 chạm trên macOS / Linux
├── stop.sh                      # Dừng ứng dụng 1 chạm trên macOS / Linux
├── .dockerignore                # Loại trừ node_modules, .git, .env khỏi build context
├── .gitattributes               # Chuẩn hóa line-ending LF cho shell script & Dockerfile
├── .env.example                 # Mẫu biến môi trường (commit lên Git)
├── .env                         # Cấu hình thật chạy local/Docker (bị .gitignore chặn)
├── .gitignore                   # Bỏ qua .env, node_modules, dist, *.tsbuildinfo
├── index.html                   # Entry HTML (nạp env-config.js trước ứng dụng)
├── vite.config.ts               # Cấu hình Vite + tách chunk tối ưu
├── package.json                 # Dependencies & scripts
├── README.md                    # Giới thiệu nhanh cho trang chủ GitHub
├── read.md                      # Tài liệu hướng dẫn chi tiết dự án
└── src/
    ├── main.tsx                 # Điểm khởi chạy React
    ├── App.tsx                  # Định tuyến (HashRouter + React.lazy)
    ├── vite-env.d.ts            # Khai báo kiểu cho import.meta.env & window.__APP_CONFIG__
    ├── types/
    │   └── movie.ts             # TypeScript interfaces chuẩn hóa
    ├── api/
    │   ├── httpClient.ts        # Fetch client: runtime/build env, timeout, retry backoff, LRU cache
    │   └── movieApi.ts          # SDK đầy đủ các hàm gọi API + prefetch
    ├── hooks/
    │   ├── useTaxonomy.ts       # Tải & cache Thể loại / Quốc gia (sessionStorage 30 phút)
    │   ├── useInView.ts         # IntersectionObserver cho lazy-loading theo viewport
    │   └── useDocumentTitle.ts  # Cập nhật tiêu đề tab trình duyệt động
    ├── utils/
    │   ├── format.ts            # Trích xuất văn bản an toàn, parse YouTube trailer, format số/ngày
    │   └── storage.ts           # Lưu lịch sử xem & Phim đã lưu vào localStorage
    ├── components/
    │   ├── Navbar.tsx           # Thanh điều hướng responsive + tìm kiếm gợi ý trực tiếp
    │   ├── Footer.tsx           # Chân trang
    │   ├── MovieCard.tsx        # Thẻ phim (React.memo, hover prefetch, fallback ảnh lỗi)
    │   ├── MovieSection.tsx     # Khối hiển thị lưới phim & skeleton
    │   ├── LazyMovieRail.tsx    # Rail phim lazy-load khi cuộn tới
    │   ├── Pagination.tsx       # Phân trang
    │   ├── VideoPlayer.tsx      # Trình phát HLS (.m3u8 dynamic import) + Embed Player
    │   ├── TrailerDialog.tsx    # Modal xem trailer bằng native <dialog>
    │   └── BackToTop.tsx        # Nút cuộn lên đầu trang
    ├── pages/
    │   ├── HomePage.tsx         # Trang chủ: Hero Spotlight, lịch sử xem, các rail phim
    │   ├── CatalogPage.tsx      # Trang danh mục & bộ lọc đa tiêu chí đồng bộ URL
    │   ├── MovieDetailPage.tsx  # Trang xem phim, chọn server/tập, tìm nhanh tập, thông tin chi tiết
    │   ├── TmdbLookupPage.tsx   # Công cụ tra cứu phim theo TMDB ID
    │   └── ApiExplorerPage.tsx  # Playground kiểm thử trực tiếp các endpoint
    └── styles/
        └── index.css            # Hệ thống giao diện tối (Cinema Dark Theme)
```

---

## 6. Tính năng nổi bật & Tối ưu

- **Trình phát Dual-Mode (HLS + Embed)**:
  - Phát trực tiếp `.m3u8` bằng `hls.js` (nạp động theo nhu cầu — Safari dùng native HLS không tải thêm `hls.js`).
  - Hỗ trợ đổi chất lượng video, chỉnh tốc độ phát (`0.75x` – `2x`), tự lưu tiến độ xem, tự chuyển tập tiếp theo và chuyển nhanh sang Embed Player.
  - **Phím tắt xem phim (chế độ HLS)**:
    - `Space` hoặc `K`: Phát / Tạm dừng
    - `←` / `→`: Tua lùi / tiến 10 giây
    - `M`: Tắt / Bật tiếng
    - `F`: Toàn màn hình
    - `N`: Chuyển tập tiếp theo
- **Hiệu năng tối ưu**:
  - Bounded LRU memory cache + `sessionStorage` cache cho master data.
  - Chống gọi trùng lặp request (an toàn với React StrictMode).
  - Lazy-fetch các mục phim dưới màn hình bằng `IntersectionObserver` + CSS `content-visibility: auto`.
  - Hover prefetch chi tiết phim giúp chuyển trang gần như tức thì.
  - Code-splitting tách riêng `index` (~9.8 kB gzip), `react-core`, `router`, `icons`, các trang phụ và `hls-player`.
- **An toàn phía Client**:
  - Không render raw HTML bằng `innerHTML` (chuyển sang văn bản sạch qua `DOMParser`).
  - Kiểm tra định dạng YouTube ID chặt chẽ trước khi nhúng trailer.

---

## 7. GitHub Actions CI/CD Workflows (`.github/workflows/`)

- **[`.github/workflows/ci.yml`](.github/workflows/ci.yml)**: Chạy trên `push` (`main`, `develop`) và `pull_request` — `npm ci` → `npm run typecheck` → `npm audit` → `npm run build` → lưu artifact `dist/`.
- **[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)**: Kiểm tra secrets, build (`--base="./"`) và deploy tự động lên **GitHub Pages** khi push vào `main`. Kích hoạt tại **Settings → Pages → Source: GitHub Actions** và thêm 2 Repository Secrets (`VITE_MOVIE_API_BASE_URL`, `VITE_MOVIE_IMG_CDN`).
- **[`.github/workflows/api-health.yml`](.github/workflows/api-health.yml)**: Kiểm tra sức khỏe & cấu trúc JSON định kỳ mỗi ngày lúc 09:00 giờ Việt Nam (sử dụng secret `VITE_MOVIE_API_BASE_URL`, tự bỏ qua an toàn nếu chưa cấu hình).
