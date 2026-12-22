import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Code2,
  Film,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AVAILABLE_YEARS, MOVIE_LIST_OPTIONS, searchMovies } from '../api/movieApi';
import { useTaxonomy } from '../hooks/useTaxonomy';
import type { MovieSummary } from '../types/movie';

type OpenMenu = 'categories' | 'countries' | 'years' | 'lists' | null;

export function Navbar() {
  const { categories, countries } = useTaxonomy(true);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState<MovieSummary[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Đóng dropdown & drawer mỗi khi đổi route
  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
    setSuggestOpen(false);
  }, [location.pathname, location.search]);

  // Click ngoài header hoặc Esc đóng dropdown
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setSuggestOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setSuggestOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Debounce live search suggestions bằng /v1/api/tim-kiem
  useEffect(() => {
    const q = keyword.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchMovies(q, { page: 1, limit: 6 }, { signal: controller.signal });
        setSuggestions(res.items);
        setSuggestOpen(true);
      } catch {
        if (!controller.signal.aborted) setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [keyword]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = keyword.trim();
    if (!q) return;
    setSuggestOpen(false);
    navigate(`/tim-kiem?keyword=${encodeURIComponent(q)}`);
  };

  const toggleMenu = (target: OpenMenu) => {
    setOpenMenu((prev) => (prev === target ? null : target));
  };

  return (
    <header ref={headerRef} className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand-link">
          <span className="brand-badge" aria-hidden="true">
            <Film size={18} />
          </span>
          <span>
            Vibe<span className="brand-accent">Movies</span>
          </span>
        </Link>

        <nav className="primary-nav" aria-label="Điều hướng chính">
          <ul className="nav-list">
            <li>
              <NavLink to="/" end className="nav-link">
                Trang chủ
              </NavLink>
            </li>

            <li className="nav-dropdown">
              <button
                type="button"
                className="nav-dropdown-btn"
                aria-expanded={openMenu === 'lists'}
                aria-controls="menu-lists"
                onClick={() => toggleMenu('lists')}
              >
                Danh sách
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {openMenu === 'lists' ? (
                <div id="menu-lists" className="mega-panel compact">
                  {MOVIE_LIST_OPTIONS.map((item) => (
                    <Link key={item.slug} to={`/danh-sach/${item.slug}`} className="mega-item">
                      {item.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>

            <li className="nav-dropdown">
              <button
                type="button"
                className="nav-dropdown-btn"
                aria-expanded={openMenu === 'categories'}
                aria-controls="menu-categories"
                onClick={() => toggleMenu('categories')}
              >
                Thể loại
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {openMenu === 'categories' ? (
                <div id="menu-categories" className="mega-panel">
                  {categories.map((cat) => (
                    <Link key={cat.slug} to={`/the-loai/${cat.slug}`} className="mega-item">
                      {cat.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>

            <li className="nav-dropdown">
              <button
                type="button"
                className="nav-dropdown-btn"
                aria-expanded={openMenu === 'countries'}
                aria-controls="menu-countries"
                onClick={() => toggleMenu('countries')}
              >
                Quốc gia
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {openMenu === 'countries' ? (
                <div id="menu-countries" className="mega-panel">
                  {countries.map((c) => (
                    <Link key={c.slug} to={`/quoc-gia/${c.slug}`} className="mega-item">
                      {c.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>

            <li className="nav-dropdown">
              <button
                type="button"
                className="nav-dropdown-btn"
                aria-expanded={openMenu === 'years'}
                aria-controls="menu-years"
                onClick={() => toggleMenu('years')}
              >
                Năm
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {openMenu === 'years' ? (
                <div id="menu-years" className="mega-panel compact">
                  {AVAILABLE_YEARS.slice(0, 30).map((year) => (
                    <Link key={year} to={`/nam/${year}`} className="mega-item">
                      {year}
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>

            <li>
              <NavLink to="/tmdb" className="nav-link">
                <Sparkles size={14} aria-hidden="true" />
                TMDB
              </NavLink>
            </li>

            <li>
              <NavLink to="/api-explorer" className="nav-link">
                <Code2 size={14} aria-hidden="true" />
                API Explorer
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="header-search">
          <form className="search-form" role="search" onSubmit={handleSearchSubmit}>
            <label htmlFor="global-search" className="sr-only">
              Tìm kiếm phim
            </label>
            <input
              id="global-search"
              type="search"
              className="search-input"
              placeholder="Tìm tên phim, diễn viên..."
              value={keyword}
              onFocus={() => {
                if (suggestions.length > 0) setSuggestOpen(true);
              }}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <button type="submit" className="search-btn" aria-label="Tìm kiếm">
              <Search size={16} aria-hidden="true" />
            </button>
          </form>

          {suggestOpen && keyword.trim().length >= 2 ? (
            <div className="search-suggest" role="region" aria-label="Gợi ý tìm kiếm">
              {searching ? (
                <div style={{ padding: '0.75rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Đang tìm kiếm...
                </div>
              ) : suggestions.length === 0 ? (
                <div style={{ padding: '0.75rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Không tìm thấy phim khớp “{keyword.trim()}”
                </div>
              ) : (
                <>
                  {suggestions.map((m) => (
                    <Link key={m._id || m.slug} to={`/phim/${m.slug}`} className="suggest-item">
                      <img
                        src={m.poster_url || m.thumb_url}
                        alt=""
                        className="suggest-thumb"
                        loading="lazy"
                      />
                      <div className="suggest-meta">
                        <div className="suggest-title">{m.name}</div>
                        <div className="suggest-sub">
                          {m.origin_name} {m.year ? `(${m.year})` : ''} · {m.episode_current || m.quality || ''}
                        </div>
                      </div>
                    </Link>
                  ))}
                  <Link
                    to={`/tim-kiem?keyword=${encodeURIComponent(keyword.trim())}`}
                    className="btn btn-ghost btn-sm"
                    style={{ inlineSize: '100%', marginBlockStart: '0.35rem' }}
                  >
                    Xem tất cả kết quả cho “{keyword.trim()}”
                  </Link>
                </>
              )}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          <span>Menu</span>
        </button>
      </div>

      {mobileOpen ? (
        <div id="mobile-nav-drawer" className="mobile-drawer">
          <div className="container mobile-drawer-grid">
            <div className="mobile-chips">
              <Link to="/" className="chip">
                Trang chủ
              </Link>
              <Link to="/tmdb" className="chip">
                Tra cứu TMDB
              </Link>
              <Link to="/api-explorer" className="chip">
                API Explorer
              </Link>
            </div>

            <div className="mobile-section-label">Danh sách</div>
            <div className="mobile-chips">
              {MOVIE_LIST_OPTIONS.map((item) => (
                <Link key={item.slug} to={`/danh-sach/${item.slug}`} className="chip">
                  {item.shortLabel}
                </Link>
              ))}
            </div>

            <div className="mobile-section-label">Thể loại phổ biến</div>
            <div className="mobile-chips">
              {categories.slice(0, 14).map((cat) => (
                <Link key={cat.slug} to={`/the-loai/${cat.slug}`} className="chip">
                  {cat.name}
                </Link>
              ))}
            </div>

            <div className="mobile-section-label">Quốc gia</div>
            <div className="mobile-chips">
              {countries.slice(0, 12).map((c) => (
                <Link key={c.slug} to={`/quoc-gia/${c.slug}`} className="chip">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
