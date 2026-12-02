import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  DownloadCloud,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Info,
  Link2,
  Plus,
  Play,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Product, ProductDraft } from '../../types/site';
import {
  createProduct,
  deleteProduct,
  ensureCheckoutSuffix,
  formatRupiah,
  normalizeExternalUrl,
  reorderProducts,
  resolveProductCheckoutUrl,
  UnauthorizedError,
  updateProduct,
  updateSiteSettings,
} from '../../services/siteApi';
import { PaginationControls, paginateItems } from '../PaginationControls';

const ProductFormModal = lazy(() =>
  import('./ProductFormModal').then((mod) => ({ default: mod.ProductFormModal })),
);
const LynkPullModal = lazy(() =>
  import('./LynkPullModal').then((mod) => ({ default: mod.LynkPullModal })),
);

interface ProductManagerProps {
  products: Product[];
  heroFeaturedIds?: string[];
  defaultLynkUrl: string;
  onRefresh: () => Promise<void>;
  onProductsChange: (products: Product[]) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

type VisibilityFilter = 'all' | 'visible' | 'hidden';
const ADMIN_PRODUCTS_PAGE_SIZE = 8;

export const ProductManager: React.FC<ProductManagerProps> = ({
  products,
  heroFeaturedIds,
  defaultLynkUrl,
  onRefresh,
  onProductsChange,
  onNotify,
  onAuthExpired,
}) => {
  const [listSearch, setListSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisibilityFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pullModalOpen, setPullModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [checkoutDrafts, setCheckoutDrafts] = useState<Record<string, string>>({});
  const [savingCheckoutId, setSavingCheckoutId] = useState<string | null>(null);
  const [demoDrafts, setDemoDrafts] = useState<Record<string, string>>({});
  const [savingDemoId, setSavingDemoId] = useState<string | null>(null);
  const [slotIds, setSlotIds] = useState<[string, string, string]>(['', '', '']);
  const [onlyDemoInTopThree, setOnlyDemoInTopThree] = useState(true);
  const [savingTopThree, setSavingTopThree] = useState(false);

  const defaultTopThreeIds = useMemo<[string, string, string]>(() => {
    const visible = products.filter((p) => p.isVisible);
    const configured = Array.isArray(heroFeaturedIds) ? heroFeaturedIds.filter(Boolean) : [];
    const picked: string[] = [];
    const seen = new Set<string>();

    for (const id of configured) {
      if (visible.some((p) => p.id === id) && !seen.has(id)) {
        picked.push(id);
        seen.add(id);
      }
      if (picked.length >= 3) break;
    }
    if (picked.length < 3) {
      for (const p of visible) {
        if (seen.has(p.id)) continue;
        if (p.hasDemo || Boolean(p.demoUrl?.trim())) {
          picked.push(p.id);
          seen.add(p.id);
        }
        if (picked.length >= 3) break;
      }
    }
    if (picked.length < 3) {
      for (const p of visible) {
        if (seen.has(p.id)) continue;
        picked.push(p.id);
        seen.add(p.id);
        if (picked.length >= 3) break;
      }
    }
    return [picked[0] || '', picked[1] || '', picked[2] || ''];
  }, [products, heroFeaturedIds]);

  useEffect(() => {
    setSlotIds(defaultTopThreeIds);
  }, [defaultTopThreeIds]);

  const { visibleCount, hiddenCount, demoCount } = useMemo(() => {
    let visible = 0;
    let demo = 0;
    for (const p of products) {
      if (p.isVisible) visible += 1;
      if (p.hasDemo || Boolean(p.demoUrl?.trim())) demo += 1;
    }
    return {
      visibleCount: visible,
      hiddenCount: products.length - visible,
      demoCount: demo,
    };
  }, [products]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category.trim()).filter(Boolean)));
    return ['Semua', ...unique];
  }, [products]);

  const isFiltered =
    Boolean(listSearch.trim()) || statusFilter !== 'all' || categoryFilter !== 'Semua';

  const filteredProducts = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'visible' && !p.isVisible) return false;
      if (statusFilter === 'hidden' && p.isVisible) return false;
      if (categoryFilter !== 'Semua' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.lynkUrl.toLowerCase().includes(q)
      );
    });
  }, [products, listSearch, statusFilter, categoryFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [listSearch, statusFilter, categoryFilter]);

  const {
    safePage,
    startIndex,
    pageItems: paginatedProducts,
  } = useMemo(
    () => paginateItems(filteredProducts, currentPage, ADMIN_PRODUCTS_PAGE_SIZE),
    [filteredProducts, currentPage],
  );

  const handleError = (err: unknown, fallback: string) => {
    if (err instanceof UnauthorizedError) {
      onAuthExpired();
      return;
    }
    onNotify(err instanceof Error ? err.message : fallback, 'error');
  };

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSaveModal = async (payload: ProductDraft, editingId: string | null) => {
    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        onProductsChange(products.map((p) => (p.id === editingId ? updated : p)));
        onNotify(`Produk "${payload.name}" berhasil diperbarui.`);
      } else {
        const created = await createProduct(payload);
        onProductsChange([...products, created]);
        onNotify(`Produk "${payload.name}" ditambahkan ke etalase publik!`);
      }
    } catch (err) {
      handleError(err, 'Gagal menyimpan produk');
      throw err;
    }
  };

  const handleDuplicate = async (product: Product) => {
    try {
      const created = await createProduct({
        name: `${product.name} (Salinan)`,
        description: product.description,
        price: product.price,
        lynkUrl: product.lynkUrl,
        checkoutUrl: product.checkoutUrl,
        demoUrl: product.demoUrl,
        category: product.category,
        badge: product.badge,
        fileFormat: product.fileFormat,
        thumbnailUrl: product.thumbnailUrl,
        galleryUrls: product.galleryUrls || [],
        isVisible: false,
      });
      onProductsChange([...products, created]);
      onNotify(`Salinan "${product.name}" dibuat (dalam status disembunyikan).`);
    } catch (err) {
      handleError(err, 'Gagal menduplikasi produk');
    }
  };

  const handleToggleVisibility = async (product: Product) => {
    const previous = products;
    const nextVisible = !product.isVisible;
    // Optimistic instant status update (0ms) so admin UI never feels sluggish
    onProductsChange(
      products.map((p) => (p.id === product.id ? { ...p, isVisible: nextVisible } : p)),
    );
    try {
      await updateProduct(product.id, { isVisible: nextVisible });
      onNotify(
        nextVisible
          ? `"${product.name}" sekarang tampil di halaman publik.`
          : `"${product.name}" disembunyikan dari halaman publik.`,
      );
    } catch (err) {
      onProductsChange(previous);
      handleError(err, 'Gagal mengubah status tampil');
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= products.length) return;
    const previous = products;
    const next = [...products];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onProductsChange(next.map((p, idx) => ({ ...p, sortOrder: idx + 1 })));
    try {
      await reorderProducts(next.map((p) => p.id));
    } catch (err) {
      onProductsChange(previous);
      handleError(err, 'Gagal mengubah urutan produk');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const previous = products;
    setDeleteTarget(null);
    onProductsChange(products.filter((p) => p.id !== target.id));
    try {
      await deleteProduct(target.id);
      onNotify(`"${target.name}" dihapus dari etalase.`);
    } catch (err) {
      onProductsChange(previous);
      handleError(err, 'Gagal menghapus produk');
    }
  };

  const handleSaveInlineDemo = async (product: Product) => {
    const raw = (demoDrafts[product.id] ?? product.demoUrl ?? '').trim();
    const normalized =
      raw && !/^https?:\/\//i.test(raw) ? `https://${raw.replace(/^\/+/, '')}` : raw;
    const previous = products;
    setSavingDemoId(product.id);
    onProductsChange(
      products.map((p) =>
        p.id === product.id
          ? { ...p, demoUrl: normalized, hasDemo: Boolean(normalized) }
          : p,
      ),
    );
    try {
      await updateProduct(product.id, { demoUrl: normalized });
      setDemoDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      onNotify(
        normalized
          ? `Link demo "${product.name}" disimpan! Tombol Coba Demo sekarang tampil di halaman user.`
          : `Link demo "${product.name}" dihapus.`,
      );
    } catch (err) {
      onProductsChange(previous);
      handleError(err, 'Gagal menyimpan link demo');
    } finally {
      setSavingDemoId(null);
    }
  };

  const handleSaveInlineCheckout = async (product: Product) => {
    const raw = (
      checkoutDrafts[product.id] ??
      resolveProductCheckoutUrl(product.checkoutUrl, product.lynkUrl, defaultLynkUrl)
    ).trim();
    const targetUrl = raw
      ? resolveProductCheckoutUrl(raw, product.lynkUrl, defaultLynkUrl)
      : resolveProductCheckoutUrl(undefined, product.lynkUrl, defaultLynkUrl);
    const previous = products;
    setSavingCheckoutId(product.id);
    onProductsChange(
      products.map((p) => (p.id === product.id ? { ...p, checkoutUrl: targetUrl } : p)),
    );
    try {
      await updateProduct(product.id, { checkoutUrl: targetUrl });
      setCheckoutDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      onNotify(`Link Buy Now "${product.name}" disimpan: ${targetUrl}`);
    } catch (err) {
      onProductsChange(previous);
      handleError(err, 'Gagal menyimpan link Buy Now');
    } finally {
      setSavingCheckoutId(null);
    }
  };

  const handleSaveTopThree = async () => {
    const cleanIds: string[] = [];
    for (const rawId of slotIds) {
      const id = rawId.trim();
      if (id && !cleanIds.includes(id)) cleanIds.push(id);
    }
    if (cleanIds.length === 0) {
      onNotify('Pilih minimal 1 produk untuk kotak 3 produk teratas.', 'error');
      return;
    }

    const cleanSet = new Set(cleanIds);
    const normalizeDemo = (raw: string) => {
      const t = raw.trim();
      if (!t) return '';
      return /^https?:\/\//i.test(t) ? t : `https://${t.replace(/^\/+/, '')}`;
    };

    setSavingTopThree(true);
    try {
      const updates: Array<{ id: string; demoUrl: string }> = [];
      for (const id of cleanIds) {
        const prod = products.find((p) => p.id === id);
        if (!prod) continue;
        const nextUrl = normalizeDemo(demoDrafts[id] ?? prod.demoUrl ?? '');
        const currentUrl = (prod.demoUrl || '').trim();
        if (nextUrl !== currentUrl) {
          updates.push({ id, demoUrl: nextUrl });
        }
      }

      if (onlyDemoInTopThree) {
        for (const prod of products) {
          if (cleanSet.has(prod.id)) continue;
          if ((prod.demoUrl || '').trim() || prod.hasDemo) {
            updates.push({ id: prod.id, demoUrl: '' });
          }
        }
      }

      await Promise.all([
        ...updates.map((u) => updateProduct(u.id, { demoUrl: u.demoUrl })),
        updateSiteSettings({ heroFeaturedIds: cleanIds }),
      ]);

      setDemoDrafts((prev) => {
        const next = { ...prev };
        for (const u of updates) delete next[u.id];
        return next;
      });
      await onRefresh();
      onNotify('3 Produk Teratas (Hero) & Link Demo berhasil diperbarui!');
    } catch (err) {
      handleError(err, 'Gagal menyimpan pengaturan 3 produk teratas');
    } finally {
      setSavingTopThree(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Stats + Primary Actions + Helpful Guidance */}
      <div className="cute-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-2xl border t-border t-soft px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider t-primary-text">
                <ShoppingBag className="h-3 w-3" />
                Total Produk
              </span>
              <span className="mt-0.5 block font-editorial text-2xl font-bold t-text">
                {products.length}
              </span>
            </div>
            <div className="rounded-2xl border t-border t-bg px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider t-accent-text">
                <Eye className="h-3 w-3" />
                Tampil Publik
              </span>
              <span className="mt-0.5 block font-editorial text-2xl font-bold t-accent-text">
                {visibleCount}
              </span>
            </div>
            <div className="rounded-2xl border t-border t-bg px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-65">
                <EyeOff className="h-3 w-3" />
                Tersembunyi
              </span>
              <span className="mt-0.5 block font-editorial text-2xl font-bold opacity-75">
                {hiddenCount}
              </span>
            </div>
            <div className="rounded-2xl border t-border t-soft px-3.5 py-2.5 t-primary-text">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                <Play className="h-3 w-3 fill-current" />
                Demo Aktif
              </span>
              <span className="mt-0.5 block font-editorial text-2xl font-bold t-text">
                {demoCount}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPullModalOpen(true)}
              className="cute-pill inline-flex items-center gap-2 rounded-full border t-border t-soft px-4 py-2.5 text-xs font-semibold t-primary-text hover:opacity-85"
            >
              <DownloadCloud className="h-4 w-4" />
              <span>Impor Produk</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="cute-pill inline-flex items-center gap-2 rounded-full t-gradient-btn px-5 py-2.5 text-xs font-semibold shadow-md hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Produk</span>
            </button>
          </div>
        </div>

        <p className="flex items-start gap-2 rounded-2xl border t-border t-bg px-3.5 py-2.5 text-[11px] leading-relaxed opacity-80">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 t-primary-text" />
          <span>
            <strong>Panduan singkat:</strong> Gunakan panah <strong>↑ / ↓</strong> di kiri produk
            untuk mengatur urutan etalase, ubah <strong>Link Buy Now (CO)</strong> secara manual per
            produk (otomatis <strong className="font-formula">.../checkout</strong> untuk Lynk.id),
            atau tempel <strong>Link Demo Google Sheets</strong> langsung di setiap baris.
          </span>
        </p>
      </div>

      {/* Top-3 Hero Showcase & Demo Picker */}
      <div className="cute-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b t-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <h3 className="font-editorial text-lg font-bold t-text">
                3 Produk Teratas &amp; Link Demo (Kotak Paling Atas)
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed opacity-75">
              Pilih produk mana saja untuk tampil di kotak <strong>Pilihan Populer di Etalase</strong>{' '}
              bagian paling atas halaman utama &amp; urutan teratas etalase, sekaligus atur link demo
              Google Sheets-nya langsung di sini.
            </p>
          </div>

          <button
            type="button"
            disabled={savingTopThree}
            onClick={() => void handleSaveTopThree()}
            className="cute-pill inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full t-gradient-btn px-5 py-2.5 text-xs font-semibold shadow-sm hover:opacity-95 disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingTopThree ? 'Menyimpan...' : 'Simpan 3 Produk & Demo'}</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {[0, 1, 2].map((slotIdx) => {
            const selectedId = slotIds[slotIdx] || '';
            const selectedProd = products.find((p) => p.id === selectedId);
            const demoValue = selectedProd
              ? demoDrafts[selectedProd.id] ?? selectedProd.demoUrl ?? ''
              : '';
            const hasDemoLink = Boolean(demoValue.trim());

            return (
              <div
                key={slotIdx}
                className="flex min-w-0 flex-col justify-between rounded-2xl border t-border t-bg p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full t-primary-bg px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Slot #{slotIdx + 1}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        hasDemoLink
                          ? 'border border-[#99E2D8] bg-[#F0FDFA] text-[#0E8A7C]'
                          : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {hasDemoLink ? (
                        <>
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Demo Aktif
                        </>
                      ) : (
                        'Tanpa Demo'
                      )}
                    </span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide t-primary-text">
                      Pilih Produk
                    </label>
                    <select
                      value={selectedId}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setSlotIds((prev) => {
                          const updated: [string, string, string] = [...prev] as [
                            string,
                            string,
                            string,
                          ];
                          updated[slotIdx] = nextVal;
                          return updated;
                        });
                      }}
                      className="mt-1 w-full rounded-xl border t-input px-3 py-2 text-xs font-semibold"
                    >
                      <option value="">-- Pilih produk slot #{slotIdx + 1} --</option>
                      {products.map((p) => {
                        const prodHasDemo = Boolean(
                          (demoDrafts[p.id] ?? p.demoUrl ?? '').trim() || p.hasDemo,
                        );
                        return (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {!p.isVisible ? ' (Tersembunyi)' : ''}
                            {prodHasDemo ? ' ★ Demo' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-[#0E8A7C]">
                      Link Demo Google Sheets
                    </label>
                    <div className="mt-1 flex items-center gap-1.5">
                      <input
                        type="url"
                        disabled={!selectedProd}
                        value={demoValue}
                        onChange={(e) => {
                          if (!selectedProd) return;
                          const val = e.target.value;
                          setDemoDrafts((prev) => ({ ...prev, [selectedProd.id]: val }));
                        }}
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                        className="min-w-0 flex-1 rounded-xl border t-input px-3 py-2 text-xs disabled:opacity-50"
                      />
                      {selectedProd && hasDemoLink ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDemoDrafts((prev) => ({ ...prev, [selectedProd.id]: '' }))
                          }
                          title="Hapus link demo slot ini"
                          className="shrink-0 rounded-xl border t-border bg-white px-2.5 py-2 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <label className="mt-3.5 inline-flex cursor-pointer items-center gap-2 text-xs font-medium t-text opacity-85">
          <input
            type="checkbox"
            checked={onlyDemoInTopThree}
            onChange={(e) => setOnlyDemoInTopThree(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[var(--theme-primary)]"
          />
          <span>
            Hanya aktifkan tombol <strong>Demo</strong> untuk 3 produk teratas di atas (otomatis
            kosongkan demo pada produk lainnya saat disimpan)
          </span>
        </label>
      </div>

      {/* Product List & Filters */}
      <div className="cute-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b t-border pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'all', label: `Semua (${products.length})` },
                { key: 'visible', label: `Tampil (${visibleCount})` },
                { key: 'hidden', label: `Sembunyi (${hiddenCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  statusFilter === tab.key
                    ? 't-primary-bg text-white'
                    : 't-soft t-text border t-border hover:opacity-85'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter kategori"
              className="rounded-full border t-input px-3.5 py-1.5 text-xs font-semibold"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Semua' ? 'Semua Kategori' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 t-primary-text opacity-60" />
            <input
              type="search"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              placeholder="Cari nama, kategori, atau link..."
              className="w-full rounded-full border t-input py-2 pl-10 pr-4 text-xs"
            />
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl t-soft t-accent-text border t-border">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="mt-4 font-editorial text-xl font-bold t-text">
              {products.length === 0
                ? 'Belum ada produk di etalase'
                : 'Tidak ada produk yang cocok'}
            </p>
            <p className="mt-1 text-xs opacity-70">
              {products.length === 0
                ? 'Klik "Tambah Produk" atau "Impor Produk" untuk mengisi halaman publik.'
                : 'Ubah filter atau kata kunci pencarianmu.'}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 divide-y divide-[var(--theme-border)]/60">
              {paginatedProducts.map((product, localIndex) => {
                const index = startIndex + localIndex;
                return (
                <div
                  key={product.id}
                  className="flex flex-col gap-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between"
                >
                <div className="flex items-start gap-3.5 min-w-0">
                  {!isFiltered ? (
                    <div className="flex flex-col gap-1 pt-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMove(index, -1)}
                        className="rounded-md border t-border p-1 t-primary-text hover:t-soft disabled:opacity-30"
                        title="Naikkan urutan"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={index === products.length - 1}
                        onClick={() => handleMove(index, 1)}
                        className="rounded-md border t-border p-1 t-primary-text hover:t-soft disabled:opacity-30"
                        title="Turunkan urutan"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}

                  {product.thumbnailUrl || (product.galleryUrls && product.galleryUrls.length > 0) ? (
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border t-border bg-white p-1">
                      <img
                        src={product.thumbnailUrl || product.galleryUrls?.[0]}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                      {(product.galleryUrls?.length || 0) > 0 ? (
                        <span className="absolute bottom-1 right-1 rounded-full bg-slate-900/85 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          +{(product.galleryUrls?.length || 0)} foto
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-editorial text-lg font-bold t-text">
                        {product.name}
                      </h4>
                      <span className="rounded-full border t-border t-soft px-2.5 py-0.5 text-[11px] font-semibold t-primary-text">
                        {product.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full t-bg border t-border px-2 py-0.5 text-[10px] font-medium opacity-75">
                        <FileSpreadsheet className="h-2.5 w-2.5 t-accent-text" />
                        {product.fileFormat || 'Excel (.xlsx)'}
                      </span>
                      {product.badge ? (
                        <span className="rounded-full t-accent-bg px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          {product.badge}
                        </span>
                      ) : null}
                      {product.hasDemo || product.demoUrl ? (
                        <span className="rounded-full border border-[#99E2D8] bg-[#E6F7F5] px-2.5 py-0.5 text-[10px] font-semibold text-[#0E8A7C]">
                          Demo Aktif
                        </span>
                      ) : null}
                      {!product.isVisible ? (
                        <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          Tersembunyi
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1 max-w-2xl text-xs leading-relaxed opacity-75 line-clamp-2">
                      {product.description}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
                      <span className="font-semibold t-accent-text">
                        {product.price !== null ? formatRupiah(product.price) : 'Tanpa harga'}
                      </span>
                      <span className="opacity-30">•</span>
                      <a
                        href={normalizeExternalUrl(product.lynkUrl, defaultLynkUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-formula text-[11px] t-primary-text hover:underline truncate max-w-xs"
                      >
                        <span className="truncate">{product.lynkUrl}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </a>
                    </div>

                    {/* Inline Manual Link Buy Now / Checkout Per Produk */}
                    <div className="mt-3 flex flex-col gap-2 rounded-2xl border t-border t-soft/60 p-2.5 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold t-primary-text shrink-0">
                        <ShoppingCart className="h-3.5 w-3.5 t-accent-text" />
                        <span>Buy Now (CO):</span>
                      </div>
                      <input
                        type="text"
                        value={
                          checkoutDrafts[product.id] ??
                          resolveProductCheckoutUrl(
                            product.checkoutUrl,
                            product.lynkUrl,
                            defaultLynkUrl,
                          )
                        }
                        onChange={(e) =>
                          setCheckoutDrafts((prev) => ({
                            ...prev,
                            [product.id]: e.target.value,
                          }))
                        }
                        placeholder="https://lynk.id/.../checkout"
                        className="min-w-0 flex-1 rounded-xl border t-border bg-white px-3 py-1.5 font-formula text-[11px] t-text placeholder:text-slate-400 focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutDrafts((prev) => ({
                              ...prev,
                              [product.id]: ensureCheckoutSuffix(
                                prev[product.id] ??
                                  resolveProductCheckoutUrl(
                                    product.checkoutUrl,
                                    product.lynkUrl,
                                    defaultLynkUrl,
                                  ),
                                defaultLynkUrl,
                              ),
                            }))
                          }
                          className="rounded-xl border t-border bg-white px-2.5 py-1.5 text-[11px] font-semibold t-primary-text hover:t-soft"
                          title="Tambahkan /checkout di akhir link"
                        >
                          + /checkout
                        </button>
                        <a
                          href={normalizeExternalUrl(
                            checkoutDrafts[product.id] ??
                              resolveProductCheckoutUrl(
                                product.checkoutUrl,
                                product.lynkUrl,
                                defaultLynkUrl,
                              ),
                            defaultLynkUrl,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border t-border bg-white px-2.5 py-1.5 text-[11px] font-semibold t-accent-text hover:t-soft"
                          title="Buka halaman checkout"
                        >
                          <span>Tes</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          disabled={savingCheckoutId === product.id}
                          onClick={() => handleSaveInlineCheckout(product)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl t-primary-bg px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {savingCheckoutId === product.id ? 'Menyimpan...' : 'Simpan CO'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Link Demo Per Template */}
                    <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-[#99E2D8] bg-[#F2FBF9] p-2.5 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E8A7C] shrink-0">
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Link Demo:</span>
                      </div>
                      <input
                        type="text"
                        value={demoDrafts[product.id] ?? product.demoUrl ?? ''}
                        onChange={(e) =>
                          setDemoDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                        }
                        placeholder="Tempel link Google Sheets / Excel demo di sini..."
                        className="min-w-0 flex-1 rounded-xl border border-[#99E2D8] bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0E8A7C] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingDemoId === product.id}
                        onClick={() => handleSaveInlineDemo(product)}
                        className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl bg-[#0E8A7C] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B6E63] disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{savingDemoId === product.id ? 'Menyimpan...' : 'Simpan Demo'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Row Actions */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(product)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85 ${
                      product.isVisible
                        ? 'border t-border t-soft t-primary-text'
                        : 'border t-border t-surface opacity-75'
                    }`}
                    title={product.isVisible ? 'Sembunyikan dari publik' : 'Tampilkan di publik'}
                  >
                    {product.isVisible ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Tampil</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Sembunyi</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(product)}
                    className="inline-flex items-center gap-1 rounded-full border t-border t-surface px-3 py-1.5 text-xs font-semibold t-primary-text hover:t-soft"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicate(product)}
                    className="inline-flex items-center gap-1 rounded-full border t-border t-surface p-1.5 opacity-75 hover:t-soft hover:t-primary-text hover:opacity-100"
                    title="Duplikat produk"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50/70 p-1.5 text-red-700 hover:bg-red-100"
                    title="Hapus produk"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
                );
              })}
            </div>

            <PaginationControls
              currentPage={safePage}
              totalItems={filteredProducts.length}
              pageSize={ADMIN_PRODUCTS_PAGE_SIZE}
              itemLabel="produk"
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

      {/* Add / Edit Modal with Live Card Preview (lazy loaded on open) */}
      {modalOpen ? (
        <Suspense fallback={null}>
          <ProductFormModal
            open={modalOpen}
            editingProduct={editingProduct}
            defaultLynkUrl={defaultLynkUrl}
            onClose={() => {
              setModalOpen(false);
              setEditingProduct(null);
            }}
            onSubmit={handleSaveModal}
          />
        </Suspense>
      ) : null}

      {/* Lynk.id Pull & Bulk Import Modal (lazy loaded on open) */}
      {pullModalOpen ? (
        <Suspense fallback={null}>
          <LynkPullModal
            open={pullModalOpen}
            defaultLynkUrl={defaultLynkUrl}
            onClose={() => setPullModalOpen(false)}
            onImported={onRefresh}
            onNotify={onNotify}
          />
        </Suspense>
      ) : null}

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border t-border t-surface p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h4 className="mt-4 font-editorial text-xl font-bold t-text">
              Hapus produk dari etalase?
            </h4>
            <p className="mt-2 text-sm opacity-80">
              Produk <span className="font-semibold t-primary-text">{deleteTarget.name}</span> akan
              dihapus permanen. Jika hanya ingin menyembunyikan sementara, pakai tombol{' '}
              <span className="font-semibold">Tampil/Sembunyi</span>.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border t-border t-surface px-5 py-2.5 text-xs font-semibold t-text hover:t-soft"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
