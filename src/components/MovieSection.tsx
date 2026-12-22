import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { MovieSummary } from '../types/movie';
import { MovieCard, MovieGridSkeleton } from './MovieCard';

interface MovieSectionProps {
  title: string;
  to?: string;
  movies: MovieSummary[];
  loading?: boolean;
  skeletonCount?: number;
  headerExtra?: ReactNode;
}

export function MovieSection({
  title,
  to,
  movies,
  loading = false,
  skeletonCount = 12,
  headerExtra,
}: MovieSectionProps) {
  return (
    <section className="section-block container">
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="section-title">{title}</h2>
          {headerExtra}
        </div>
        {to ? (
          <Link to={to} className="section-more">
            Xem tất cả <ChevronRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      {loading ? (
        <MovieGridSkeleton count={skeletonCount} />
      ) : movies.length === 0 ? (
        <div className="state-box">Chưa có phim nào trong mục này.</div>
      ) : (
        <div className="movie-grid">
          {movies.map((movie) => (
            <MovieCard key={movie._id || movie.slug} movie={movie} />
          ))}
        </div>
      )}
    </section>
  );
}
