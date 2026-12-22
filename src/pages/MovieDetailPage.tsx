import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  Eye,
  Film,
  Search,
  Server,
  Star,
  Youtube,
} from 'lucide-react';
import { getMovieByTmdb, getMovieDetail } from '../api/movieApi';
import { TrailerDialog } from '../components/TrailerDialog';
import { VideoPlayer } from '../components/VideoPlayer';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { MovieDetailResponse, TmdbType } from '../types/movie';
import { extractPlainParagraphs, formatNumber, formatRelativeDate } from '../utils/format';
import {
  getMovieHistory,
  isInWatchlist,
  saveWatchProgress,
  toggleWatchlist,
} from '../utils/storage';

interface MovieDetailPageProps {
  source?: 'slug' | 'tmdb';
}

export function MovieDetailPage({ source = 'slug' }: MovieDetailPageProps) {
  const { slug, type, id } = useParams<{ slug?: string; type?: string; id?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [detail, setDetail] = useState<MovieDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [serverIdx, setServerIdx] = useState(0);
  const [episodeSlug, setEpisodeSlug] = useState<string>(searchParams.get('tap') || '');
  const [episodeFilter, setEpisodeFilter] = useState('');
  const [saved, setSaved] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const lastSavedRef = useRef<number>(0);

  useDocumentTitle(detail?.movie ? `${detail.movie.name} (${detail.movie.year || ''})` : 'Chi tiết phim');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const request =
      source === 'tmdb'
        ? getMovieByTmdb((type === 'tv' ? 'tv' : 'movie') as TmdbType, id || '', {
            signal: controller.signal,
          })
        : getMovieDetail(slug || '', { signal: controller.signal });

    request
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!res.status || !res.movie) {
          throw new Error(res.msg || 'Không tìm thấy thông tin phim này.');
        }
        setDetail(res);
        setSaved(isInWatchlist(res.movie.slug));

        const requestedTap = searchParams.get('tap');
        const history = getMovieHistory(res.movie.slug);
        const targetSlug = requestedTap || history?.episodeSlug;

        let foundServer = 0;
        let foundEp = res.episodes?.[0]?.server_data?.[0]?.slug || '';

        if (targetSlug && Array.isArray(res.episodes)) {
          for (let s = 0; s < res.episodes.length; s++) {
            const match = res.episodes[s].server_data.find((ep) => ep.slug === targetSlug);
            if (match) {
              foundServer = s;
              foundEp = match.slug;
              break;
            }
          }
        }
        setServerIdx(foundServer);
        setEpisodeSlug(foundEp);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Lỗi tải chi tiết phim.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [source, slug, type, id]);

  const servers = detail?.episodes ?? [];
  const currentServer = servers[serverIdx] ?? servers[0];
  const episodes = currentServer?.server_data ?? [];

  const filteredEpisodes = useMemo(() => {
    const q = episodeFilter.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter(
      (ep) => ep.name.toLowerCase().includes(q) || ep.slug.toLowerCase().includes(q),
    );
  }, [episodes, episodeFilter]);

  const currentEpIndex = useMemo(() => {
    const idx = episodes.findIndex((ep) => ep.slug === episodeSlug);
    return idx >= 0 ? idx : 0;
  }, [episodes, episodeSlug]);

  const currentEpisode = episodes[currentEpIndex] ?? null;

  const initialTime = useMemo(() => {
    if (!detail?.movie || !currentEpisode) return 0;
    const h = getMovieHistory(detail.movie.slug);
    return h && h.episodeSlug === currentEpisode.slug ? h.currentTime : 0;
  }, [detail?.movie, currentEpisode]);

  const selectEpisode = (epSlug: string) => {
    setEpisodeSlug(epSlug);
    setSearchParams({ tap: epSlug }, { replace: true });
  };

  const handleProgress = useCallback(
    (currentTime: number, duration: number) => {
      if (!detail?.movie || !currentEpisode) return;
      const now = Date.now();
      if (now - lastSavedRef.current < 5000) return;
      lastSavedRef.current = now;
      saveWatchProgress({
        slug: detail.movie.slug,
        name: detail.movie.name,
        origin_name: detail.movie.origin_name,
        poster_url: detail.movie.poster_url,
        thumb_url: detail.movie.thumb_url,
        episodeSlug: currentEpisode.slug,
        episodeName: currentEpisode.name,
        serverName: currentServer?.server_name || 'Server',
        currentTime,
        duration,
        updatedAt: now,
      });
    },
    [detail?.movie, currentEpisode, currentServer?.server_name],
  );

  const paragraphs = useMemo(
    () => extractPlainParagraphs(detail?.movie?.content),
    [detail?.movie?.content],
  );

  if (loading) {
    return (
      <div className="container" style={{ paddingBlockStart: '1.5rem' }}>
        <div className="skeleton" style={{ aspectRatio: '16 / 9', inlineSize: '100%', borderRadius: 'var(--radius-lg)' }} />
        <div className="skeleton" style={{ blockSize: '8rem', marginBlockStart: '1.25rem', borderRadius: 'var(--radius-lg)' }} />
      </div>
    );
  }

  if (error || !detail?.movie) {
    return (
      <div className="container" style={{ paddingBlockStart: '2rem' }}>
        <div className="state-box error">
          <h1 style={{ marginTop: 0 }}>Không tải được phim</h1>
          <p>{error || 'Dữ liệu phim trống.'}</p>
          <Link to="/" className="btn btn-primary" style={{ marginBlockStart: '0.75rem' }}>
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const { movie } = detail;

  return (
    <div className="container" style={{ paddingBlockStart: '1.5rem' }}>
      {/* Breadcrumb */}
      <nav aria-label="Đường dẫn" style={{ marginBlockEnd: '1rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        <Link to="/" style={{ color: 'var(--text-secondary)' }}>
          Trang chủ
        </Link>{' '}
        /{' '}
        {movie.category?.[0] ? (
          <>
            <Link to={`/the-loai/${movie.category[0].slug}`} style={{ color: 'var(--text-secondary)' }}>
              {movie.category[0].name}
            </Link>{' '}
            /{' '}
          </>
        ) : null}
        <span style={{ color: 'var(--text-primary)' }}>{movie.name}</span>
      </nav>

      {/* Video Player */}
      <VideoPlayer
        episode={currentEpisode}
        poster={movie.thumb_url || movie.poster_url}
        initialTime={initialTime}
        hasPrev={currentEpIndex > 0}
        hasNext={currentEpIndex < episodes.length - 1}
        onPrev={() => {
          if (currentEpIndex > 0) selectEpisode(episodes[currentEpIndex - 1].slug);
        }}
        onNext={() => {
          if (currentEpIndex < episodes.length - 1) selectEpisode(episodes[currentEpIndex + 1].slug);
        }}
        onProgress={handleProgress}
      />

      {/* Server & Episode Selector */}
      {servers.length > 0 ? (
        <section className="episode-panel" aria-label="Chọn server và tập phim">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBlockEnd: '1rem' }}>
            <div className="server-tabs" role="tablist" aria-label="Nguồn phát" style={{ marginBlockEnd: 0 }}>
              {servers.map((srv, idx) => (
                <button
                  key={srv.server_name}
                  type="button"
                  role="tab"
                  aria-selected={idx === serverIdx}
                  className={`chip${idx === serverIdx ? ' active' : ''}`}
                  onClick={() => {
                    setServerIdx(idx);
                    setEpisodeFilter('');
                    const matched = srv.server_data.find((e) => e.slug === episodeSlug);
                    const target = matched ?? srv.server_data[0];
                    if (target) selectEpisode(target.slug);
                  }}
                >
                  <Server size={13} aria-hidden="true" />
                  {srv.server_name} ({srv.server_data.length})
                </button>
              ))}
            </div>

            {episodes.length > 18 ? (
              <div style={{ position: 'relative', minInlineSize: '12rem' }}>
                <Search
                  size={14}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    insetInlineStart: '0.7rem',
                    insetBlockStart: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="search"
                  className="field-control"
                  style={{ paddingInlineStart: '2rem', paddingBlock: '0.4rem', fontSize: '0.82rem' }}
                  placeholder="Tìm nhanh tập (vd: 15)..."
                  aria-label="Tìm tập phim"
                  value={episodeFilter}
                  onChange={(e) => setEpisodeFilter(e.target.value)}
                />
              </div>
            ) : null}
          </div>

          <div className="episode-grid">
            {filteredEpisodes.map((ep) => (
              <button
                key={`${currentServer.server_name}-${ep.slug}`}
                type="button"
                className={`ep-btn${ep.slug === currentEpisode?.slug ? ' active' : ''}`}
                title={ep.filename || ep.name}
                onClick={() => selectEpisode(ep.slug)}
              >
                {ep.name}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Movie Metadata */}
      <section id="info" className="detail-layout" aria-label="Thông tin chi tiết phim">
        <div>
          <img
            src={movie.poster_url || movie.thumb_url}
            alt={movie.name}
            className="detail-poster"
            width={300}
            height={450}
          />
        </div>

        <div className="detail-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '1rem', alignItems: 'start' }}>
            <div>
              <h1 style={{ margin: '0 0 0.25rem', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)' }}>
                {movie.name}
              </h1>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1rem' }}>
                {movie.origin_name}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${saved ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSaved(toggleWatchlist(movie))}
              >
                {saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                {saved ? 'Đã lưu' : 'Lưu phim'}
              </button>

              {movie.trailer_url ? (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setTrailerOpen(true)}
                >
                  <Youtube size={16} aria-hidden="true" />
                  Xem Trailer
                </button>
              ) : null}
            </div>
          </div>

          <div className="badge-row" style={{ marginBlockStart: '1rem', marginBlockEnd: 0 }}>
            {movie.quality ? <span className="badge badge-accent">{movie.quality}</span> : null}
            {movie.lang ? <span className="badge badge-teal">{movie.lang}</span> : null}
            {movie.episode_current ? <span className="badge">{movie.episode_current}</span> : null}
            {movie.year ? (
              <Link to={`/nam/${movie.year}`} className="badge">
                <Calendar size={12} aria-hidden="true" /> {movie.year}
              </Link>
            ) : null}
            {movie.time ? (
              <span className="badge">
                <Clock size={12} aria-hidden="true" /> {movie.time}
              </span>
            ) : null}
            {movie.view ? (
              <span className="badge">
                <Eye size={12} aria-hidden="true" /> {formatNumber(movie.view)} lượt xem
              </span>
            ) : null}
            {movie.tmdb?.vote_average ? (
              <Link
                to={movie.tmdb.id && movie.tmdb.type ? `/tmdb/${movie.tmdb.type}/${movie.tmdb.id}` : '/tmdb'}
                className="badge badge-gold"
              >
                <Star size={12} fill="currentColor" aria-hidden="true" />
                TMDB {movie.tmdb.vote_average.toFixed(1)} ({formatNumber(movie.tmdb.vote_count)})
              </Link>
            ) : null}
            {movie.imdb?.id ? (
              <span className="badge">
                IMDb {movie.imdb.id}
                {movie.imdb.vote_average ? ` · ${movie.imdb.vote_average}` : ''}
              </span>
            ) : null}
          </div>

          <div className="meta-table">
            <div className="meta-row">
              <strong>Trạng thái:</strong>
              <span>{movie.episode_current || movie.status}</span>
            </div>
            <div className="meta-row">
              <strong>Tổng số tập:</strong>
              <span>{movie.episode_total || 'Đang cập nhật'}</span>
            </div>
            <div className="meta-row">
              <strong>Đạo diễn:</strong>
              <span>{movie.director?.filter(Boolean).join(', ') || 'Đang cập nhật'}</span>
            </div>
            <div className="meta-row">
              <strong>Cập nhật:</strong>
              <span>{formatRelativeDate(movie.modified?.time) || '—'}</span>
            </div>
            <div className="meta-row" style={{ gridColumn: '1 / -1' }}>
              <strong>Diễn viên:</strong>
              <span>{movie.actor?.filter(Boolean).join(', ') || 'Đang cập nhật'}</span>
            </div>
            <div className="meta-row" style={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
              <strong>Thể loại:</strong>
              {movie.category?.map((c) => (
                <Link key={c.slug} to={`/the-loai/${c.slug}`} className="chip">
                  {c.name}
                </Link>
              ))}
            </div>
            <div className="meta-row" style={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
              <strong>Quốc gia:</strong>
              {movie.country?.map((c) => (
                <Link key={c.slug} to={`/quoc-gia/${c.slug}`} className="chip">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 style={{ fontSize: '1rem', marginBlock: '0 0.6rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Film size={16} color="var(--accent-hover)" aria-hidden="true" />
              Nội dung phim
            </h2>
            {paragraphs.length > 0 ? (
              paragraphs.map((p, idx) => (
                <p key={idx} style={{ color: 'var(--text-secondary)', marginBlock: '0 0.65rem' }}>
                  {p}
                </p>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Chưa có mô tả nội dung.</p>
            )}
          </div>
        </div>
      </section>

      <TrailerDialog
        open={trailerOpen}
        title={movie.name}
        trailerUrl={movie.trailer_url}
        onClose={() => setTrailerOpen(false)}
      />
    </div>
  );
}
