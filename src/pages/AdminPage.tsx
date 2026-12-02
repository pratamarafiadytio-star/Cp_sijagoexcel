import React, { Suspense, lazy, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Palette,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import type { Product, PublicSitePayload } from '../types/site';
import {
  getStoredAdminToken,
  setStoredAdminToken,
  type StorageMode,
  verifyOwnerPin,
} from '../services/siteApi';
import { ExcelLoversLogo } from '../components/ExcelLoversLogo';
import { DaySheetLogo } from '../components/DaySheetLogo';

const DashboardTab = lazy(() =>
  import('../components/admin/DashboardTab').then((mod) => ({ default: mod.DashboardTab })),
);
const ProductManager = lazy(() =>
  import('../components/admin/ProductManager').then((mod) => ({ default: mod.ProductManager })),
);
const PageContentEditor = lazy(() =>
  import('../components/admin/PageContentEditor').then((mod) => ({
    default: mod.PageContentEditor,
  })),
);
const DatabaseSettingsTab = lazy(() =>
  import('../components/admin/DatabaseSettingsTab').then((mod) => ({
    default: mod.DatabaseSettingsTab,
  })),
);
const ThemeEditorTab = lazy(() =>
  import('../components/admin/ThemeEditorTab').then((mod) => ({ default: mod.ThemeEditorTab })),
);

interface AdminPageProps {
  data: PublicSitePayload;
  storageMode: StorageMode;
  onRefresh: () => Promise<void>;
  onProductsChange: (products: Product[]) => void;
  onNavigateHome: () => void;
}

type AdminTab = 'dashboard' | 'products' | 'content' | 'theme' | 'database';

export const AdminPage: React.FC<AdminPageProps> = ({
  data,
  storageMode,
  onRefresh,
  onProductsChange,
  onNavigateHome,
}) => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => Boolean(getStoredAdminToken()));
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setVerifying(true);
    try {
      const res = await verifyOwnerPin(pin);
      if (res.ok) {
        setIsUnlocked(true);
        void onRefresh();
      } else {
        setPinError(res.message || 'PIN belum cocok. Coba periksa lagi ya.');
      }
    } catch {
      setPinError('PIN belum cocok. Coba periksa lagi ya.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = () => {
    setStoredAdminToken(null);
    setIsUnlocked(false);
    setPin('');
  };

  const handleAuthExpired = () => {
    setStoredAdminToken(null);
    setIsUnlocked(false);
    setPin('');
    setPinError('Sesi admin sudah berakhir. Masukkan PIN kembali untuk melanjutkan.');
  };

  type NavItem = {
    id: AdminTab;
    label: string;
    desc: string;
    icon: React.ReactNode;
    badge?: number;
  };

  // Ordered from highest operational priority to occasional setup & security
  const navGroups: Array<{ title: string; items: NavItem[] }> = [
    {
      title: 'Utama & Laporan',
      items: [
        {
          id: 'dashboard',
          label: 'Dashboard',
          desc: 'Analitik IP unik, top produk & ceklis',
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          id: 'products',
          label: 'Kelola Produk',
          desc: 'Tambah, foto, harga, urutan & demo',
          icon: <ShoppingBag className="h-4 w-4" />,
          badge: data.products.length,
        },
      ],
    },
    {
      title: 'Konten & Kontak CP',
      items: [
        {
          id: 'content',
          label: 'Isi Halaman & CP',
          desc: 'Teks halaman, WA, TikTok & Instagram',
          icon: <FileText className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'Tampilan & Keamanan',
      items: [
        {
          id: 'theme',
          label: 'Tema, Font & Warna',
          desc: 'Atur warna web & panel admin live',
          icon: <Palette className="h-4 w-4" />,
        },
        {
          id: 'database',
          label: 'Akun & Password',
          desc: 'Ubah nama pemilik & password login',
          icon: <KeyRound className="h-4 w-4" />,
        },
      ],
    },
  ];

  const navItems = navGroups.flatMap((group) => group.items);
  const activeNav = navItems.find((item) => item.id === activeTab) || navItems[0];

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleToggleMenu = () => {
    if (window.innerWidth < 1024) {
      setMobileMenuOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="relative min-h-screen t-bg t-text excel-grid-bg flex flex-col items-center justify-center overflow-hidden p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full opacity-45 blur-3xl"
          style={{ backgroundColor: 'var(--theme-soft)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full opacity-35 blur-3xl"
          style={{ backgroundColor: 'var(--theme-border)' }}
        />
        <div className="cute-card relative w-full max-w-md p-7 sm:p-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold t-primary-text hover:opacity-80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Halaman Publik
          </button>

          <div className="mt-6 flex items-center gap-2.5">
            <ExcelLoversLogo className="h-6 sm:h-7" />
            <span className="text-xs font-bold t-accent-text">×</span>
            <DaySheetLogo size="sm" />
          </div>

          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border t-border t-soft t-primary-text">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-editorial text-xl font-bold t-text">Login Panel Admin</h1>
              <p className="text-xs opacity-70">
                Masukkan password / PIN pemilik untuk mengelola toko, tema &amp; statistik
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                PIN Pemilik
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Masukkan PIN..."
                  autoFocus
                  className="w-full rounded-2xl border t-input px-4 py-3 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-45 hover:opacity-100 t-primary-text"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] opacity-60">
                Akses terbatas khusus pemilik website.
              </p>
            </div>

            {pinError ? (
              <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">
                {pinError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={verifying}
              className="w-full rounded-full t-gradient-btn py-3 text-sm font-semibold shadow-md transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {verifying ? 'Memeriksa PIN...' : 'Masuk ke Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen t-bg t-text excel-grid-bg flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* Sticky Left Sidebar (tabs ONLY on the left; pinned to 100vh so footer & logout never sink off-screen) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r t-border t-surface transition-all duration-200 lg:sticky lg:top-0 lg:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0 w-72 shadow-2xl' : '-translate-x-full w-72 lg:translate-x-0'
        } ${
          sidebarOpen
            ? 'lg:w-72'
            : 'lg:w-0 lg:overflow-hidden lg:border-r-0 lg:pointer-events-none'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b t-border px-5">
          <div className="flex items-center gap-2 min-w-0">
            <ExcelLoversLogo className="h-5 sm:h-6" />
            <span className="text-xs font-bold t-accent-text select-none">×</span>
            <DaySheetLogo size="sm" />
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-xl p-1.5 opacity-60 hover:t-soft hover:t-primary-text lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Items in Left Sidebar (Ordered by priority with section sub-headings) */}
        <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-5">
          {navGroups.map((group, groupIndex) => (
            <div
              key={group.title}
              className={groupIndex > 0 ? 'border-t t-border pt-4' : undefined}
            >
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider t-primary-text opacity-70">
                {group.title}
              </p>
              <nav className="mt-2 space-y-1.5">
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all ${
                        active
                          ? 't-active-nav shadow-2xs'
                          : 'border-transparent opacity-80 hover:t-border hover:t-bg hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            active
                              ? 't-surface t-accent-text shadow-2xs border t-border'
                              : 't-soft t-primary-text'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <span className="block truncate text-xs font-bold">{item.label}</span>
                          <span className="block truncate text-[10px] opacity-60">
                            {item.desc}
                          </span>
                        </div>
                      </div>
                      {item.badge !== undefined ? (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? 't-primary-bg text-white'
                              : 't-soft t-primary-text'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Always-visible Sticky Sidebar Footer (Owner + View Site + Logout) */}
        <div className="shrink-0 border-t t-border t-surface p-3.5 space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl border t-border t-bg px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full t-soft t-primary-text border t-border">
              <User className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold t-text">{data.ownerName}</p>
              <p className="flex items-center gap-1 text-[10px] t-primary-text font-semibold">
                <span className="h-1.5 w-1.5 rounded-full t-accent-bg" />
                Admin Pemilik Aktif
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border t-border t-surface px-2.5 py-2 text-[11px] font-semibold t-primary-text transition-colors hover:t-soft"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Lihat Web</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border t-border t-bg px-2.5 py-2 text-[11px] font-semibold t-text opacity-80 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-600 hover:opacity-100"
              title="Keluar & kunci panel admin"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Clean Single-Row Top Header (No duplicate horizontal tabs!) */}
        <header className="sticky top-0 z-30 border-b t-border t-surface">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleToggleMenu}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border t-border t-surface t-primary-text shadow-2xs transition-colors hover:t-soft"
                title="Buka / tutup menu samping"
                aria-label="Toggle menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-xs font-semibold t-primary-text opacity-70">
                    Panel Admin
                  </span>
                  <span className="hidden sm:inline text-xs opacity-40">/</span>
                  <h1 className="truncate font-editorial text-base font-bold t-text sm:text-lg">
                    {activeNav.label}
                  </h1>
                </div>
                <p className="hidden sm:block truncate text-[11px] opacity-65">
                  {activeNav.desc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                  storageMode === 'api'
                    ? 'border-[#99E2D8] bg-[#F0FDFA] text-[#0E8A7C]'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    storageMode === 'api' ? 'bg-[#10B981]' : 'bg-amber-500'
                  }`}
                />
                {storageMode === 'api' ? 'Server Terhubung' : 'Mode Offline'}
              </span>

              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 rounded-full border t-border t-surface px-3.5 py-1.5 text-xs font-semibold t-primary-text transition-colors hover:t-soft"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lihat Website</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border t-border t-surface px-3.5 py-1.5 text-xs font-semibold t-text opacity-80 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-600 hover:opacity-100"
                title="Kunci panel admin"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6">
          <Suspense
            fallback={
              <div className="cute-card flex items-center justify-center gap-3 px-6 py-12">
                <div className="h-5 w-5 animate-spin rounded-full border-2 t-border border-t-[var(--theme-primary)]" />
                <span className="text-xs font-semibold t-primary-text">
                  Memuat workspace panel admin...
                </span>
              </div>
            }
          >
            {activeTab === 'dashboard' ? (
              <DashboardTab
                products={data.products}
                settings={data.settings}
                storageMode={storageMode}
                onNavigateTab={(tab) => handleSelectTab(tab)}
                onNotify={showToast}
                onAuthExpired={handleAuthExpired}
              />
            ) : null}

            {activeTab === 'products' ? (
              <ProductManager
                products={data.products}
                heroFeaturedIds={data.settings.heroFeaturedIds}
                defaultLynkUrl={data.settings.lynkUrl}
                onRefresh={onRefresh}
                onProductsChange={onProductsChange}
                onNotify={showToast}
                onAuthExpired={handleAuthExpired}
              />
            ) : null}

            {activeTab === 'content' ? (
              <PageContentEditor
                settings={data.settings}
                painPoints={data.painPoints}
                onRefresh={onRefresh}
                onNotify={showToast}
                onAuthExpired={handleAuthExpired}
              />
            ) : null}

            {activeTab === 'theme' ? (
              <ThemeEditorTab
                settings={data.settings}
                onRefresh={onRefresh}
                onNotify={showToast}
                onAuthExpired={handleAuthExpired}
              />
            ) : null}

            {activeTab === 'database' ? (
              <DatabaseSettingsTab
                ownerName={data.ownerName}
                onRefresh={onRefresh}
                onNotify={showToast}
                onAuthExpired={handleAuthExpired}
              />
            ) : null}
          </Suspense>
        </main>
      </div>

      {/* Toast Notification */}
      {toast ? (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
              toast.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-slate-700 bg-slate-900 text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
};
