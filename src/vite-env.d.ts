/// <reference types="vite/client" />

interface AppRuntimeConfig {
  readonly VITE_MOVIE_API_BASE_URL?: string;
  readonly VITE_MOVIE_IMG_CDN?: string;
}

interface Window {
  __APP_CONFIG__?: AppRuntimeConfig;
}

interface ImportMetaEnv {
  readonly VITE_MOVIE_API_BASE_URL?: string;
  readonly VITE_MOVIE_IMG_CDN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
