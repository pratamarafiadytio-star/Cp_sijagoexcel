import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Eye,
  FileText,
  Globe,
  KeyRound,
  MousePointerClick,
  PackageCheck,
  Palette,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AnalyticsSummary, Product } from '../../types/site';
import {
  fetchAdminAnalytics,
  formatRupiah,
  UnauthorizedError,
} from '../../services/siteApi';
import { PaginationControls, paginateItems } from '../PaginationControls';

export type AdminDashboardTargetTab = 'products' | 'content' | 'theme' | 'database';
const DASHBOARD_PAGE_SIZE = 8;

interface DashboardTabProps {
  products: Product[];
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

/**
 * Main overview tab inside the Admin Panel displaying unique-IP web traffic,
 * per-template unique views/clicks, and quick shortcuts ordered by importance.
 */
export const DashboardTab: React.FC<DashboardTabProps> = ({
  products,
  onNavigateTab,
  onNotify,
  onAuthExpired,
}) => {
  const [summary, setSummary] = useState<AnalyticsSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<'clicks' | 'views' | 'order'>('clicks');
  const [currentPage, setCurrentPage] = useState(1);

  const loadAnalytics = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const result = await fetchAdminAnalytics();
        setSummary(result);
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          onAuthExpired();
          return;
        }
        onNotify(
          err instanceof Error ? err.message : 'Gagal memuat statistik pengunjung.',
          'error'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onAuthExpired, onNotify]
  );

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
          a.orderIndex - b.orderIndex
      );
    } else if (sortBy === 'views') {
      list.sort(
        (a, b) =>
          b.uniqueViews - a.uniqueViews ||
          b.uniqueClicks - a.uniqueClicks ||
          a.orderIndex - b.orderIndex
      );
    }

    return list;
  }, [products, productMetricsMap, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [sortBy]);

  const { safePage, pageItems: paginatedRows } = useMemo(
    () => paginateItems(rows, currentPage, DASHBOARD_PAGE_SIZE),
    [rows, currentPage],
  );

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
    [products]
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border t-border t-surface p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl t-soft t-primary-text border t-border">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-editorial text-xl font-bold t-primary-text">
                Dashboard & Laporan Pengunjung
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                <Sparkles className="h-3 w-3" />
                Hitung IP Unik
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed opacity-75">
              Menghitung pengunjung unik berdasarkan alamat IP (1 IP = 1 hit per web atau per
              template), sehingga refresh berulang tidak menggandakan statistik. Diperbarui:{' '}
              <span className="font-semibold t-text">{formattedUpdated}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics(true)}
          disabled={loading || refreshing}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border t-border t-bg px-4 py-2 text-xs font-bold t-primary-text transition hover:opacity-85 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Memuat...' : 'Segarkan Data'}
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border t-border t-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Total Views Web
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl t-soft t-primary-text">
              <Globe className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-editorial text-3xl font-bold t-text">
            {loading ? '...' : summary.totalUniqueWebViews.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[11px] opacity-70">Pengunjung unik (per IP)</p>
        </div>

        <div className="rounded-3xl border t-border t-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Views Template
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Eye className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-editorial text-3xl font-bold t-text">
            {loading ? '...' : summary.totalUniqueProductViews.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[11px] opacity-70">Total template dilihat (IP unik)</p>
        </div>

        <div className="rounded-3xl border t-border t-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Klik Beli / Detail
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <MousePointerClick className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-editorial text-3xl font-bold t-text">
            {loading ? '...' : summary.totalUniqueProductClicks.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[11px] opacity-70">
            Rasio klik web: <span className="font-bold text-emerald-700">{overallCtr}</span>
          </p>
        </div>

        <div className="rounded-3xl border t-border t-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Status Katalog
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <PackageCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-editorial text-3xl font-bold t-text">
            {visibleCount}
            <span className="text-base font-normal opacity-60"> / {products.length}</span>
          </p>
          <p className="mt-1 text-[11px] opacity-70">Template aktif di halaman depan</p>
        </div>
      </div>

      {/* Per-Template Performance Report */}
      <div className="rounded-3xl border t-border t-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b t-border pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 font-editorial text-lg font-bold t-primary-text">
              <TrendingUp className="h-4 w-4" />
              Laporan Per Template (IP Unik)
            </h3>
            <p className="mt-0.5 text-xs opacity-70">
              Rincian jumlah dilihat (detail/demo) dan klik tombol beli atau lihat per template.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold opacity-65">Urutkan:</span>
            {(
              [
                { id: 'clicks', label: 'Klik Terbanyak' },
                { id: 'views', label: 'Views Terbanyak' },
                { id: 'order', label: 'Urutan Katalog' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSortBy(option.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  sortBy === option.id
                    ? 't-primary-bg text-white shadow-sm'
                    : 't-soft t-text hover:opacity-85'
                }`}
              >
                {option.label}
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
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b t-border text-[11px] font-bold uppercase tracking-wider opacity-65">
                    <th className="py-2.5 pr-4">Template</th>
                    <th className="px-3 py-2.5 text-right">Views (IP Unik)</th>
                    <th className="px-3 py-2.5 text-right">Klik (IP Unik)</th>
                    <th className="px-3 py-2.5 text-right">Rasio Klik</th>
                    <th className="pl-4 py-2.5">Perbandingan Trafik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]/45 text-sm">
                  {paginatedRows.map((row) => {
                  const viewPercent = Math.round((row.uniqueViews / maxMetric) * 100);
                  const clickPercent = Math.round((row.uniqueClicks / maxMetric) * 100);
                  return (
                    <tr
                      key={row.product.id}
                      className="transition hover:t-bg"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold t-text">{row.product.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              row.product.isVisible
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-stone-100 text-stone-500'
                            }`}
                          >
                            {row.product.isVisible ? 'Tampil' : 'Tersembunyi'}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] opacity-70">
                          <span>{row.product.category || 'Template Excel'}</span>
                          <span>•</span>
                          <span className="font-semibold t-primary-text">
                            {formatRupiah(row.product.price)}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-right font-semibold t-text">
                        {row.uniqueViews.toLocaleString('id-ID')}
                      </td>

                      <td className="px-3 py-3.5 text-right font-bold text-emerald-700">
                        {row.uniqueClicks.toLocaleString('id-ID')}
                      </td>

                      <td className="px-3 py-3.5 text-right">
                        <span className="inline-flex rounded-full t-soft px-2.5 py-0.5 text-xs font-bold t-primary-text">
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
                                className="h-full rounded-full bg-sky-500 transition-all"
                                style={{ width: `${Math.max(viewPercent, row.uniqueViews > 0 ? 4 : 0)}%` }}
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
                                style={{ width: `${Math.max(clickPercent, row.uniqueClicks > 0 ? 4 : 0)}%` }}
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
      <div className="rounded-3xl border t-border t-surface p-5 shadow-sm sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-wider opacity-65">
          Akses Cepat Pengelolaan (Urutan Prioritas)
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl t-surface t-primary-text shadow-sm">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Kelola Produk</p>
                <p className="text-[11px] opacity-65">Tambah & atur etalase</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('content')}
            className="group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl t-surface t-primary-text shadow-sm">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Isi Halaman & CP</p>
                <p className="text-[11px] opacity-65">Teks, WA, TikTok & IG</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('theme')}
            className="group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl t-surface t-primary-text shadow-sm">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Tampilan & Font</p>
                <p className="text-[11px] opacity-65">Tema web & admin</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('database')}
            className="group flex items-center justify-between rounded-2xl border t-border t-bg p-3.5 text-left transition hover:t-soft"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl t-surface t-primary-text shadow-sm">
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold t-text">Akun & Password</p>
                <p className="text-[11px] opacity-65">Ubah nama & password</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 t-primary-text opacity-60 transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
