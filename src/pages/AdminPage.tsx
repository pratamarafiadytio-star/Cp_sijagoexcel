import React, { useState } from 'react';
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
import { DashboardTab } from '../components/admin/DashboardTab';
import { ProductManager } from '../components/admin/ProductManager';
import { PageContentEditor } from '../components/admin/PageContentEditor';
import { DatabaseSettingsTab } from '../components/admin/DatabaseSettingsTab';
import { ThemeEditorTab } from '../components/admin/ThemeEditorTab';
import { ExcelLoversLogo } from '../components/ExcelLoversLogo';
import { DaySheetLogo } from '../components/DaySheetLogo';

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
        setPinError('PIN belum cocok. Coba periksa lagi ya.');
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
          desc: 'Views web & klik template',
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          id: 'products',
          label: 'Kelola Produk',
          desc: 'Produk, foto, Lynk.id & demo',
          icon: <ShoppingBag className="h-4 w-4" />,
          badge: data.products.length,
        },
      ],
    },
    {
      title: 'Konten & Kontak',
      items: [
        {
          id: 'content',
          label: 'Isi Halaman Publik',
          desc: 'Teks, WhatsApp & video laptop',
          icon: <FileText className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'Pengaturan & Keamanan',
      items: [
        {
          id: 'theme',
          label: 'Tampilan, Font & Warna',
          desc: 'Gaya huruf, warna garis & tema',
          icon: <Palette className="h-4 w-4" />,
        },
        {
          id: 'database',
          label: 'Akun & Password',
          desc: 'Ubah nama & password masuk',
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
      <div className="min-h-screen excel-grid-bg bg-[#FFFAF9] flex flex-col items-center justify-center p-4 text-[#3E2333]">
        <div className="w-full max-w-md rounded-3xl border border-[#F4CADA] bg-white/95 p-7 sm:p-8 shadow-[0_20px_50px_rgba(153,50,90,0.08)] backdrop-blur-md">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#99325A] hover:text-[#BC3469]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Halaman Publik
          </button>

          <div className="mt-6 flex items-center gap-2.5">
            <ExcelLoversLogo className="h-6 sm:h-7" />
            <span className="text-xs font-bold text-[#BC3469]">×</span>
            <DaySheetLogo size="sm" />
          </div>

          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#F4CADA] bg-[#FFF0F5] text-[#99325A]">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-editorial text-xl font-bold text-[#3E2333]">Login Panel Admin</h1>
              <p className="text-xs text-[#3E2333]/70">
                Masukkan PIN pemilik untuk mengelola konten &amp; produk
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                PIN Pemilik
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Masukkan PIN..."
                  autoFocus
                  className="w-full rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-4 py-3 pr-11 text-sm text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#3E2333]/45 hover:text-[#99325A]"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-[#3E2333]/60">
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
              className="w-full rounded-full bg-gradient-to-r from-[#99325A] to-[#BC3469] py-3 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {verifying ? 'Memeriksa PIN...' : 'Masuk ke Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen excel-grid-bg bg-[#FFFAF9] text-[#3E2333] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#1F1219]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* Sticky Left Sidebar (tabs ONLY on the left; pinned to 100vh so footer & logout never sink off-screen) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r border-[#F4CADA]/80 bg-white/95 backdrop-blur-md transition-all duration-200 lg:sticky lg:top-0 lg:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0 w-72 shadow-2xl' : '-translate-x-full w-72 lg:translate-x-0'
        } ${
          sidebarOpen
            ? 'lg:w-72'
            : 'lg:w-0 lg:overflow-hidden lg:border-r-0 lg:pointer-events-none'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#F4CADA]/70 px-5">
          <div className="flex items-center gap-2 min-w-0">
            <ExcelLoversLogo className="h-5 sm:h-6" />
            <span className="text-xs font-bold text-[#BC3469] select-none">×</span>
            <DaySheetLogo size="sm" />
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-xl p-1.5 text-[#3E2333]/60 hover:bg-[#FFF0F5] hover:text-[#99325A] lg:hidden"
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
              className={groupIndex > 0 ? 'border-t border-[#F4CADA]/60 pt-4' : undefined}
            >
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#99325A]/65">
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
                          ? 'border-[#F4CADA] bg-gradient-to-r from-[#FFF0F5] via-[#FFF6F9] to-[#F0FDFA] text-[#99325A] shadow-2xs'
                          : 'border-transparent text-[#3E2333]/75 hover:border-[#F4CADA]/60 hover:bg-[#FFFAF9] hover:text-[#3E2333]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            active
                              ? 'bg-white text-[#BC3469] shadow-2xs border border-[#F4CADA]/70'
                              : 'bg-[#FFF5F8] text-[#99325A]/70'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <span className="block truncate text-xs font-bold">{item.label}</span>
                          <span className="block truncate text-[10px] text-[#3E2333]/55">
                            {item.desc}
                          </span>
                        </div>
                      </div>
                      {item.badge !== undefined ? (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? 'bg-[#99325A] text-white'
                              : 'bg-[#FFF0F5] text-[#99325A]'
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
        <div className="shrink-0 border-t border-[#F4CADA]/70 bg-white p-3.5 space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#F4CADA]/60 bg-[#FFFAF9] px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF0F5] to-[#E6F7F5] text-[#99325A] border border-[#F4CADA]">
              <User className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-[#3E2333]">{data.ownerName}</p>
              <p className="flex items-center gap-1 text-[10px] text-[#0E8A7C] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                Admin Pemilik
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F4CADA] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#99325A] transition-colors hover:bg-[#FFF0F5]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Lihat Web</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-600"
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
        <header className="sticky top-0 z-30 border-b border-[#F4CADA]/80 bg-white/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleToggleMenu}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#F4CADA] bg-white text-[#99325A] shadow-2xs transition-colors hover:bg-[#FFF0F5]"
                title="Buka / tutup menu samping"
                aria-label="Toggle menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-xs font-semibold text-[#99325A]/65">
                    Panel Admin
                  </span>
                  <span className="hidden sm:inline text-xs text-[#F4CADA]">/</span>
                  <h1 className="truncate font-editorial text-base font-bold text-[#3E2333] sm:text-lg">
                    {activeNav.label}
                  </h1>
                </div>
                <p className="hidden sm:block truncate text-[11px] text-[#3E2333]/65">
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
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F4CADA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#99325A] transition-colors hover:bg-[#FFF0F5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lihat Website</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-600"
                title="Kunci panel admin"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {activeTab === 'dashboard' ? (
            <DashboardTab
              products={data.products}
              onNavigateTab={(tab) => handleSelectTab(tab)}
              onNotify={showToast}
              onAuthExpired={handleAuthExpired}
            />
          ) : null}

          {activeTab === 'products' ? (
            <ProductManager
              products={data.products}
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
