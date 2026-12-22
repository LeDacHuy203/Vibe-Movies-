# VibeMovies — Tài Liệu Hướng Dẫn Dự Án

Ứng dụng Frontend xem phim trực tuyến xây dựng bằng **React 19 + TypeScript + Vite + HLS.js**, tối ưu hiệu năng tải trang, cache thông minh và tách biệt hoàn toàn cấu hình nguồn API qua biến môi trường để không lộ domain API trên Git.

---

## 1. Yêu cầu môi trường

- **Node.js** `>= 18` (khuyến nghị Node 20 / 22 LTS)
- **npm** `>= 9`

---

## 2. Cài đặt & Cấu hình biến môi trường (Bắt buộc)

Toàn bộ địa chỉ máy chủ API và CDN ảnh **không được lưu cứng trong mã nguồn**. Khi chạy local, tạo file `.env` (file này đã được `.gitignore` chặn commit nên không bị đẩy lên Git):

```bash
# 1. Cài đặt dependencies
npm install

# 2. Tạo file .env từ file mẫu
copy .env.example .env
```

Mở `.env` và điền thông tin nguồn API của bạn:

```env
VITE_MOVIE_API_BASE_URL=https://api.example.com
VITE_MOVIE_IMG_CDN=https://cdn.example.com
```

Chạy local:

```bash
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

| Biến | Nơi cấu hình | Mô tả |
|---|---|---|
| `VITE_MOVIE_API_BASE_URL` | `.env` (local) / GitHub Secrets (CI/CD) | Base URL của Movie API nguồn |
| `VITE_MOVIE_IMG_CDN` | `.env` (local) / GitHub Secrets (CI/CD) | Domain CDN chứa ảnh poster/thumbnail |

> **Lưu ý bảo mật**:
> - File `.env` đã nằm trong `.gitignore`, tuyệt đối không dùng `git add -f .env`.
> - Trên GitHub, cấu hình 2 biến trên tại **Settings → Secrets and variables → Actions → Repository secrets**.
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
├── .env.example                 # Mẫu biến môi trường (commit lên Git)
├── .env                         # Cấu hình thật chạy local (bị .gitignore chặn)
├── .gitignore                   # Bỏ qua .env, node_modules, dist, *.tsbuildinfo
├── index.html                   # Entry HTML
├── vite.config.ts               # Cấu hình Vite + tách chunk tối ưu
├── package.json                 # Dependencies & scripts
├── read.md                      # Tài liệu hướng dẫn chi tiết
└── src/
    ├── main.tsx                 # Điểm khởi chạy React
    ├── App.tsx                  # Định tuyến (HashRouter + React.lazy)
    ├── types/
    │   └── movie.ts             # TypeScript interfaces chuẩn hóa
    ├── api/
    │   ├── httpClient.ts        # Fetch client: timeout, retry backoff, LRU cache, deduplication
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
