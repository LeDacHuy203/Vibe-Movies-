import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { MOVIE_IMG_CDN } from '../api/httpClient';
import {
  AVAILABLE_YEARS,
  getMovieList,
  getMoviesByCategory,
  getMoviesByCountry,
  getMoviesByYear,
  getNewMovies,
  MOVIE_LIST_OPTIONS,
  searchMovies,
} from '../api/movieApi';
import { MovieCard, MovieGridSkeleton } from '../components/MovieCard';
import { Pagination } from '../components/Pagination';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTaxonomy } from '../hooks/useTaxonomy';
import type {
  MovieFilterParams,
  NewMoviesVersion,
  NormalizedMoviePage,
  SortField,
  SortLang,
  SortType,
} from '../types/movie';
import { formatNumber } from '../utils/format';

export type CatalogMode = 'list' | 'category' | 'country' | 'year' | 'search' | 'new';

interface CatalogPageProps {
  mode: CatalogMode;
}

export function CatalogPage({ mode }: CatalogPageProps) {
  const { slug, type, year: yearParam } = useParams<{
    slug?: string;
    type?: string;
    year?: string;
  }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, countries } = useTaxonomy();

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const sortField = (searchParams.get('sort_field') as SortField) || 'modified.time';
  const sortType = (searchParams.get('sort_type') as SortType) || 'desc';
  const sortLang = (searchParams.get('sort_lang') as SortLang) || '';
  const category = searchParams.get('category') || '';
  const country = searchParams.get('country') || '';
  const yearFilter = searchParams.get('year') || '';
  const limit = Math.min(64, Math.max(6, Number(searchParams.get('limit')) || 24));
  const keyword = searchParams.get('keyword') || '';
  const version = (searchParams.get('version') as NewMoviesVersion) || 'v3';

  const [searchDraft, setSearchDraft] = useState(keyword);
  const [data, setData] = useState<NormalizedMoviePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useDocumentTitle(data?.title || 'Danh sách phim');

  useEffect(() => {
    setSearchDraft(keyword);
  }, [keyword]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    const next = new URLSearchParams();
    if (mode === 'search' && keyword) next.set('keyword', keyword);
    if (mode === 'new') next.set('version', version);
    setSearchParams(next);
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const filterParams: MovieFilterParams = {
      page,
      sort_field: sortField,
      sort_type: sortType,
      sort_lang: sortLang,
      category: mode === 'category' ? undefined : category || undefined,
      country: mode === 'country' ? undefined : country || undefined,
      year: mode === 'year' ? undefined : yearFilter || undefined,
      limit,
    };

    let request: Promise<NormalizedMoviePage>;

    if (mode === 'new') {
      request = getNewMovies(page, version, { signal: controller.signal }).then((res) => ({
        title: `Phim Mới Cập Nhật (${version.toUpperCase()})`,
        items: res.items,
        pagination: res.pagination,
        cdnImageDomain: MOVIE_IMG_CDN,
        breadCrumb: [],
      }));
    } else if (mode === 'list') {
      request = getMovieList(type || 'phim-bo', filterParams, { signal: controller.signal });
    } else if (mode === 'category') {
      request = getMoviesByCategory(slug || 'hanh-dong', filterParams, { signal: controller.signal });
    } else if (mode === 'country') {
      request = getMoviesByCountry(slug || 'han-quoc', filterParams, { signal: controller.signal });
    } else if (mode === 'year') {
      request = getMoviesByYear(yearParam || new Date().getFullYear(), filterParams, {
        signal: controller.signal,
      });
    } else {
      if (!keyword.trim()) {
        setData({
          title: 'Tìm kiếm phim',
          items: [],
          pagination: { totalItems: 0, totalItemsPerPage: limit, currentPage: 1, totalPages: 0 },
          cdnImageDomain: MOVIE_IMG_CDN,
          breadCrumb: [],
        });
        setLoading(false);
        return () => controller.abort();
      }
      request = searchMovies(keyword, filterParams, { signal: controller.signal });
    }

    request
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách phim.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [mode, type, slug, yearParam, page, sortField, sortType, sortLang, category, country, yearFilter, limit, keyword, version]);

  const handleSearchForm = (e: FormEvent) => {
    e.preventDefault();
    updateParam('keyword', searchDraft.trim());
  };

  const endpointPreview = (() => {
    if (mode === 'new') return `/danh-sach/phim-moi-cap-nhat${version === 'v1' ? '' : `-${version}`}?page=${page}`;
    if (mode === 'list') return `/v1/api/danh-sach/${type || 'phim-bo'}`;
    if (mode === 'category') return `/v1/api/the-loai/${slug}`;
    if (mode === 'country') return `/v1/api/quoc-gia/${slug}`;
    if (mode === 'year') return `/v1/api/nam/${yearParam}`;
    return `/v1/api/tim-kiem?keyword=${encodeURIComponent(keyword)}`;
  })();

  return (
    <div className="container">
      <div className="page-banner">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div>
            <h1 className="page-title">{data?.title || 'Đang tải...'}</h1>
            <p className="page-desc">
              Endpoint: <code style={{ color: 'var(--teal)' }}>{endpointPreview}</code>
              {data?.pagination?.totalItems
                ? ` · Tổng ${formatNumber(data.pagination.totalItems)} phim (Trang ${data.pagination.currentPage}/${data.pagination.totalPages})`
                : ''}
            </p>
          </div>

          {mode === 'new' ? (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {(['v3', 'v2', 'v1'] as const).map((ver) => (
                <button
                  key={ver}
                  type="button"
                  className={`chip${version === ver ? ' active' : ''}`}
                  onClick={() => updateParam('version', ver)}
                >
                  API {ver.toUpperCase()}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Form tìm kiếm riêng ở trang Search */}
      {mode === 'search' ? (
        <form
          onSubmit={handleSearchForm}
          style={{ display: 'flex', gap: '0.6rem', marginBlockEnd: '1.25rem', flexWrap: 'wrap' }}
        >
          <input
            type="search"
            className="field-control"
            style={{ flex: '1 1 18rem' }}
            placeholder="Nhập từ khóa tên phim (tiếng Việt hoặc tiếng Anh)..."
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={16} aria-hidden="true" />
            Tìm kiếm
          </button>
        </form>
      ) : null}

      {/* Bộ lọc đầy đủ tham số v1 API */}
      {mode !== 'new' ? (
        <section className="filter-panel" aria-label="Bộ lọc phim">
          <div className="field-group">
            <label htmlFor="f-sort-field" className="field-label">
              Sắp xếp theo
            </label>
            <select
              id="f-sort-field"
              className="field-control"
              value={sortField}
              onChange={(e) => updateParam('sort_field', e.target.value)}
            >
              <option value="modified.time">Mới cập nhật</option>
              <option value="year">Năm phát hành</option>
              <option value="_id">Mới đăng tải (_id)</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="f-sort-type" className="field-label">
              Thứ tự
            </label>
            <select
              id="f-sort-type"
              className="field-control"
              value={sortType}
              onChange={(e) => updateParam('sort_type', e.target.value)}
            >
              <option value="desc">Giảm dần (Mới nhất)</option>
              <option value="asc">Tăng dần (Cũ nhất)</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="f-lang" className="field-label">
              Ngôn ngữ
            </label>
            <select
              id="f-lang"
              className="field-control"
              value={sortLang}
              onChange={(e) => updateParam('sort_lang', e.target.value)}
            >
              <option value="">Tất cả ngôn ngữ</option>
              <option value="vietsub">Vietsub</option>
              <option value="thuyet-minh">Thuyết minh</option>
              <option value="long-tieng">Lồng tiếng</option>
            </select>
          </div>

          {mode !== 'category' ? (
            <div className="field-group">
              <label htmlFor="f-category" className="field-label">
                Thể loại
              </label>
              <select
                id="f-category"
                className="field-control"
                value={category}
                onChange={(e) => updateParam('category', e.target.value)}
              >
                <option value="">Tất cả thể loại</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {mode !== 'country' ? (
            <div className="field-group">
              <label htmlFor="f-country" className="field-label">
                Quốc gia
              </label>
              <select
                id="f-country"
                className="field-control"
                value={country}
                onChange={(e) => updateParam('country', e.target.value)}
              >
                <option value="">Tất cả quốc gia</option>
                {countries.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {mode !== 'year' ? (
            <div className="field-group">
              <label htmlFor="f-year" className="field-label">
                Năm
              </label>
              <select
                id="f-year"
                className="field-control"
                value={yearFilter}
                onChange={(e) => updateParam('year', e.target.value)}
              >
                <option value="">Tất cả năm</option>
                {AVAILABLE_YEARS.slice(0, 45).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="field-group">
            <label htmlFor="f-limit" className="field-label">
              Số phim / trang
            </label>
            <select
              id="f-limit"
              className="field-control"
              value={limit}
              onChange={(e) => updateParam('limit', e.target.value)}
            >
              <option value={12}>12 phim</option>
              <option value={24}>24 phim</option>
              <option value={36}>36 phim</option>
              <option value={48}>48 phim</option>
              <option value={64}>64 phim</option>
            </select>
          </div>

          <button type="button" className="btn btn-ghost" onClick={resetFilters}>
            <RotateCcw size={15} aria-hidden="true" />
            Đặt lại
          </button>
        </section>
      ) : null}

      {/* Quick switcher cho danh sách */}
      {mode === 'list' ? (
        <div className="mobile-chips" style={{ marginBlockEnd: '1.25rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', color: 'var(--text-muted)', marginInlineEnd: 4 }}>
            <Filter size={13} aria-hidden="true" /> Chuyển nhanh:
          </span>
          {MOVIE_LIST_OPTIONS.map((opt) => (
            <Link
              key={opt.slug}
              to={`/danh-sach/${opt.slug}`}
              className={`chip${opt.slug === type ? ' active' : ''}`}
            >
              {opt.shortLabel}
            </Link>
          ))}
        </div>
      ) : null}

      {error ? (
        <div className="state-box error">{error}</div>
      ) : loading ? (
        <MovieGridSkeleton count={18} />
      ) : !data || data.items.length === 0 ? (
        <div className="state-box">
          {mode === 'search' && !keyword
            ? 'Hãy nhập từ khóa ở trên để tìm phim.'
            : 'Không tìm thấy bộ phim nào khớp điều kiện lọc hiện tại.'}
        </div>
      ) : (
        <>
          <div className="movie-grid">
            {data.items.map((movie) => (
              <MovieCard key={movie._id || movie.slug} movie={movie} />
            ))}
          </div>

          <Pagination
            currentPage={data.pagination.currentPage || page}
            totalPages={data.pagination.totalPages || 1}
            onPageChange={(nextPage) => updateParam('page', String(nextPage))}
          />
        </>
      )}
    </div>
  );
}
