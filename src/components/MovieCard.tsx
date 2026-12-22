import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Star } from 'lucide-react';
import { prefetchMovieDetail } from '../api/movieApi';
import type { MovieSummary } from '../types/movie';

interface MovieCardProps {
  movie: MovieSummary;
  priority?: boolean;
}

export const MovieCard = memo(function MovieCard({ movie, priority = false }: MovieCardProps) {
  const primaryImg = movie.poster_url || movie.thumb_url;
  const fallbackImg = movie.poster_url && movie.thumb_url && movie.thumb_url !== movie.poster_url
    ? movie.thumb_url
    : '';
  const [imgSrc, setImgSrc] = useState(primaryImg);
  const [failed, setFailed] = useState(!primaryImg);
  const hoverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setImgSrc(primaryImg);
    setFailed(!primaryImg);
  }, [primaryImg]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const schedulePrefetch = () => {
    if (hoverTimerRef.current !== null) return;
    hoverTimerRef.current = window.setTimeout(() => {
      prefetchMovieDetail(movie.slug);
      hoverTimerRef.current = null;
    }, 150);
  };

  const cancelPrefetch = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleImgError = () => {
    if (fallbackImg && imgSrc !== fallbackImg) {
      setImgSrc(fallbackImg);
    } else {
      setFailed(true);
    }
  };

  const rating = movie.tmdb?.vote_average ? movie.tmdb.vote_average.toFixed(1) : null;

  return (
    <Link
      to={`/phim/${movie.slug}`}
      className="movie-card"
      onMouseEnter={schedulePrefetch}
      onMouseLeave={cancelPrefetch}
      onFocus={schedulePrefetch}
      onBlur={cancelPrefetch}
    >
      <div className="movie-poster-wrap">
        {!failed && imgSrc ? (
          <img
            src={imgSrc}
            alt={movie.name}
            className="movie-poster"
            loading={priority ? undefined : 'lazy'}
            decoding="async"
            width={300}
            height={450}
            onError={handleImgError}
          />
        ) : (
          <div className="poster-fallback" aria-hidden="true">
            <Film size={28} />
          </div>
        )}

        <div className="poster-badges-top">
          {movie.quality ? <span className="pill-tag red">{movie.quality}</span> : <span />}
          {rating && Number(rating) > 0 ? (
            <span className="pill-tag gold" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Star size={11} fill="currentColor" aria-hidden="true" />
              {rating}
            </span>
          ) : null}
        </div>

        <div className="poster-badges-bottom">
          {movie.episode_current ? (
            <span className="pill-tag">{movie.episode_current}</span>
          ) : movie.year ? (
            <span className="pill-tag">{movie.year}</span>
          ) : (
            <span />
          )}
          {movie.lang ? <span className="pill-tag">{movie.lang}</span> : null}
        </div>
      </div>

      <div className="movie-card-body">
        <h3 className="movie-card-title" title={movie.name}>
          {movie.name}
        </h3>
        <p className="movie-card-sub" title={movie.origin_name}>
          {movie.origin_name}
          {movie.year ? ` · ${movie.year}` : ''}
        </p>
      </div>
    </Link>
  );
});

export function MovieGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="movie-grid" aria-busy="true" aria-label="Đang tải danh sách phim">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="movie-card" aria-hidden="true">
          <div className="movie-poster-wrap skeleton" />
          <div className="movie-card-body">
            <div className="skeleton" style={{ blockSize: '1rem', inlineSize: '85%' }} />
            <div className="skeleton" style={{ blockSize: '0.75rem', inlineSize: '60%', marginBlockStart: 4 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
