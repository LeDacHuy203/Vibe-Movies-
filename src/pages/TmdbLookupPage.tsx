import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Play, Search, Sparkles, Star } from 'lucide-react';
import { getMovieByTmdb } from '../api/movieApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { MovieDetailResponse, TmdbType } from '../types/movie';
import { extractPlainParagraphs } from '../utils/format';

const SAMPLES: ReadonlyArray<{ type: TmdbType; id: string; label: string }> = [
  { type: 'movie', id: '299534', label: 'Avengers: Endgame (movie/299534)' },
  { type: 'movie', id: '157336', label: 'Interstellar (movie/157336)' },
  { type: 'tv', id: '93405', label: 'Squid Game (tv/93405)' },
  { type: 'tv', id: '1399', label: 'Game of Thrones (tv/1399)' },
];

export function TmdbLookupPage() {
  useDocumentTitle('Tra cứu TMDB');
  const [tmdbType, setTmdbType] = useState<TmdbType>('movie');
  const [tmdbId, setTmdbId] = useState('299534');
  const [result, setResult] = useState<MovieDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runLookup = async (type: TmdbType, id: string) => {
    const cleanId = id.trim();
    if (!cleanId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await getMovieByTmdb(type, cleanId);
      if (!res.status || !res.movie) {
        throw new Error(res.msg || `Không tìm thấy phim ứng với TMDB ${type}/${cleanId}`);
      }
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tra cứu TMDB thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(tmdbType, tmdbId);
  };

  return (
    <div className="container">
      <div className="page-banner">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Sparkles size={24} color="var(--gold)" aria-hidden="true" />
          Tra cứu phim theo TMDB ID
        </h1>
        <p className="page-desc">
          Sử dụng trực tiếp endpoint <code style={{ color: 'var(--teal)' }}>GET /tmdb/{'{type}'}/{'{id}'}</code> để tìm phim lẻ (<code>movie</code>) hoặc phim bộ (<code>tv</code>) theo TMDB ID.
        </p>
      </div>

      <form className="filter-panel" onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="tmdb-type" className="field-label">
            Loại (type)
          </label>
          <select
            id="tmdb-type"
            className="field-control"
            value={tmdbType}
            onChange={(e) => setTmdbType(e.target.value as TmdbType)}
          >
            <option value="movie">movie (Phim lẻ)</option>
            <option value="tv">tv (Phim bộ / Series)</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="tmdb-id" className="field-label">
            TMDB ID
          </label>
          <input
            id="tmdb-id"
            type="text"
            className="field-control"
            placeholder="Ví dụ: 299534"
            value={tmdbId}
            onChange={(e) => setTmdbId(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Search size={16} aria-hidden="true" />
          {loading ? 'Đang tra cứu...' : 'Tra cứu phim'}
        </button>
      </form>

      <div className="mobile-chips" style={{ marginBlockEnd: '1.5rem' }}>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
          Thử nhanh:
        </span>
        {SAMPLES.map((s) => (
          <button
            key={`${s.type}-${s.id}`}
            type="button"
            className="chip"
            onClick={() => {
              setTmdbType(s.type);
              setTmdbId(s.id);
              void runLookup(s.type, s.id);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error ? <div className="state-box error">{error}</div> : null}

      {result?.movie ? (
        <div className="detail-layout" style={{ marginBlockStart: 0 }}>
          <img
            src={result.movie.poster_url || result.movie.thumb_url}
            alt={result.movie.name}
            className="detail-poster"
          />
          <div className="detail-card">
            <h2 style={{ margin: '0 0 0.25rem' }}>{result.movie.name}</h2>
            <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)' }}>
              {result.movie.origin_name} ({result.movie.year})
            </p>
            <div className="badge-row">
              {result.movie.quality ? <span className="badge badge-accent">{result.movie.quality}</span> : null}
              {result.movie.lang ? <span className="badge badge-teal">{result.movie.lang}</span> : null}
              {result.movie.tmdb?.vote_average ? (
                <span className="badge badge-gold">
                  <Star size={12} fill="currentColor" aria-hidden="true" />
                  TMDB {result.movie.tmdb.vote_average.toFixed(1)}
                </span>
              ) : null}
              <span className="badge">
                {result.episodes?.reduce((sum, s) => sum + s.server_data.length, 0) ?? 0} nguồn tập
              </span>
            </div>

            {extractPlainParagraphs(result.movie.content)
              .slice(0, 2)
              .map((p, i) => (
                <p key={i} style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {p}
                </p>
              ))}

            <div style={{ display: 'flex', gap: '0.75rem', marginBlockStart: '1.25rem', flexWrap: 'wrap' }}>
              <Link to={`/phim/${result.movie.slug}`} className="btn btn-primary">
                <Play size={16} fill="currentColor" aria-hidden="true" />
                Mở trang xem phim (/phim/{result.movie.slug})
              </Link>
              <Link to={`/tmdb/${tmdbType}/${tmdbId}`} className="btn btn-secondary">
                Xem trực tiếp qua route /tmdb/{tmdbType}/{tmdbId}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
