import { useEffect, useState } from 'react';
import { getMovieList } from '../api/movieApi';
import { useInView } from '../hooks/useInView';
import type { MovieListType, MovieSummary } from '../types/movie';
import { MovieSection } from './MovieSection';

interface LazyMovieRailProps {
  title: string;
  typeList: MovieListType;
  limit?: number;
  eager?: boolean;
  refreshKey?: number;
}

/**
 * Rail phim chỉ gọi API khi sắp đi vào viewport (IntersectionObserver),
 * giảm tải đồng thời ở màn hình đầu và ưu tiên băng thông cho Hero LCP.
 */
export function LazyMovieRail({
  title,
  typeList,
  limit = 12,
  eager = false,
  refreshKey = 0,
}: LazyMovieRailProps) {
  const { ref, inView } = useInView('320px 0px');
  const shouldLoad = eager || inView;
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shouldLoad) return;
    const controller = new AbortController();
    setLoading(true);

    getMovieList(typeList, { page: 1, limit }, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setMovies(res.items);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMovies([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [shouldLoad, typeList, limit, refreshKey]);

  return (
    <div ref={ref}>
      <MovieSection
        title={title}
        to={`/danh-sach/${typeList}`}
        movies={movies}
        loading={!shouldLoad || loading}
        skeletonCount={limit}
      />
    </div>
  );
}
