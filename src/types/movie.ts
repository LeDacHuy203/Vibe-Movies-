/**
 * TypeScript interfaces chuẩn hóa cho Movie API
 */

export interface TmdbInfo {
  type: 'movie' | 'tv' | string | null;
  id: string | null;
  season: number | null;
  vote_average: number;
  vote_count: number;
}

export interface ImdbInfo {
  id: string | null;
  vote_average?: number;
  vote_count?: number;
}

export interface TimestampInfo {
  time: string;
}

export interface TaxonomyItem {
  _id?: string;
  id?: string;
  name: string;
  slug: string;
}

export interface MovieSummary {
  _id: string;
  name: string;
  slug: string;
  origin_name: string;
  alternative_names?: string[];
  type?: 'series' | 'single' | 'hoathinh' | 'tvshows' | string;
  poster_url: string;
  thumb_url: string;
  sub_docquyen?: boolean;
  chieurap?: boolean;
  time?: string;
  episode_current?: string;
  quality?: string;
  lang?: string;
  year?: number;
  category?: TaxonomyItem[];
  country?: TaxonomyItem[];
  tmdb?: TmdbInfo;
  imdb?: ImdbInfo;
  modified?: TimestampInfo;
}

export interface MovieDetail extends MovieSummary {
  content: string;
  status: string;
  is_copyright: boolean;
  is_published?: boolean;
  trailer_url: string;
  episode_total: string | number;
  lang_key?: string[];
  notify: string;
  showtimes: string;
  view: number;
  actor: string[];
  director: string[];
  created?: TimestampInfo;
}

export interface EpisodeServerItem {
  name: string;
  slug: string;
  filename: string;
  link_embed: string;
  link_m3u8: string;
}

export interface EpisodeServer {
  server_name: string;
  server_data: EpisodeServerItem[];
}

export interface PaginationInfo {
  totalItems: number;
  totalItemsPerPage: number;
  currentPage: number;
  totalPages: number;
  updateToday?: number;
}

export interface BreadCrumbItem {
  name: string;
  slug?: string;
  isCurrent: boolean;
  position: number;
}

export interface SeoOnPage {
  og_type?: string;
  titleHead?: string;
  descriptionHead?: string;
  og_image?: string[];
  og_url?: string;
}

export interface NewMoviesResponse {
  status: boolean;
  msg?: string;
  items: MovieSummary[];
  pagination: PaginationInfo;
}

export interface MovieDetailResponse {
  status: boolean;
  msg?: string;
  movie: MovieDetail;
  episodes: EpisodeServer[];
}

export interface V1ListData {
  seoOnPage?: SeoOnPage;
  breadCrumb?: BreadCrumbItem[];
  titlePage: string;
  items: MovieSummary[];
  params?: {
    type_slug?: string;
    keyword?: string;
    filterCategory?: string[];
    filterCountry?: string[];
    filterYear?: string;
    filterType?: string;
    sortField?: string;
    sortType?: string;
    pagination: PaginationInfo;
  };
  type_list?: string;
  APP_DOMAIN_FRONTEND?: string;
  APP_DOMAIN_CDN_IMAGE?: string;
}

export interface V1ListResponse {
  status: boolean | 'success' | string;
  msg?: string;
  message?: string;
  data: V1ListData;
}

export interface NormalizedMoviePage {
  title: string;
  items: MovieSummary[];
  pagination: PaginationInfo;
  cdnImageDomain: string;
  breadCrumb: BreadCrumbItem[];
  seo?: SeoOnPage;
}

export type MovieListType =
  | 'phim-bo'
  | 'phim-le'
  | 'tv-shows'
  | 'hoat-hinh'
  | 'phim-vietsub'
  | 'phim-thuyet-minh'
  | 'phim-long-tieng'
  | 'phim-chieu-rap'
  | 'phim-sap-chieu'
  | 'subteam';

export type SortField = 'modified.time' | '_id' | 'year';
export type SortType = 'desc' | 'asc';
export type SortLang = '' | 'vietsub' | 'thuyet-minh' | 'long-tieng';
export type NewMoviesVersion = 'v1' | 'v2' | 'v3';
export type TmdbType = 'movie' | 'tv';

export interface MovieFilterParams {
  page?: number;
  sort_field?: SortField;
  sort_type?: SortType;
  sort_lang?: SortLang;
  category?: string;
  country?: string;
  year?: number | string;
  limit?: number;
}
