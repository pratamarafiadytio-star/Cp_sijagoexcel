import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { Product, PublicSitePayload } from './types/site';
import {
  fetchAdminSiteData,
  fetchSiteData,
  getInitialSitePayload,
  getStoredAdminToken,
  hasCachedSitePayload,
  type StorageMode,
} from './services/siteApi';
import { applyThemeToDocument } from './utils/theme';
import { SplashLoader } from './components/SplashLoader';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((mod) => ({ default: mod.HomePage })),
);

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage })),
);

function stripBasePath(pathname: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  let clean = pathname;
  if (base && base !== '/' && clean.startsWith(base)) {
    clean = clean.slice(base.length) || '/';
  }
  return clean.replace(/\/+$/, '') || '/';
}

function isAdminPath(pathname: string): boolean {
  const clean = stripBasePath(pathname);
  const hash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '');
  return clean === '/kelola' || clean === '/admin' || hash === '/kelola' || hash === '/admin';
}

export const App: React.FC = () => {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() =>
    isAdminPath(window.location.pathname),
  );
  const [siteData, setSiteData] = useState<PublicSitePayload>(() => getInitialSitePayload());
  const [storageMode, setStorageMode] = useState<StorageMode>('api');
  const [loading, setLoading] = useState<boolean>(
    () => isAdminPath(window.location.pathname) && !hasCachedSitePayload(),
  );
  const [showSplash, setShowSplash] = useState<boolean>(() => !isAdminPath(window.location.pathname));
  const [heroReady, setHeroReady] = useState<boolean>(() => isAdminPath(window.location.pathname));

  const handleSplashFadeOutStart = useCallback(() => {
    setHeroReady(true);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const handleProductsChange = useCallback((nextProducts: Product[]) => {
    setSiteData((prev) => ({ ...prev, products: nextProducts }));
  }, []);

  const loadData = useCallback(async () => {
    const useAdmin = isAdminPath(window.location.pathname) && Boolean(getStoredAdminToken());
    const res = useAdmin ? await fetchAdminSiteData() : await fetchSiteData();
    setSiteData(res.data);
    setStorageMode(res.mode);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    applyThemeToDocument(siteData.settings.theme);
  }, [siteData.settings.theme]);

  useEffect(() => {
    const syncRoute = () => {
      setRouteIsAdmin(isAdminPath(window.location.pathname));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigate = (toAdmin: boolean) => {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    const nextPath = toAdmin ? `${base}/admin` : `${base}/`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRouteIsAdmin(toAdmin);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen t-bg excel-grid-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 rounded-3xl border t-border bg-white px-8 py-6 soft-plum-shadow">
          <div className="h-8 w-8 animate-spin rounded-full border-3 t-border border-t-[var(--theme-primary)]" />
          <p className="text-xs font-semibold t-primary-text">
            Menyiapkan lembar kerja Excel Lovers...
          </p>
        </div>
      </div>
    );
  }

  if (routeIsAdmin) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen t-bg excel-grid-bg flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-3 t-border border-t-[var(--theme-primary)]" />
          </div>
        }
      >
        <AdminPage
          data={siteData}
          storageMode={storageMode}
          onRefresh={loadData}
          onProductsChange={handleProductsChange}
          onNavigateHome={() => navigate(false)}
        />
      </Suspense>
    );
  }

  return (
    <>
      {showSplash ? (
        <SplashLoader
          onFadeOutStart={handleSplashFadeOutStart}
          onComplete={handleSplashComplete}
        />
      ) : null}
      <Suspense
        fallback={
          <div className="min-h-screen t-bg excel-grid-bg flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-3 t-border border-t-[var(--theme-primary)]" />
          </div>
        }
      >
        <HomePage data={siteData} entranceReady={heroReady} />
      </Suspense>
    </>
  );
};

export default App;
