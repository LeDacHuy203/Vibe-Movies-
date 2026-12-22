import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, Info, Play, RefreshCw, Sparkles, Star, Trash2, X } from 'lucide-react';
import { clearApiCache } from '../api/httpClient';
import { getNewMovies } from '../api/movieApi';
import { LazyMovieRail } from '../components/LazyMovieRail';
import { MovieSection } from '../components/MovieSection';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { MovieSummary, NewMoviesVersion } from '../types/movie';
import {
  clearWatchHistory,
  getWatchHistory,
  getWatchlist,
  removeWatchHistoryItem,
  type WatchHistoryItem,
} from '../utils/storage';

export function HomePage() {
  useDocumentTitle();

  const [newVersion, setNewVersion] = useState<NewMoviesVersion>('v3');
  const [newMovies, setNewMovies] = useState<MovieSummary[]>([]);
  const [updateToday, setUpdateToday] = useState<number>(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const [loadingNew, setLoadingNew] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [history, setHistory] = useState<WatchHistoryItem[]>(() => getWatchHistory());
  const [watchlist, setWatchlist] = useState<MovieSummary[]>(() => getWatchlist());

  useEffect(() => {
    const sync = () => {
      setHistory(getWatchHistory());
      setWatchlist(getWatchlist());
    };
    window.addEventListener('vibemovies:storage', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('vibemovies:storage', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingNew(true);
    setError(null);

    getNewMovies(1, newVersion, { signal: controller.signal })
      .then((res) => {
        setNewMovies(res.items);
        setUpdateToday(res.pagination?.updateToday ?? 0);
        setHeroIndex(0);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách phim mới.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingNew(false);
      });

    return () => controller.abort();
  }, [newVersion, refreshKey]);

  const handleRefreshAll = () => {
    clearApiCache();
    setRefreshKey((k) => k + 1);
  };

  const heroItems = newMovies.slice(0, 6);
  const featured = heroItems[heroIndex] ?? heroItems[0];

  return (
    <>
      {/* Hero Spotlight */}
      {featured ? (
        <section className="hero" aria-label="Phim nổi bật">
          <img
            src={featured.thumb_url || featured.poster_url}
            alt={featured.name}
            className="hero-backdrop"
            fetchPriority="high"
            width={1600}
            height={900}
          />
          <div className="hero-scrim" aria-hidden="true" />

          <div className="container hero-content">
            <div className="hero-info">
              <div className="hero-kicker">
                <Sparkles size={14} aria-hidden="true" />
                Mới Cập Nhật ({newVersion.toUpperCase()})
                {updateToday > 0 ? ` · +${updateToday} phim hôm nay` : ''}
              </div>

              <h1 className="hero-title">{featured.name}</h1>
              <p className="hero-origin">{featured.origin_name}</p>

              <div className="badge-row">
                {featured.quality ? <span className="badge badge-accent">{featured.quality}</span> : null}
                {featured.lang ? <span className="badge badge-teal">{featured.lang}</span> : null}
                {featured.year ? <span className="badge">{featured.year}</span> : null}
                {featured.episode_current ? <span className="badge">{featured.episode_current}</span> : null}
                {featured.tmdb?.vote_average ? (
                  <span className="badge badge-gold">
                    <Star size={12} fill="currentColor" aria-hidden="true" />
                    TMDB {featured.tmdb.vote_average.toFixed(1)}
                  </span>
                ) : null}
                {featured.category?.slice(0, 3).map((cat) => (
                  <Link key={cat.slug} to={`/the-loai/${cat.slug}`} className="badge">
                    {cat.name}
                  </Link>
                ))}
              </div>

              <div className="hero-actions">
                <Link to={`/phim/${featured.slug}`} className="btn btn-primary">
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                  Xem ngay
                </Link>
                <Link to={`/phim/${featured.slug}#info`} className="btn btn-secondary">
                  <Info size={18} aria-hidden="true" />
                  Chi tiết phim
                </Link>
                <button type="button" className="btn btn-ghost" onClick={handleRefreshAll}>
                  <RefreshCw size={16} aria-hidden="true" />
                  Làm mới
                </button>
              </div>
            </div>

            {heroItems.length > 1 ? (
              <div className="hero-thumbs" role="group" aria-label="Chọn phim nổi bật">
                {heroItems.map((item, idx) => (
                  <button
                    key={item._id || item.slug}
                    type="button"
                    className={`hero-thumb-btn${idx === heroIndex ? ' active' : ''}`}
                    aria-label={`Xem trước ${item.name}`}
                    aria-pressed={idx === heroIndex}
                    onClick={() => setHeroIndex(idx)}
                  >
                    <img
                      src={item.thumb_url || item.poster_url}
                      alt=""
                      fetchPriority="low"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : loadingNew ? (
        <section className="hero">
          <div className="container hero-content">
            <div style={{ inlineSize: '100%', maxInlineSize: '36rem' }}>
              <div className="skeleton" style={{ blockSize: '2.5rem', inlineSize: '75%', marginBlockEnd: 12 }} />
              <div className="skeleton" style={{ blockSize: '1.1rem', inlineSize: '45%', marginBlockEnd: 20 }} />
              <div className="skeleton" style={{ blockSize: '2.75rem', inlineSize: '12rem' }} />
            </div>
          </div>
        </section>
      ) : null}

      {error ? (
        <div className="container" style={{ marginBlockStart: '1.5rem' }}>
          <div className="state-box error">
            <strong>Lỗi kết nối API:</strong> {error}
            <div style={{ marginBlockStart: '0.75rem' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleRefreshAll}>
                Thử lại ngay
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Tiếp tục xem */}
      {history.length > 0 ? (
        <section className="section-block container">
          <div className="section-header">
            <h2 className="section-title">
              <Clock size={18} aria-hidden="true" />
              Tiếp Tục Xem
            </h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearWatchHistory}>
              <Trash2 size={14} aria-hidden="true" />
              Xóa lịch sử
            </button>
          </div>
          <div className="movie-grid">
            {history.slice(0, 6).map((item) => (
              <div key={item.slug} className="movie-card" style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="card-dismiss-btn"
                  aria-label={`Xóa ${item.name} khỏi lịch sử`}
                  onClick={() => removeWatchHistoryItem(item.slug)}
                >
                  <X size={13} aria-hidden="true" />
                </button>
                <Link to={`/phim/${item.slug}?tap=${encodeURIComponent(item.episodeSlug)}`}>
                  <div className="movie-poster-wrap">
                    <img
                      src={item.poster_url || item.thumb_url}
                      alt={item.name}
                      className="movie-poster"
                      loading="lazy"
                    />
                    <div className="poster-badges-bottom">
                      <span className="pill-tag red">{item.episodeName}</span>
                      {item.duration > 0 ? (
                        <span className="pill-tag">
                          {Math.min(100, Math.round((item.currentTime / item.duration) * 100))}%
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="movie-card-body">
                    <h3 className="movie-card-title">{item.name}</h3>
                    <p className="movie-card-sub">{item.serverName}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Danh sách yêu thích */}
      {watchlist.length > 0 ? (
        <MovieSection
          title="Phim Đã Lưu"
          movies={watchlist.slice(0, 6)}
          headerExtra={
            <span className="badge">
              <Bookmark size={12} aria-hidden="true" />
              {watchlist.length} phim
            </span>
          }
        />
      ) : null}

      {/* Phim mới cập nhật (hỗ trợ chọn v1 / v2 / v3 trực tiếp) */}
      <MovieSection
        title="Phim Mới Cập Nhật"
        to={`/moi-cap-nhat?version=${newVersion}`}
        movies={newMovies.slice(0, 12)}
        loading={loadingNew}
        headerExtra={
          <div style={{ display: 'inline-flex', gap: '0.35rem' }} role="group" aria-label="Phiên bản API phim mới">
            {(['v3', 'v2', 'v1'] as const).map((ver) => (
              <button
                key={ver}
                type="button"
                className={`chip${newVersion === ver ? ' active' : ''}`}
                onClick={() => setNewVersion(ver)}
              >
                API {ver.toUpperCase()}
              </button>
            ))}
          </div>
        }
      />

      {/* Các rail dưới fold chỉ fetch khi người dùng cuộn gần tới */}
      <LazyMovieRail title="Phim Chiếu Rạp" typeList="phim-chieu-rap" eager refreshKey={refreshKey} />
      <LazyMovieRail title="Phim Bộ Mới" typeList="phim-bo" refreshKey={refreshKey} />
      <LazyMovieRail title="Phim Lẻ Đặc Sắc" typeList="phim-le" refreshKey={refreshKey} />
      <LazyMovieRail title="Hoạt Hình / Anime" typeList="hoat-hinh" refreshKey={refreshKey} />
      <LazyMovieRail title="TV Shows" typeList="tv-shows" refreshKey={refreshKey} />
      <LazyMovieRail title="Phim Thuyết Minh" typeList="phim-thuyet-minh" refreshKey={refreshKey} />
    </>
  );
}
