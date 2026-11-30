import React, { useMemo, useState } from 'react';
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
  Link2,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { Product, ProductDraft } from '../../types/site';
import {
  createProduct,
  deleteProduct,
  formatRupiah,
  normalizeExternalUrl,
  reorderProducts,
  UnauthorizedError,
  updateProduct,
} from '../../services/siteApi';
import { ProductFormModal } from './ProductFormModal';
import { LynkPullModal } from './LynkPullModal';

interface ProductManagerProps {
  products: Product[];
  defaultLynkUrl: string;
  onRefresh: () => Promise<void>;
  onProductsChange: (products: Product[]) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

type VisibilityFilter = 'all' | 'visible' | 'hidden';

export const ProductManager: React.FC<ProductManagerProps> = ({
  products,
  defaultLynkUrl,
  onRefresh,
  onProductsChange,
  onNotify,
  onAuthExpired,
}) => {
  const [listSearch, setListSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisibilityFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pullModalOpen, setPullModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [demoDrafts, setDemoDrafts] = useState<Record<string, string>>({});
  const [savingDemoId, setSavingDemoId] = useState<string | null>(null);

  const visibleCount = products.filter((p) => p.isVisible).length;
  const hiddenCount = products.length - visibleCount;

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

  return (
    <div className="space-y-6">
      {/* Compact Stats + Primary Actions */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#F4CADA] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 soft-plum-shadow">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl border border-[#F4CADA] bg-[#FFF4F8] px-4 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#99325A]">
              Total Produk
            </span>
            <span className="font-editorial text-2xl font-bold text-[#3E2333]">
              {products.length}
            </span>
          </div>
          <div className="rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-4 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#BC3469]">
              Tampil di Publik
            </span>
            <span className="font-editorial text-2xl font-bold text-[#BC3469]">
              {visibleCount}
            </span>
          </div>
          <div className="rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-4 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3E2333]/60">
              Tersembunyi
            </span>
            <span className="font-editorial text-2xl font-bold text-[#3E2333]/75">
              {hiddenCount}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPullModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#99325A]/30 bg-[#FFF4F8] px-4 py-2.5 text-xs font-semibold text-[#99325A] transition-colors hover:bg-[#F4CADA]/60"
          >
            <DownloadCloud className="h-4 w-4" />
            <span>Tarik dari Lynk.id</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-full bg-[#99325A] px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-colors hover:bg-[#BC3469]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* Product List & Filters */}
      <div className="rounded-3xl border border-[#F4CADA] bg-white p-5 sm:p-6 soft-plum-shadow">
        <div className="flex flex-col gap-3 border-b border-[#F4CADA]/70 pb-4 lg:flex-row lg:items-center lg:justify-between">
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
                    ? 'bg-[#99325A] text-white'
                    : 'bg-[#FFF4F8] text-[#3E2333]/80 border border-[#F4CADA] hover:border-[#BC3469]'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter kategori"
              className="rounded-full border border-[#F4CADA] bg-[#FFFAF9] px-3.5 py-1.5 text-xs font-semibold text-[#3E2333] focus:border-[#BC3469] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Semua' ? 'Semua Kategori' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#99325A]/60" />
            <input
              type="search"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              placeholder="Cari nama, kategori, atau link..."
              className="w-full rounded-full border border-[#F4CADA] bg-[#FFFAF9] py-2 pl-10 pr-4 text-xs text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F5] text-[#BC3469] border border-[#F4CADA]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="mt-4 font-editorial text-xl font-bold text-[#3E2333]">
              {products.length === 0
                ? 'Belum ada produk di etalase'
                : 'Tidak ada produk yang cocok'}
            </p>
            <p className="mt-1 text-xs text-[#3E2333]/70">
              {products.length === 0
                ? 'Klik "Tambah Produk" atau "Tarik dari Lynk.id" untuk mengisi halaman publik.'
                : 'Ubah filter atau kata kunci pencarianmu.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#F4CADA]/60">
            {filteredProducts.map((product, index) => (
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
                        className="rounded-md border border-[#F4CADA] p-1 text-[#99325A] hover:bg-[#FFF0F5] disabled:opacity-30"
                        title="Naikkan urutan"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={index === products.length - 1}
                        onClick={() => handleMove(index, 1)}
                        className="rounded-md border border-[#F4CADA] p-1 text-[#99325A] hover:bg-[#FFF0F5] disabled:opacity-30"
                        title="Turunkan urutan"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}

                  {product.thumbnailUrl || (product.galleryUrls && product.galleryUrls.length > 0) ? (
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#F4CADA] bg-[#FFF4F8]">
                      <img
                        src={product.thumbnailUrl || product.galleryUrls?.[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                      {(product.galleryUrls?.length || 0) > 0 ? (
                        <span className="absolute bottom-1 right-1 rounded-full bg-[#3E2333]/85 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          +{(product.galleryUrls?.length || 0)} foto
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-editorial text-lg font-bold text-[#3E2333]">
                        {product.name}
                      </h4>
                      <span className="rounded-full border border-[#F4CADA] bg-[#FFF0F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#99325A]">
                        {product.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFAF9] border border-[#F4CADA] px-2 py-0.5 text-[10px] font-medium text-[#3E2333]/70">
                        <FileSpreadsheet className="h-2.5 w-2.5 text-[#BC3469]" />
                        {product.fileFormat || 'Excel (.xlsx)'}
                      </span>
                      {product.badge ? (
                        <span className="rounded-full bg-[#BC3469] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          {product.badge}
                        </span>
                      ) : null}
                      {product.hasDemo || product.demoUrl ? (
                        <span className="rounded-full border border-[#99E2D8] bg-[#E6F7F5] px-2.5 py-0.5 text-[10px] font-semibold text-[#0E8A7C]">
                          Demo Aktif
                        </span>
                      ) : null}
                      {!product.isVisible ? (
                        <span className="rounded-full bg-[#3E2333]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#3E2333]/70">
                          Tersembunyi
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#3E2333]/75 line-clamp-2">
                      {product.description}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
                      <span className="font-semibold text-[#BC3469]">
                        {product.price !== null ? formatRupiah(product.price) : 'Tanpa harga'}
                      </span>
                      <span className="text-[#3E2333]/30">•</span>
                      <a
                        href={normalizeExternalUrl(product.lynkUrl, defaultLynkUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-formula text-[11px] text-[#99325A] hover:underline truncate max-w-xs"
                      >
                        <span className="truncate">{product.lynkUrl}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </a>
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
                        className="min-w-0 flex-1 rounded-xl border border-[#99E2D8] bg-white px-3 py-1.5 text-xs text-[#3E2333] placeholder:text-[#3E2333]/45 focus:border-[#0E8A7C] focus:outline-none"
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
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      product.isVisible
                        ? 'border border-[#F4CADA] bg-[#FFF4F8] text-[#99325A] hover:bg-[#F4CADA]/60'
                        : 'border border-[#3E2333]/20 bg-white text-[#3E2333]/75 hover:bg-[#FFF0F5]'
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
                    className="inline-flex items-center gap-1 rounded-full border border-[#99325A]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#99325A] hover:bg-[#FFF0F5]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicate(product)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#F4CADA] bg-white p-1.5 text-[#3E2333]/70 hover:bg-[#FFF0F5] hover:text-[#99325A]"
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
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal with Live Card Preview */}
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

      {/* Lynk.id Pull & Bulk Import Modal */}
      <LynkPullModal
        open={pullModalOpen}
        defaultLynkUrl={defaultLynkUrl}
        onClose={() => setPullModalOpen(false)}
        onImported={onRefresh}
        onNotify={onNotify}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2333]/40 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[#F4CADA] bg-[#FFFAF9] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h4 className="mt-4 font-editorial text-xl font-bold text-[#3E2333]">
              Hapus produk dari etalase?
            </h4>
            <p className="mt-2 text-sm text-[#3E2333]/80">
              Produk <span className="font-semibold text-[#99325A]">{deleteTarget.name}</span> akan
              dihapus permanen. Jika hanya ingin menyembunyikan sementara, pakai tombol{' '}
              <span className="font-semibold">Tampil/Sembunyi</span>.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#F4CADA] bg-white px-5 py-2.5 text-xs font-semibold text-[#3E2333] hover:bg-[#FFF0F5]"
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
