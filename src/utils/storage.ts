import type { MovieSummary } from '../types/movie';

const WATCHLIST_KEY = 'vibemovies:watchlist:v1';
const HISTORY_KEY = 'vibemovies:history:v1';

export interface WatchHistoryItem {
  slug: string;
  name: string;
  origin_name: string;
  poster_url: string;
  thumb_url: string;
  episodeSlug: string;
  episodeName: string;
  serverName: string;
  currentTime: number;
  duration: number;
  updatedAt: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Bỏ qua nếu private mode / quota đầy
  }
}

function notifyStorageChange(): void {
  window.dispatchEvent(new Event('vibemovies:storage'));
}

export function getWatchlist(): MovieSummary[] {
  return readJson<MovieSummary[]>(WATCHLIST_KEY, []);
}

export function isInWatchlist(slug: string): boolean {
  return getWatchlist().some((m) => m.slug === slug);
}

export function toggleWatchlist(movie: MovieSummary): boolean {
  const list = getWatchlist();
  const exists = list.some((m) => m.slug === movie.slug);
  const next = exists
    ? list.filter((m) => m.slug !== movie.slug)
    : [
        {
          _id: movie._id,
          name: movie.name,
          slug: movie.slug,
          origin_name: movie.origin_name,
          poster_url: movie.poster_url,
          thumb_url: movie.thumb_url,
          year: movie.year,
          quality: movie.quality,
          lang: movie.lang,
          episode_current: movie.episode_current,
        },
        ...list,
      ].slice(0, 60);
  writeJson(WATCHLIST_KEY, next);
  notifyStorageChange();
  return !exists;
}

export function getWatchHistory(): WatchHistoryItem[] {
  return readJson<WatchHistoryItem[]>(HISTORY_KEY, []);
}

export function getMovieHistory(slug: string): WatchHistoryItem | undefined {
  return getWatchHistory().find((item) => item.slug === slug);
}

export function saveWatchProgress(entry: WatchHistoryItem): void {
  const list = getWatchHistory().filter((item) => item.slug !== entry.slug);
  const next = [entry, ...list].slice(0, 30);
  writeJson(HISTORY_KEY, next);
  notifyStorageChange();
}

export function removeWatchHistoryItem(slug: string): void {
  const next = getWatchHistory().filter((item) => item.slug !== slug);
  writeJson(HISTORY_KEY, next);
  notifyStorageChange();
}

export function clearWatchHistory(): void {
  writeJson(HISTORY_KEY, []);
  notifyStorageChange();
}
