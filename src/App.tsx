import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BackToTop } from './components/BackToTop';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';

const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const MovieDetailPage = lazy(() => import('./pages/MovieDetailPage').then((m) => ({ default: m.MovieDetailPage })));
const TmdbLookupPage = lazy(() => import('./pages/TmdbLookupPage').then((m) => ({ default: m.TmdbLookupPage })));
const ApiExplorerPage = lazy(() => import('./pages/ApiExplorerPage').then((m) => ({ default: m.ApiExplorerPage })));

export function App() {
  return (
    <HashRouter>
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <Suspense
            fallback={
              <div className="container" style={{ paddingBlockStart: '2rem' }}>
                <div className="state-box">Đang tải trang...</div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/moi-cap-nhat" element={<CatalogPage mode="new" />} />
              <Route path="/danh-sach/:type" element={<CatalogPage mode="list" />} />
              <Route path="/the-loai/:slug" element={<CatalogPage mode="category" />} />
              <Route path="/quoc-gia/:slug" element={<CatalogPage mode="country" />} />
              <Route path="/nam/:year" element={<CatalogPage mode="year" />} />
              <Route path="/tim-kiem" element={<CatalogPage mode="search" />} />
              <Route path="/phim/:slug" element={<MovieDetailPage source="slug" />} />
              <Route path="/tmdb" element={<TmdbLookupPage />} />
              <Route path="/tmdb/:type/:id" element={<MovieDetailPage source="tmdb" />} />
              <Route path="/api-explorer" element={<ApiExplorerPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <BackToTop />
      </div>
    </HashRouter>
  );
}
