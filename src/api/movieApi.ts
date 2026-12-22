import { fetchJson, MOVIE_API_BASE_URL, MOVIE_IMG_CDN, prefetchJson, type FetchJsonOptions } from './httpClient';
import type {
  MovieDetailResponse,
  MovieFilterParams,
  MovieListType,
  MovieSummary,
  NewMoviesResponse,
  NewMoviesVersion,
  NormalizedMoviePage,
  TaxonomyItem,
  TmdbType,
  V1ListResponse,
} from '../types/movie';

export const MOVIE_LIST_OPTIONS: ReadonlyArray<{
  slug: MovieListType;
  label: string;
  shortLabel: string;
}> = [
  { slug: 'phim-bo', label: 'Phim Bộ', shortLabel: 'Phim Bộ' },
  { slug: 'phim-le', label: 'Phim Lẻ', shortLabel: 'Phim Lẻ' },
  { slug: 'hoat-hinh', label: 'Hoạt Hình', shortLabel: 'Hoạt Hình' },
  { slug: 'tv-shows', label: 'TV Shows', shortLabel: 'TV Shows' },
  { slug: 'phim-chieu-rap', label: 'Phim Chiếu Rạp', shortLabel: 'Chiếu Rạp' },
  { slug: 'phim-sap-chieu', label: 'Phim Sắp Chiếu', shortLabel: 'Sắp Chiếu' },
  { slug: 'phim-vietsub', label: 'Phim Vietsub', shortLabel: 'Vietsub' },
  { slug: 'phim-thuyet-minh', label: 'Phim Thuyết Minh', shortLabel: 'Thuyết Minh' },
  { slug: 'phim-long-tieng', label: 'Phim Lồng Tiếng', shortLabel: 'Lồng Tiếng' },
  { slug: 'subteam', label: 'Phim Subteam', shortLabel: 'Subteam' },
];

export const AVAILABLE_YEARS: readonly number[] = Array.from(
  { length: new Date().getFullYear() - 1970 + 1 },
  (_, idx) => new Date().getFullYear() - idx,
);

function buildFilterQuery(params: MovieFilterParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page && params.page > 0) qs.set('page', String(params.page));
  if (params.sort_field) qs.set('sort_field', params.sort_field);
  if (params.sort_type) qs.set('sort_type', params.sort_type);
  if (params.sort_lang) qs.set('sort_lang', params.sort_lang);
  if (params.category) qs.set('category', params.category);
  if (params.country) qs.set('country', params.country);
  if (params.year !== undefined && params.year !== '') qs.set('year', String(params.year));
  if (params.limit && params.limit > 0) qs.set('limit', String(Math.min(params.limit, 64)));
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function resolveImageUrl(
  path: string | undefined | null,
  cdnDomain: string = MOVIE_IMG_CDN,
): string {
  if (!path) return '';
  const trimmed = path.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = (cdnDomain || MOVIE_IMG_CDN).replace(/\/+$/, '');
  const cleanPath = trimmed.replace(/^\/+/, '');
  return base ? `${base}/${cleanPath}` : cleanPath;
}

export function getWebpProxyUrl(imageUrl: string): string {
  const full = resolveImageUrl(imageUrl);
  if (!full || !MOVIE_API_BASE_URL) return full;
  return `${MOVIE_API_BASE_URL}/image.php?url=${encodeURIComponent(full)}`;
}

function normalizeItems(items: MovieSummary[] | undefined, cdnDomain: string): MovieSummary[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    ...item,
    poster_url: resolveImageUrl(item.poster_url, cdnDomain),
    thumb_url: resolveImageUrl(item.thumb_url, cdnDomain),
  }));
}

function normalizeV1Response(res: V1ListResponse, fallbackTitle: string): NormalizedMoviePage {
  const data = res?.data;
  const cdn = data?.APP_DOMAIN_CDN_IMAGE || MOVIE_IMG_CDN;
  const pagination = data?.params?.pagination ?? {
    totalItems: data?.items?.length ?? 0,
    totalItemsPerPage: 24,
    currentPage: 1,
    totalPages: 1,
  };

  return {
    title: data?.titlePage || fallbackTitle,
    items: normalizeItems(data?.items, cdn),
    pagination,
    cdnImageDomain: cdn,
    breadCrumb: data?.breadCrumb ?? [],
    seo: data?.seoOnPage,
  };
}

export async function getNewMovies(
  page = 1,
  version: NewMoviesVersion = 'v3',
  options?: FetchJsonOptions,
): Promise<NewMoviesResponse> {
  const suffix = version === 'v1' ? '' : `-${version}`;
  const res = await fetchJson<NewMoviesResponse>(
    `/danh-sach/phim-moi-cap-nhat${suffix}?page=${page}`,
    { cacheTtlMs: 60_000, ...options },
  );
  return {
    ...res,
    items: normalizeItems(res.items, MOVIE_IMG_CDN),
  };
}

export const getNewMoviesV1 = (page = 1, options?: FetchJsonOptions) =>
  getNewMovies(page, 'v1', options);
export const getNewMoviesV2 = (page = 1, options?: FetchJsonOptions) =>
  getNewMovies(page, 'v2', options);
export const getNewMoviesV3 = (page = 1, options?: FetchJsonOptions) =>
  getNewMovies(page, 'v3', options);

export async function getMovieDetail(
  slug: string,
  options?: FetchJsonOptions,
): Promise<MovieDetailResponse> {
  const res = await fetchJson<MovieDetailResponse>(
    `/phim/${encodeURIComponent(slug)}`,
    { cacheTtlMs: 45_000, ...options },
  );
  if (res.movie) {
    res.movie.poster_url = resolveImageUrl(res.movie.poster_url);
    res.movie.thumb_url = resolveImageUrl(res.movie.thumb_url);
  }
  return res;
}

export function prefetchMovieDetail(slug: string): void {
  if (!slug) return;
  prefetchJson(`/phim/${encodeURIComponent(slug)}`, 45_000);
}

export async function getMovieByTmdb(
  type: TmdbType,
  id: string | number,
  options?: FetchJsonOptions,
): Promise<MovieDetailResponse> {
  const res = await fetchJson<MovieDetailResponse>(
    `/tmdb/${encodeURIComponent(type)}/${encodeURIComponent(String(id))}`,
    { cacheTtlMs: 30_000, ...options },
  );
  if (res.movie) {
    res.movie.poster_url = resolveImageUrl(res.movie.poster_url);
    res.movie.thumb_url = resolveImageUrl(res.movie.thumb_url);
  }
  return res;
}

export async function getMovieList(
  typeList: MovieListType | string,
  params: MovieFilterParams = {},
  options?: FetchJsonOptions,
): Promise<NormalizedMoviePage> {
  const query = buildFilterQuery({ page: 1, limit: 24, ...params });
  const res = await fetchJson<V1ListResponse>(
    `/v1/api/danh-sach/${encodeURIComponent(typeList)}${query}`,
    { cacheTtlMs: 60_000, ...options },
  );
  const label = MOVIE_LIST_OPTIONS.find((o) => o.slug === typeList)?.label ?? typeList;
  return normalizeV1Response(res, label);
}

export async function searchMovies(
  keyword: string,
  params: MovieFilterParams = {},
  options?: FetchJsonOptions,
): Promise<NormalizedMoviePage> {
  const qs = new URLSearchParams();
  qs.set('keyword', keyword.trim());
  if (params.page && params.page > 0) qs.set('page', String(params.page));
  if (params.sort_field) qs.set('sort_field', params.sort_field);
  if (params.sort_type) qs.set('sort_type', params.sort_type);
  if (params.sort_lang) qs.set('sort_lang', params.sort_lang);
  if (params.category) qs.set('category', params.category);
  if (params.country) qs.set('country', params.country);
  if (params.year !== undefined && params.year !== '') qs.set('year', String(params.year));
  qs.set('limit', String(Math.min(params.limit ?? 24, 64)));

  const res = await fetchJson<V1ListResponse>(
    `/v1/api/tim-kiem?${qs.toString()}`,
    { cacheTtlMs: 30_000, ...options },
  );
  return normalizeV1Response(res, `Tìm kiếm: ${keyword}`);
}

function extractTaxonomyList(raw: unknown): TaxonomyItem[] {
  if (Array.isArray(raw)) return raw as TaxonomyItem[];
  if (raw && typeof raw === 'object') {
    const obj = raw as { data?: { items?: TaxonomyItem[] } | TaxonomyItem[]; items?: TaxonomyItem[] };
    if (Array.isArray(obj.data)) return obj.data;
    if (obj.data && 'items' in obj.data && Array.isArray(obj.data.items)) return obj.data.items;
    if (Array.isArray(obj.items)) return obj.items;
  }
  return [];
}

export async function getCategories(options?: FetchJsonOptions): Promise<TaxonomyItem[]> {
  const raw = await fetchJson<unknown>('/the-loai', {
    cacheTtlMs: 30 * 60_000,
    persistSession: true,
    ...options,
  });
  return extractTaxonomyList(raw);
}

export async function getMoviesByCategory(
  slug: string,
  params: Omit<MovieFilterParams, 'category'> = {},
  options?: FetchJsonOptions,
): Promise<NormalizedMoviePage> {
  const query = buildFilterQuery({ page: 1, limit: 24, ...params });
  const res = await fetchJson<V1ListResponse>(
    `/v1/api/the-loai/${encodeURIComponent(slug)}${query}`,
    { cacheTtlMs: 60_000, ...options },
  );
  return normalizeV1Response(res, `Thể loại: ${slug}`);
}

export async function getCountries(options?: FetchJsonOptions): Promise<TaxonomyItem[]> {
  const raw = await fetchJson<unknown>('/quoc-gia', {
    cacheTtlMs: 30 * 60_000,
    persistSession: true,
    ...options,
  });
  return extractTaxonomyList(raw);
}

export async function getMoviesByCountry(
  slug: string,
  params: Omit<MovieFilterParams, 'country'> = {},
  options?: FetchJsonOptions,
): Promise<NormalizedMoviePage> {
  const query = buildFilterQuery({ page: 1, limit: 24, ...params });
  const res = await fetchJson<V1ListResponse>(
    `/v1/api/quoc-gia/${encodeURIComponent(slug)}${query}`,
    { cacheTtlMs: 60_000, ...options },
  );
  return normalizeV1Response(res, `Quốc gia: ${slug}`);
}

export async function getMoviesByYear(
  year: number | string,
  params: Omit<MovieFilterParams, 'year'> = {},
  options?: FetchJsonOptions,
): Promise<NormalizedMoviePage> {
  const query = buildFilterQuery({ page: 1, limit: 24, ...params });
  const res = await fetchJson<V1ListResponse>(
    `/v1/api/nam/${encodeURIComponent(String(year))}${query}`,
    { cacheTtlMs: 60_000, ...options },
  );
  return normalizeV1Response(res, `Phim năm ${year}`);
}
