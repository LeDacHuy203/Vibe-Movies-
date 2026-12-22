/**
 * Resilient & Optimized HTTP client cho Movie API:
 * - Đọc toàn bộ URL nguồn từ biến môi trường (.env / GitHub Secrets), không hardcode trong mã nguồn
 * - Bounded LRU In-memory TTL Cache (chống rò rỉ RAM)
 * - Optional sessionStorage persistence cho master-data
 * - In-flight Request Deduplication an toàn với React StrictMode
 * - Timeout rõ ràng + Exponential Backoff Retry kèm Jitter cho lỗi 5xx / mạng
 */

const runtimeConfig = typeof window !== 'undefined' ? window.__APP_CONFIG__ : undefined;

export const MOVIE_API_BASE_URL = (
  runtimeConfig?.VITE_MOVIE_API_BASE_URL ||
  import.meta.env.VITE_MOVIE_API_BASE_URL ||
  ''
).replace(/\/+$/, '');

export const MOVIE_IMG_CDN = (
  runtimeConfig?.VITE_MOVIE_IMG_CDN ||
  import.meta.env.VITE_MOVIE_IMG_CDN ||
  ''
).replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(message: string, status: number, url: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.url = url;
  }
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const MAX_CACHE_ENTRIES = 160;
const SESSION_PREFIX = 'vibemovies:api:';
const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export interface FetchJsonOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  retries?: number;
  cacheTtlMs?: number;
  skipCache?: boolean;
  persistSession?: boolean;
}

function resolveUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith('http')) return pathOrUrl;
  if (!MOVIE_API_BASE_URL) {
    throw new Error(
      'Chưa cấu hình VITE_MOVIE_API_BASE_URL trong file .env (xem hướng dẫn trong read.md).',
    );
  }
  return `${MOVIE_API_BASE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

function setMemoryCache(url: string, data: unknown, ttlMs: number): void {
  if (ttlMs <= 0) return;
  if (responseCache.has(url)) {
    responseCache.delete(url);
  } else if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(url, { data, expiresAt: Date.now() + ttlMs });
}

function getMemoryCache<T>(url: string): T | null {
  const cached = responseCache.get(url);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    responseCache.delete(url);
    return null;
  }
  responseCache.delete(url);
  responseCache.set(url, cached);
  return cached.data as T;
}

function getSessionCache<T>(url: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_PREFIX + url);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (parsed.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(SESSION_PREFIX + url);
      return null;
    }
    return parsed.data as T;
  } catch {
    return null;
  }
}

function setSessionCache(url: string, data: unknown, ttlMs: number): void {
  try {
    const entry: CacheEntry = { data, expiresAt: Date.now() + ttlMs };
    window.sessionStorage.setItem(SESSION_PREFIX + url, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function raceWithCallerSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException('Aborted', 'AbortError'));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

async function fetchWithRetry<T>(
  url: string,
  timeoutMs: number,
  retries: number,
  cacheTtlMs: number,
  skipCache: boolean,
  persistSession: boolean,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort(new DOMException('Hết thời gian chờ phản hồi từ máy chủ API', 'TimeoutError'));
    }, timeoutMs);

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!res.ok) {
        const isRetryable = res.status >= 500 || res.status === 429;
        const err = new ApiError(`HTTP ${res.status} khi tải dữ liệu`, res.status, url);
        if (!isRetryable || attempt === retries) {
          throw err;
        }
        lastError = err;
      } else {
        const json = (await res.json()) as T;
        if (!skipCache && cacheTtlMs > 0) {
          setMemoryCache(url, json, cacheTtlMs);
          if (persistSession) {
            setSessionCache(url, json, cacheTtlMs);
          }
        }
        return json;
      }
    } catch (err) {
      lastError = err;
      if (attempt === retries) {
        throw err;
      }
    } finally {
      window.clearTimeout(timeoutId);
    }

    const delayMs = 300 * 2 ** attempt + Math.floor(Math.random() * 200);
    await sleep(delayMs);
  }

  throw lastError;
}

export async function fetchJson<T>(
  pathOrUrl: string,
  options: FetchJsonOptions = {},
): Promise<T> {
  const {
    signal,
    timeoutMs = 12_000,
    retries = 2,
    cacheTtlMs = 60_000,
    skipCache = false,
    persistSession = false,
  } = options;

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const url = resolveUrl(pathOrUrl);

  if (!skipCache) {
    const mem = getMemoryCache<T>(url);
    if (mem !== null) return mem;

    if (persistSession) {
      const sess = getSessionCache<T>(url);
      if (sess !== null) {
        setMemoryCache(url, sess, cacheTtlMs);
        return sess;
      }
    }

    const existing = inFlightRequests.get(url);
    if (existing) {
      return raceWithCallerSignal(existing as Promise<T>, signal);
    }
  }

  const sharedPromise = fetchWithRetry<T>(
    url,
    timeoutMs,
    retries,
    cacheTtlMs,
    skipCache,
    persistSession,
  ).finally(() => {
    inFlightRequests.delete(url);
  });

  if (!skipCache) {
    inFlightRequests.set(url, sharedPromise);
  }

  return raceWithCallerSignal(sharedPromise, signal);
}

export function prefetchJson(pathOrUrl: string, cacheTtlMs = 45_000): void {
  if (!MOVIE_API_BASE_URL && !pathOrUrl.startsWith('http')) return;
  const url = resolveUrl(pathOrUrl);
  if (getMemoryCache(url) !== null || inFlightRequests.has(url)) return;
  void fetchJson(url, { cacheTtlMs, retries: 0, timeoutMs: 8000 }).catch(() => {
    // Prefetch lỗi không ảnh hưởng UX
  });
}

export function clearApiCache(): void {
  responseCache.clear();
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(SESSION_PREFIX)) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // ignore
  }
}
