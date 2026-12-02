import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Cloud,
  Eye,
  FileText,
  Globe,
  HardDrive,
  KeyRound,
  ListOrdered,
  MessageCircle,
  MessageSquare,
  MousePointerClick,
  PackageCheck,
  Palette,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { AnalyticsSummary, Product, SiteFeedback, SiteSettings } from '../../types/site';
import {
  deleteAdminFeedback,
  fetchAdminAnalytics,
  fetchAdminFeedback,
  formatRupiah,
  type StorageMode,
  UnauthorizedError,
} from '../../services/siteApi';
import { PaginationControls, paginateItems } from '../PaginationControls';
import { FONT_PRESETS, resolveTheme } from '../../utils/theme';

export type AdminDashboardTargetTab = 'products' | 'content' | 'theme' | 'database';
const DASHBOARD_PAGE_SIZE = 8;

interface DashboardTabProps {
  products: Product[];
  settings: SiteSettings;
  storageMode: StorageMode;
  onNavigateTab: (tab: AdminDashboardTargetTab) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

const EMPTY_SUMMARY: AnalyticsSummary = {
  totalUniqueWebViews: 0,
  totalUniqueProductViews: 0,
  totalUniqueProductClicks: 0,
  products: [],
  updatedAt: '',
};

let cachedAnalyticsSummary: AnalyticsSummary | null = null;
let cachedAdminFeedback: SiteFeedback[] | null = null;

/**
 * Main overview tab inside the Admin Panel displaying unique-IP web traffic,
 * top performing templates, storefront readiness checklist, and per-template metrics.
 */
export const DashboardTab: React.FC<DashboardTabProps> = ({
  products,
  settings,
  storageMode,
  onNavigateTab,
  onNotify,
  onAuthExpired,
}) => {
  const [summary, setSummary] = useState<AnalyticsSummary>(
    () => cachedAnalyticsSummary ?? EMPTY_SUMMARY,
  );
  const [feedbackList, setFeedbackList] = useState<SiteFeedback[]>(
    () => cachedAdminFeedback ?? [],
  );
  const [deletingFeedbackId, setDeletingFeedbackId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => cachedAnalyticsSummary === null);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<'clicks' | 'views' | 'order'>('clicks');
  const [currentPage, setCurrentPage] = useState(1);

  const loadAnalytics = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else if (cachedAnalyticsSummary === null) {
        setLoading(true);
      }

      try {
        const [result, fbItems] = await Promise.all([
          fetchAdminAnalytics(),
          fetchAdminFeedback().catch((fbErr) => {
            if (fbErr instanceof UnauthorizedError) throw fbErr;
            return cachedAdminFeedback ?? [];
          }),
        ]);
        cachedAnalyticsSummary = result;
        cachedAdminFeedback = fbItems;
        setSummary(result);
        setFeedbackList(fbItems);
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          cachedAnalyticsSummary = null;
          cachedAdminFeedback = null;
          onAuthExpired();
          return;
        }
        onNotify(
          err instanceof Error ? err.message : 'Gagal memuat statistik pengunjung.',
          'error',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onAuthExpired, onNotify],
  );

  const handleDeleteFeedback = async (id: string) => {
    setDeletingFeedbackId(id);
    const prev = feedbackList;
    const next = prev.filter((item) => item.id !== id);
    setFeedbackList(next);
    cachedAdminFeedback = next;
    try {
      await deleteAdminFeedback(id);
      onNotify('Masukan pengunjung dihapus.');
    } catch (err) {
      setFeedbackList(prev);
      cachedAdminFeedback = prev;
      if (err instanceof UnauthorizedError) {
        onAuthExpired();
        return;
      }
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus masukan.', 'error');
    } finally {
      setDeletingFeedbackId(null);
    }
  };

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const productMetricsMap = useMemo(() => {
    const map = new Map<string, { uniqueViews: number; uniqueClicks: number }>();
    for (const item of summary.products) {
      map.set(item.productId, {
        uniqueViews: item.uniqueViews,
        uniqueClicks: item.uniqueClicks,
      });
    }
    return map;
  }, [summary.products]);

  const rows = useMemo(() => {
    const list = products.map((product, index) => {
      const stats = productMetricsMap.get(product.id) ?? {
        uniqueViews: 0,
        uniqueClicks: 0,
      };
      const ctr =
        stats.uniqueViews > 0
          ? Math.round((stats.uniqueClicks / stats.uniqueViews) * 1000) / 10
          : 0;
      return {
        product,
        orderIndex: index,
        uniqueViews: stats.uniqueViews,
        uniqueClicks: stats.uniqueClicks,
        ctr,
      };
    });

    if (sortBy === 'clicks') {
      list.sort(
        (a, b) =>
          b.uniqueClicks - a.uniqueClicks ||
          b.uniqueViews - a.uniqueViews ||
          a.orderIndex - b.orderIndex,
      );
    } else if (sortBy === 'views') {
      list.sort(
        (a, b) =>
          b.uniqueViews - a.uniqueViews ||
          b.uniqueClicks - a.uniqueClicks ||
          a.orderIndex - b.orderIndex,
      );
    }

    return list;
  }, [products, productMetricsMap, sortBy]);

  const topTemplates = useMemo(() => {
    return [...rows]
      .sort(
        (a, b) =>
          b.uniqueClicks - a.uniqueClicks ||
          b.uniqueViews - a.uniqueViews ||
          a.orderIndex - b.orderIndex,
      )
      .slice(0, 3);
  }, [rows]);

  useEffect(() => {
    setCurrentPage(1);
  }, [sortBy]);

  const {
    safePage,
    startIndex,
    pageItems: paginatedRows,
  } = useMemo(() => paginateItems(rows, currentPage, DASHBOARD_PAGE_SIZE), [rows, currentPage]);

  const maxMetric = useMemo(() => {
    let highest = 1;
    for (const row of rows) {
      if (row.uniqueViews > highest) highest = row.uniqueViews;
      if (row.uniqueClicks > highest) highest = row.uniqueClicks;
    }
    return highest;
  }, [rows]);

  const visibleCount = useMemo(
    () => products.filter((item) => item.isVisible).length,
    [products],
  );
  const hiddenCount = products.length - visibleCount;
  const demoCount = useMemo(
    () => products.filter((item) => item.hasDemo || Boolean(item.demoUrl?.trim())).length,
    [products],
  );

  const overallCtr = useMemo(() => {
    if (summary.totalUniqueWebViews <= 0) return '0%';
    const ratio = (summary.totalUniqueProductClicks / summary.totalUniqueWebViews) * 100;
    return `${Math.round(ratio * 10) / 10}%`;
  }, [summary.totalUniqueProductClicks, summary.totalUniqueWebViews]);

  const formattedUpdated = useMemo(() => {
    if (!summary.updatedAt) return 'Baru saja';
    const date = new Date(summary.updatedAt);
    if (Number.isNaN(date.getTime())) return 'Baru saja';
    return date.toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }, [summary.updatedAt]);

  const activeTheme = resolveTheme(settings.theme);
  const activeFontLabel =
    FONT_PRESETS.find((f) => f.id === activeTheme.fontPreset)?.label || 'Editorial Klasik';

  const checklist = [
    {
      icon: <ShoppingBag className="h-3.5 w-3.5" />,
      label: 'Katalog Template Publik',
      detail: `${visibleCount} tampil di web (${hiddenCount} disembunyikan)`,
      ready: visibleCount > 0,
      tab: 'products' as AdminDashboardTargetTab,
    },
    {
      icon: <MessageCircle className="h-3.5 w-3.5" />,
      label: 'WhatsApp Mengambang & CP',
      detail: settings.whatsappUrl?.trim()
        ? `Aktif (${settings.whatsappUrl.trim()})`
        : 'Nomor WA belum diisi — klik untuk pasang',
      ready: Boolean(settings.whatsappUrl?.trim()),
      tab: 'content' as AdminDashboardTargetTab,
    },
    {
      icon: <Share2 className="h-3.5 w-3.5" />,
      label: 'Kontak TikTok & Instagram',
      detail:
        settings.tiktokUrl?.trim() || settings.instagramUrl?.trim()
          ? `TikTok: ${settings.tiktokHandle || '-'} • IG: ${settings.instagramHandle || '-'}`
          : 'Belum ada tautan sosmed aktif',
      ready: Boolean(settings.tiktokUrl?.trim() || settings.instagramUrl?.trim()),
      tab: 'content' as AdminDashboardTargetTab,
    },
    {
      icon: <Play className="h-3.5 w-3.5" />,
      label: 'Demo Spreadsheet Interaktif',
      detail:
        demoCount > 0
          ? `${demoCount} template sudah punya link demo`
          : 'Opsional — tempel link Google Sheets demo di Kelola Produk',
      ready: demoCount > 0,
      tab: 'products' as AdminDashboardTargetTab,
    },
    {
      icon: <Palette className="h-3.5 w-3.5" />,
      label: 'Tema, Font & Garis Grid',
      detail: `${activeFontLabel} • Grid ${activeTheme.showGridLines ? 'Aktif' : 'Nonaktif'}`,
      ready: true,
      tab: 'theme' as AdminDashboardTargetTab,
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* Welcome & Analytics Info Banner */}
      <div className="cute-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl t-soft t-primary-text border t-border shadow-2xs">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h2 className="font-editorial text-lg sm:text-xl font-bold t-primary-text">
                Dashboard &amp; Laporan Toko
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border t-border t-soft px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold t-primary-text">
                <ShieldCheck className="h-3 w-3 t-accent-text" />
                IP Unik Aktif
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border t-border t-bg px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold t-text opacity-85">
                {storageMode === 'api' ? (
                  <>
                    <Cloud className="h-3 w-3 t-accent-text" />
                    <span>Cloud Sinkron</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3 t-accent-text" />
                    <span>Mode Lokal</span>
                  </>
                )}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed opacity-75">
              Views &amp; klik dihitung per <strong>IP unik</strong> agar refresh berulang tidak
              menggandakan angka. Pembaruan:{' '}
              <span className="font-semibold t-text">{formattedUpdated}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics(true)}
          disabled={loading || refreshing}
          className="cute-pill inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full border t-border t-soft px-4 py-2 text-xs font-bold t-primary-text hover:opacity-85 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Memuat...' : 'Segarkan Data'}</span>
        </button>
      </div>

      {/* 4 Main KPI Summary Cards (2x2 clean grid on mobile, 4 columns on wide screens) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="cute-card min-w-0 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-70">
              Views Web
            </span>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
              <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <p className="mt-2 sm:mt-3 font-editorial text-2xl sm:text-3xl font-bold t-text">
            {loading ? '...' : summary.totalUniqueWebViews.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] opacity-70">Pengunjung IP unik</p>
        </div>

        <div className="cute-card min-w-0 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-70">
              Views Produk
            </span>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <p className="mt-2 sm:mt-3 font-editorial text-2xl sm:text-3xl font-bold t-text">
            {loading ? '...' : summary.totalUniqueProductViews.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] opacity-70">Detail / demo dibuka</p>
        </div>

        <div className="cute-card min-w-0 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-70">
              Klik Beli
            </span>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-accent-text">
              <MousePointerClick className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <p className="mt-2 sm:mt-3 font-editorial text-2xl sm:text-3xl font-bold t-text">
            {loading ? '...' : summary.totalUniqueProductClicks.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] opacity-70">
            Rasio klik: <span className="font-bold t-primary-text">{overallCtr}</span>
          </p>
        </div>

        <div className="cute-card min-w-0 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-70">
              Etalase &amp; Demo
            </span>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
              <PackageCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <p className="mt-2 sm:mt-3 font-editorial text-2xl sm:text-3xl font-bold t-text">
            {visibleCount}
            <span className="text-sm sm:text-base font-normal opacity-60"> / {products.length}</span>
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] opacity-70">
            {demoCount} demo • {hiddenCount} sembunyi
          </p>
        </div>
      </div>

      {/* Top 3 Leaderboard + Store Readiness Checklist */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12 min-w-0">
        {/* Top 3 Templates */}
        <div className="cute-card min-w-0 p-4 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b t-border pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
                <Award className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="font-editorial text-base sm:text-lg font-bold t-primary-text">
                  Peringkat Template Teratas
                </h3>
                <p className="text-[11px] sm:text-xs opacity-70">
                  3 template dengan minat klik &amp; views IP unik tertinggi
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="shrink-0 text-xs font-bold t-accent-text hover:underline"
            >
              Atur Produk →
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {topTemplates.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-65">Belum ada data template.</p>
            ) : (
              topTemplates.map((item, idx) => (
                <div
                  key={item.product.id}
                  className="flex flex-col gap-2 rounded-2xl border t-border t-bg px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${idx === 0
                        ? 't-gradient-btn shadow-2xs'
                        : 'border t-border t-soft t-primary-text'
                        }`}
                    >
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold t-text">{item.product.name}</p>
                      <p className="truncate text-[11px] opacity-70">
                        {item.product.category} • {formatRupiah(item.product.price) || 'Custom'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full border t-border t-surface px-2.5 py-0.5 font-semibold t-text">
                      <Eye className="h-3 w-3 t-primary-text" />
                      {item.uniqueViews}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border t-border t-soft px-2.5 py-0.5 font-bold t-primary-text">
                      <MousePointerClick className="h-3 w-3 t-accent-text" />
                      {item.uniqueClicks}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Storefront Readiness Checklist */}
        <div className="cute-card min-w-0 p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center gap-2.5 border-b t-border pb-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-editorial text-base sm:text-lg font-bold t-primary-text">
                Checklist Kelengkapan Website
              </h3>
              <p className="text-[11px] sm:text-xs opacity-70">
                Pantau cepat bagian website yang aktif atau perlu dilengkapi
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {checklist.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className="flex w-full items-center justify-between gap-2.5 rounded-2xl border t-border t-bg px-3 py-2.5 text-left transition hover:t-soft"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border t-border t-surface t-primary-text">
                    {item.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold t-text">{item.label}</p>
                    <p className="truncate text-[11px] opacity-70">{item.detail}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${item.ready
                    ? 'border t-border t-soft t-primary-text'
                    : 'border border-amber-300 bg-amber-50 text-amber-800'
                    }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {item.ready ? 'Siap' : 'Lengkapi'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Per-Template Performance Report (Mobile Card List + Desktop Table) */}
      <div className="cute-card min-w-0 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b t-border pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 font-editorial text-lg font-bold t-primary-text">
              <TrendingUp className="h-4 w-4" />
              <span>Laporan Lengkap Per Template (IP Unik)</span>
            </h3>
            <p className="mt-0.5 text-xs opacity-70">
              Memantau berapa kali setiap template dilihat detailnya, diklik tombol beli/lihat,
              serta rasio ketertarikannya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold opacity-65">Urutkan:</span>
            {(
              [
                {
                  id: 'clicks',
                  label: 'Klik Terbanyak',
                  icon: <MousePointerClick className="h-3 w-3" />,
                },
                {
                  id: 'views',
                  label: 'Views Terbanyak',
                  icon: <Eye className="h-3 w-3" />,
                },
                {
                  id: 'order',
                  label: 'Urutan Katalog',
                  icon: <ListOrdered className="h-3 w-3" />,
                },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSortBy(option.id)}
                className={`cute-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${sortBy === option.id
                  ? 't-primary-bg text-white shadow-sm'
                  : 'border t-border t-soft t-text hover:opacity-85'
                  }`}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm opacity-65">
            Memuat laporan statistik template...
          </div>
        ) : rows.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold t-text">Belum ada template di katalog.</p>
            <p className="mt-1 text-xs opacity-65">
              Tambahkan template pertama Anda di menu Kelola Produk.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Friendly Cards (< md) */}
            <div className="mt-4 space-y-3 md:hidden">
              {paginatedRows.map((row, localIdx) => {
                const rowNumber = startIndex + localIdx + 1;
                const viewPercent = Math.round((row.uniqueViews / maxMetric) * 100);
                const clickPercent = Math.round((row.uniqueClicks / maxMetric) * 100);
                return (
                  <div
                    key={row.product.id}
                    className="rounded-2xl border t-border t-bg p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold opacity-55">#{rowNumber}</span>
                          <p className="text-xs font-bold t-text break-words">
                            {row.product.name}
                          </p>
                        </div>
                        <p className="mt-0.5 text-[11px] opacity-70">
                          {row.product.category || 'Template Excel'} •{' '}
                          <span className="font-semibold t-primary-text">
                            {formatRupiah(row.product.price) || 'Konsultasi'}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${row.product.isVisible
                            ? 'border t-border t-soft t-primary-text'
                            : 'bg-stone-100 text-stone-500'
                            }`}
                        >
                          {row.product.isVisible ? 'Tampil' : 'Sembunyi'}
                        </span>
                        {row.product.hasDemo || row.product.demoUrl ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full border t-border bg-white px-2 py-0.5 text-[10px] font-bold t-accent-text">
                            <Play className="h-2.5 w-2.5 fill-current" />
                            Demo
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl border t-border bg-white p-2 text-center">
                      <div>
                        <span className="block text-[10px] opacity-60">Views</span>
                        <span className="text-xs font-bold t-text">
                          {row.uniqueViews.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="border-x t-border">
                        <span className="block text-[10px] opacity-60">Klik</span>
                        <span className="text-xs font-bold t-primary-text">
                          {row.uniqueClicks.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] opacity-60">Rasio</span>
                        <span className="text-xs font-bold t-accent-text">{row.ctr}%</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-9 text-[10px] font-semibold opacity-65">Views</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full t-soft">
                          <div
                            className="h-full rounded-full t-accent-bg opacity-70"
                            style={{
                              width: `${Math.max(viewPercent, row.uniqueViews > 0 ? 4 : 0)}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-9 text-[10px] font-semibold opacity-65">Klik</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full t-soft">
                          <div
                            className="h-full rounded-full t-primary-bg"
                            style={{
                              width: `${Math.max(clickPercent, row.uniqueClicks > 0 ? 4 : 0)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-b t-border text-[11px] font-bold uppercase tracking-wider opacity-65">
                    <th className="py-2.5 pr-2 w-8">#</th>
                    <th className="py-2.5 pr-4">Template</th>
                    <th className="px-3 py-2.5 text-right">Views</th>
                    <th className="px-3 py-2.5 text-right">Klik</th>
                    <th className="px-3 py-2.5 text-right">Rasio</th>
                    <th className="pl-4 py-2.5">Perbandingan Trafik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]/45 text-sm">
                  {paginatedRows.map((row, localIdx) => {
                    const rowNumber = startIndex + localIdx + 1;
                    const viewPercent = Math.round((row.uniqueViews / maxMetric) * 100);
                    const clickPercent = Math.round((row.uniqueClicks / maxMetric) * 100);
                    return (
                      <tr key={row.product.id} className="transition hover:t-bg">
                        <td className="py-3.5 pr-2 text-xs font-bold opacity-55">
                          {rowNumber}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold t-text">{row.product.name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${row.product.isVisible
                                ? 'border t-border t-soft t-primary-text'
                                : 'bg-stone-100 text-stone-500'
                                }`}
                            >
                              {row.product.isVisible ? 'Tampil' : 'Tersembunyi'}
                            </span>
                            {row.product.hasDemo || row.product.demoUrl ? (
                              <span className="inline-flex items-center gap-1 rounded-full border t-border t-bg px-2 py-0.5 text-[10px] font-bold t-accent-text">
                                <Play className="h-2.5 w-2.5 fill-current" />
                                Demo
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] opacity-70">
                            <span>{row.product.category || 'Template Excel'}</span>
                            <span>•</span>
                            <span className="font-semibold t-primary-text">
                              {formatRupiah(row.product.price) || 'Konsultasi / Custom'}
                            </span>
                          </div>
                        </td>

                        <td className="px-3 py-3.5 text-right font-semibold t-text">
                          {row.uniqueViews.toLocaleString('id-ID')}
                        </td>

                        <td className="px-3 py-3.5 text-right font-bold t-primary-text">
                          {row.uniqueClicks.toLocaleString('id-ID')}
                        </td>

                        <td className="px-3 py-3.5 text-right">
                          <span className="inline-flex rounded-full border t-border t-soft px-2.5 py-0.5 text-xs font-bold t-primary-text">
                            {row.ctr}%
                          </span>
                        </td>

                        <td className="pl-4 py-3.5">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="w-10 text-[10px] font-semibold opacity-65">
                                Views
                              </span>
                              <div className="h-2 flex-1 overflow-hidden rounded-full t-soft">
                                <div
                                  className="h-full rounded-full t-accent-bg opacity-65 transition-all"
                                  style={{
                                    width: `${Math.max(viewPercent, row.uniqueViews > 0 ? 4 : 0)}%`,
                                  }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="w-10 text-[10px] font-semibold opacity-65">
                                Klik
                              </span>
                              <div className="h-2 flex-1 overflow-hidden rounded-full t-soft">
                                <div
                                  className="h-full rounded-full t-primary-bg transition-all"
                                  style={{
                                    width: `${Math.max(clickPercent, row.uniqueClicks > 0 ? 4 : 0)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={safePage}
              totalItems={rows.length}
              pageSize={DASHBOARD_PAGE_SIZE}
              itemLabel="template"
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

      {/* Quick Shortcuts ordered from most important to least important */}
      <div className="cute-card min-w-0 p-4 sm:p-6">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider opacity-70">
          <Zap className="h-3.5 w-3.5 shrink-0 t-accent-text" />
          <span className="truncate">Akses Cepat Pengelolaan</span>
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="cute-pill group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border t-border t-surface t-primary-text shadow-2xs">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Kelola Produk</p>
                <p className="text-[11px] opacity-65">Tambah, harga &amp; demo</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('content')}
            className="cute-pill group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border t-border t-surface t-primary-text shadow-2xs">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Isi Halaman &amp; CP</p>
                <p className="text-[11px] opacity-65">Teks, WA, TikTok &amp; IG</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('theme')}
            className="cute-pill group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border t-border t-surface t-primary-text shadow-2xs">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Tema &amp; Font</p>
                <p className="text-[11px] opacity-65">Atur warna web &amp; admin</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('database')}
            className="cute-pill group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border t-border t-surface t-primary-text shadow-2xs">
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Akun &amp; Password</p>
                <p className="text-[11px] opacity-65">Ganti password masuk</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Visitor Feedback Viewer (Strict 1 IP = 1 Comment Anti-Spam) */}
      <div className="cute-card min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b t-border pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-editorial text-base sm:text-lg font-bold t-text">
                Masukan &amp; Saran Pengunjung ({feedbackList.length})
              </h3>
              <p className="text-[11px] opacity-65">
                Dibatasi ketat 1 pesan per IP unik di database untuk mencegah spam &amp; DoS.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadAnalytics(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border t-border t-surface px-3.5 py-2 text-xs font-semibold t-primary-text hover:t-soft disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>

        {feedbackList.length === 0 ? (
          <div className="py-8 text-center text-xs opacity-65">
            Belum ada pesan masukan dari pengunjung.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {feedbackList.map((fb) => {
              const dt = new Date(fb.createdAt);
              const dateText = Number.isNaN(dt.getTime())
                ? ''
                : dt.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
              return (
                <div
                  key={fb.id}
                  className="flex flex-col gap-2 rounded-xl border t-border t-bg p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold t-primary-text">
                        {fb.senderName || 'Pengunjung'}
                      </span>
                      {dateText ? (
                        <span className="text-[11px] opacity-55">• {dateText}</span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed t-text break-words">
                      {fb.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={deletingFeedbackId === fb.id}
                    onClick={() => void handleDeleteFeedback(fb.id)}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    title="Hapus masukan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
