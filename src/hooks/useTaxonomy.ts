import { useEffect, useState } from 'react';
import { getCategories, getCountries } from '../api/movieApi';
import type { TaxonomyItem } from '../types/movie';

interface TaxonomyState {
  categories: TaxonomyItem[];
  countries: TaxonomyItem[];
  loading: boolean;
}

let cachedState: TaxonomyState | null = null;

/**
 * Tải master-data Thể loại & Quốc gia (cache sessionStorage 30 phút).
 * Nếu `defer` = true, hoãn gọi sang lúc trình duyệt rảnh để nhường băng thông cho Hero LCP.
 */
export function useTaxonomy(defer = false): TaxonomyState {
  const [state, setState] = useState<TaxonomyState>(
    cachedState ?? { categories: [], countries: [], loading: true },
  );

  useEffect(() => {
    if (cachedState && cachedState.categories.length > 0 && cachedState.countries.length > 0) {
      return;
    }

    const controller = new AbortController();
    let timerId: number | undefined;
    let idleId: number | undefined;

    const load = () => {
      Promise.all([
        getCategories({ signal: controller.signal }).catch(() => [] as TaxonomyItem[]),
        getCountries({ signal: controller.signal }).catch(() => [] as TaxonomyItem[]),
      ]).then(([categories, countries]) => {
        if (controller.signal.aborted) return;
        cachedState = { categories, countries, loading: false };
        setState(cachedState);
      });
    };

    if (defer) {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(load, { timeout: 1500 });
      } else {
        timerId = globalThis.setTimeout(load, 250);
      }
    } else {
      load();
    }

    return () => {
      controller.abort();
      if (timerId !== undefined) globalThis.clearTimeout(timerId);
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [defer]);

  return state;
}
