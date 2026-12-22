import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>VibeMovies</strong> — Ứng dụng xem phim
          trực tuyến React + TypeScript + HLS.js.
        </div>

        <div className="footer-links">
          <Link to="/danh-sach/phim-bo">Phim Bộ</Link>
          <Link to="/danh-sach/phim-le">Phim Lẻ</Link>
          <Link to="/danh-sach/hoat-hinh">Hoạt Hình</Link>
          <Link to="/tmdb">TMDB Lookup</Link>
          <Link to="/api-explorer">API Explorer</Link>
        </div>
      </div>
    </footer>
  );
}
