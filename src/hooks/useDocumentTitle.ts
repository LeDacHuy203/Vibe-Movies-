import { useEffect } from 'react';

const APP_NAME = 'VibeMovies';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : `${APP_NAME} — Xem Phim Trực Tuyến`;
  }, [title]);
}
