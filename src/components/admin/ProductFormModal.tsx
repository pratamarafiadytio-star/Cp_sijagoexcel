import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  FileSpreadsheet,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type { Product, ProductDraft } from '../../types/site';
import { ProductCard } from '../ProductCard';
import {
  formatRupiah,
  normalizeExternalUrl,
  resolveProductCheckoutUrl,
  uploadProductImages,
} from '../../services/siteApi';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  defaultLynkUrl: string;
  onClose: () => void;
  onSubmit: (payload: ProductDraft, editingId: string | null) => Promise<void>;
}

interface ProductFormState {
  name: string;
  description: string;
  priceInput: string;
  lynkUrl: string;
  checkoutUrl: string;
  demoUrl: string;
  category: string;
  badge: string;
  fileFormat: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  isVisible: boolean;
}

const CATEGORY_PRESETS = ['Keuangan', 'Stok', 'Penjualan', 'Jasa Website', 'Landing Page', 'Operasional'];
const BADGE_PRESETS = ['', 'Populer', 'Baru', 'Rekomendasi', 'Layanan Custom', 'Hemat'];
const FORMAT_PRESETS = ['Excel (.xlsx)', 'Google Sheets', 'Excel & Sheets', 'Website Custom', 'Paket Jasa'];

function createInitialForm(product: Product | null, defaultLynkUrl: string): ProductFormState {
  if (product) {
    return {
      name: product.name,
      description: product.description,
      priceInput: product.price !== null && product.price !== undefined ? String(product.price) : '',
      lynkUrl: product.lynkUrl,
      checkoutUrl:
        product.checkoutUrl ||
        resolveProductCheckoutUrl(undefined, product.lynkUrl, defaultLynkUrl),
      demoUrl: product.demoUrl || '',
      category: product.category || 'Keuangan',
      badge: product.badge || '',
      fileFormat: product.fileFormat || 'Excel (.xlsx)',
      thumbnailUrl: product.thumbnailUrl || '',
      galleryUrls: Array.isArray(product.galleryUrls) ? product.galleryUrls : [],
      isVisible: product.isVisible,
    };
  }
  return {
    name: '',
    description: '',
    priceInput: '',
    lynkUrl: defaultLynkUrl,
    checkoutUrl: '',
    demoUrl: '',
    category: 'Keuangan',
    badge: '',
    fileFormat: 'Excel (.xlsx)',
    thumbnailUrl: '',
    galleryUrls: [],
    isVisible: true,
  };
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  editingProduct,
  defaultLynkUrl,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<ProductFormState>(() =>
    createInitialForm(editingProduct, defaultLynkUrl),
  );
  const [saving, setSaving] = useState(false);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const mainFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setForm(createInitialForm(editingProduct, defaultLynkUrl));
      setUploadError('');
    }
  }, [open, editingProduct, defaultLynkUrl]);

  const parsedPrice = useMemo(() => {
    const digits = form.priceInput.replace(/[^\d]/g, '');
    if (!digits) return null;
    return Number(digits);
  }, [form.priceInput]);

  const previewProduct: Product = useMemo(
    () => ({
      id: editingProduct?.id || 'preview',
      name: form.name || 'Template Rekap Kas Harian',
      description:
        form.description ||
        'Catat uang masuk dan keluar setiap hari, lalu lihat saldo akhir bulan dalam satu lembar Excel.',
      price: parsedPrice,
      lynkUrl: form.lynkUrl || defaultLynkUrl,
      checkoutUrl: form.checkoutUrl || undefined,
      demoUrl: form.demoUrl || undefined,
      hasDemo: Boolean(form.demoUrl.trim()),
      category: form.category || 'Keuangan',
      badge: form.badge,
      fileFormat: form.fileFormat || 'Excel (.xlsx)',
      thumbnailUrl: form.thumbnailUrl.trim() || undefined,
      galleryUrls: form.galleryUrls,
      isVisible: form.isVisible,
      sortOrder: 0,
      createdAt: '',
      updatedAt: '',
    }),
    [editingProduct, form, parsedPrice, defaultLynkUrl],
  );

  if (!open) return null;

  const testLinkHref = normalizeExternalUrl(form.lynkUrl, defaultLynkUrl);

  const handleUploadMain = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadingMain(true);
    try {
      const [url] = await uploadProductImages([file]);
      if (url) {
        setForm((prev) => ({ ...prev, thumbnailUrl: url }));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah foto utama');
    } finally {
      setUploadingMain(false);
      if (mainFileRef.current) mainFileRef.current.value = '';
    }
  };

  const handleUploadGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    setUploadingGallery(true);
    try {
      const files = Array.from(fileList);
      const urls = await uploadProductImages(files);
      setForm((prev) => {
        // Jika foto utama masih kosong, foto pertama otomatis jadi foto utama, sisanya masuk sub-foto
        if (!prev.thumbnailUrl && urls.length > 0) {
          const [first, ...rest] = urls;
          return {
            ...prev,
            thumbnailUrl: first,
            galleryUrls: [...prev.galleryUrls, ...rest],
          };
        }
        return {
          ...prev,
          galleryUrls: [...prev.galleryUrls, ...urls],
        };
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah sub foto produk');
    } finally {
      setUploadingGallery(false);
      if (galleryFileRef.current) galleryFileRef.current.value = '';
    }
  };

  const handleMoveSubPhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= form.galleryUrls.length) return;
    setForm((prev) => {
      const next = [...prev.galleryUrls];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, galleryUrls: next };
    });
  };

  const handlePromoteSubPhoto = (index: number) => {
    setForm((prev) => {
      const selected = prev.galleryUrls[index];
      if (!selected) return prev;
      const remaining = prev.galleryUrls.filter((_, idx) => idx !== index);
      if (prev.thumbnailUrl) {
        remaining.unshift(prev.thumbnailUrl);
      }
      return {
        ...prev,
        thumbnailUrl: selected,
        galleryUrls: remaining,
      };
    });
  };

  const handleRemoveSubPhoto = (index: number) => {
    setForm((prev) => ({
      ...prev,
      galleryUrls: prev.galleryUrls.filter((_, idx) => idx !== index),
    }));
  };

  const handleFillExample = () => {
    setForm((prev) => ({
      ...prev,
      name: 'Template Rekap Kas Harian',
      description:
        'Catat uang masuk dan keluar setiap hari, lalu lihat saldo akhir bulan dalam satu lembar Excel.',
      priceInput: '25000',
      lynkUrl: defaultLynkUrl,
      category: 'Keuangan',
      badge: 'Populer',
      fileFormat: 'Excel (.xlsx)',
      isVisible: true,
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.lynkUrl.trim()) return;
    setSaving(true);
    try {
      const safeLynkUrl = normalizeExternalUrl(form.lynkUrl, defaultLynkUrl);
      const safeCheckoutUrl = form.checkoutUrl.trim()
        ? normalizeExternalUrl(form.checkoutUrl, safeLynkUrl)
        : resolveProductCheckoutUrl(undefined, safeLynkUrl, defaultLynkUrl);
      const rawDemo = form.demoUrl.trim();
      const safeDemoUrl =
        rawDemo && !/^https?:\/\//i.test(rawDemo)
          ? `https://${rawDemo.replace(/^\/+/, '')}`
          : rawDemo;
      await onSubmit(
        {
          name: form.name.trim(),
          description: form.description.trim(),
          price: parsedPrice,
          lynkUrl: safeLynkUrl,
          checkoutUrl: safeCheckoutUrl,
          demoUrl: safeDemoUrl,
          category: form.category.trim() || 'Umum',
          badge: form.badge.trim(),
          formulaTag: '',
          fileFormat: form.fileFormat.trim() || 'Excel (.xlsx)',
          thumbnailUrl: form.thumbnailUrl.trim() || undefined,
          galleryUrls: form.galleryUrls,
          isVisible: form.isVisible,
        },
        editingProduct?.id ?? null,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2333]/50 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#F4CADA] bg-[#FFFAF9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#F4CADA] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F4CADA] bg-[#FFF0F5] text-[#BC3469]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#3E2333]">
                {editingProduct ? 'Edit Produk Etalase' : 'Tambah Produk Baru'}
              </h2>
              <p className="text-xs text-[#3E2333]/65">
                Upload foto utama &amp; sub foto produk sebanyak yang dibutuhkan, lalu simpan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!editingProduct ? (
              <button
                type="button"
                onClick={handleFillExample}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#F4CADA] bg-[#FFF4F8] px-3.5 py-1.5 text-xs font-semibold text-[#99325A] hover:bg-[#F4CADA]/60"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Isi Contoh
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#F4CADA] bg-white p-2 text-[#3E2333]/75 hover:bg-[#FFF0F5] hover:text-[#BC3469]"
              aria-label="Tutup modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <form
              id="product-modal-form"
              onSubmit={handleFormSubmit}
              className="lg:col-span-7 space-y-5"
            >
              {/* Foto Utama + Sub Foto Upload Section */}
              <div className="rounded-2xl border border-[#F4CADA] bg-white p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#99325A]">
                      Foto Produk &amp; Galeri Sub Foto
                    </h3>
                    <p className="text-[11px] text-[#3E2333]/65">
                      JPG, PNG, WebP (maks. 8 MB per foto). Bebas tambah banyak sub foto.
                    </p>
                  </div>
                </div>

                {uploadError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                    {uploadError}
                  </p>
                ) : null}

                {/* Foto Utama */}
                <div>
                  <label className="block text-[11px] font-bold text-[#3E2333]/75 mb-1.5">
                    Foto Utama Produk (Cover)
                  </label>
                  <input
                    ref={mainFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleUploadMain}
                    className="hidden"
                  />

                  {form.thumbnailUrl ? (
                    <div className="flex flex-col gap-3 rounded-2xl border border-[#F4CADA] bg-[#FFF4F8]/60 p-3 sm:flex-row sm:items-center">
                      <img
                        src={form.thumbnailUrl}
                        alt="Foto utama"
                        className="h-24 w-36 shrink-0 rounded-xl border border-[#F4CADA] bg-white object-cover"
                      />
                      <div className="flex-1 space-y-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#99325A] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          <Star className="h-2.5 w-2.5 fill-white" />
                          Foto Utama
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={uploadingMain}
                            onClick={() => mainFileRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#F4CADA] bg-white px-3 py-1.5 text-xs font-semibold text-[#99325A] hover:bg-[#FFF0F5]"
                          >
                            {uploadingMain ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>Ganti Foto</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, thumbnailUrl: '' }))}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={uploadingMain}
                      onClick={() => mainFileRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-[#F4CADA] bg-[#FFFAF9] px-4 py-5 text-xs font-semibold text-[#99325A] transition-colors hover:border-[#BC3469] hover:bg-[#FFF4F8]"
                    >
                      {uploadingMain ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ImageIcon className="h-4 w-4" />
                      )}
                      <span>
                        {uploadingMain ? 'Mengunggah foto utama...' : 'Pilih / Upload Foto Utama Produk'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Sub Foto Produk (Unlimited Multi-upload) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-bold text-[#3E2333]/75">
                      Sub Foto Produk ({form.galleryUrls.length} foto)
                    </label>
                    <input
                      ref={galleryFileRef}
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadGallery}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingGallery}
                      onClick={() => galleryFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0F5] border border-[#F4CADA] px-3 py-1.5 text-xs font-semibold text-[#99325A] hover:bg-[#F4CADA]/60"
                    >
                      {uploadingGallery ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingGallery ? 'Mengunggah...' : '+ Tambah Sub Foto'}</span>
                    </button>
                  </div>

                  {form.galleryUrls.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {form.galleryUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative overflow-hidden rounded-xl border border-[#F4CADA] bg-[#FFFAF9]"
                        >
                          <img
                            src={url}
                            alt={`Sub foto ${idx + 1}`}
                            className="h-24 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 border-t border-[#F4CADA]/70 bg-white px-1.5 py-1">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSubPhoto(idx, -1)}
                                className="rounded p-1 text-[#99325A] hover:bg-[#FFF0F5] disabled:opacity-30"
                                title="Geser kiri"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.galleryUrls.length - 1}
                                onClick={() => handleMoveSubPhoto(idx, 1)}
                                className="rounded p-1 text-[#99325A] hover:bg-[#FFF0F5] disabled:opacity-30"
                                title="Geser kanan"
                              >
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handlePromoteSubPhoto(idx)}
                                className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#BC3469] hover:bg-[#FFF0F5]"
                                title="Jadikan foto utama"
                              >
                                Utama
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveSubPhoto(idx)}
                                className="rounded p-1 text-red-600 hover:bg-red-50"
                                title="Hapus sub foto"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed border-[#F4CADA] bg-[#FFFAF9] px-3 py-3 text-center text-[11px] text-[#3E2333]/60">
                      Belum ada sub foto. Bisa pilih beberapa foto sekaligus untuk preview isi sheet/dashboard.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                  Nama Produk <span className="text-[#BC3469]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Template Rekap Kas Harian"
                  className="mt-1.5 w-full rounded-2xl border border-[#F4CADA] bg-white px-4 py-2.5 text-sm text-[#3E2333] focus:border-[#BC3469] focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                    Deskripsi Singkat
                  </label>
                  <span className="text-[11px] text-[#3E2333]/50">{form.description.length} karakter</span>
                </div>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Jelaskan manfaat utama template ini untuk pekerjaan harian..."
                  className="mt-1.5 w-full rounded-2xl border border-[#F4CADA] bg-white px-4 py-2.5 text-sm text-[#3E2333] focus:border-[#BC3469] focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                      Harga (Rupiah)
                    </label>
                    {form.priceInput ? (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, priceInput: '' })}
                        className="text-[11px] font-semibold text-[#BC3469] hover:underline"
                      >
                        Kosongkan
                      </button>
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#99325A]">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.priceInput}
                      onChange={(e) =>
                        setForm({ ...form, priceInput: e.target.value.replace(/[^\d]/g, '') })
                      }
                      placeholder="25000 (0 = Gratis)"
                      className="w-full rounded-2xl border border-[#F4CADA] bg-white py-2.5 pl-10 pr-4 text-sm font-formula text-[#3E2333] placeholder:font-sans focus:border-[#BC3469] focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#3E2333]/65">
                    {parsedPrice !== null
                      ? `Tampil: ${formatRupiah(parsedPrice)}`
                      : 'Kosongkan jika harga tidak ditampilkan.'}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                      Link Produk Lynk.id <span className="text-[#BC3469]">*</span>
                    </label>
                    <a
                      href={testLinkHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#BC3469] hover:underline"
                    >
                      Tes link
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="relative mt-1.5">
                    <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#99325A]/65" />
                    <input
                      type="text"
                      required
                      value={form.lynkUrl}
                      onChange={(e) => {
                        const nextUrl = e.target.value;
                        setForm((prev) => {
                          const prevAuto = resolveProductCheckoutUrl(
                            undefined,
                            prev.lynkUrl,
                            defaultLynkUrl,
                          );
                          const shouldAutoSync =
                            !prev.checkoutUrl.trim() || prev.checkoutUrl === prevAuto;
                          return {
                            ...prev,
                            lynkUrl: nextUrl,
                            checkoutUrl: shouldAutoSync
                              ? resolveProductCheckoutUrl(undefined, nextUrl, defaultLynkUrl)
                              : prev.checkoutUrl,
                          };
                        });
                      }}
                      placeholder="https://lynk.id/daysheet/pyrexx1d1e4d"
                      className="w-full rounded-2xl border border-[#F4CADA] bg-white py-2.5 pl-10 pr-4 text-sm text-[#3E2333] focus:border-[#BC3469] focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                    />
                  </div>
                </div>
              </div>

              {/* Link Buy Now / Checkout Langsung */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                    Link Buy Now / Checkout Langsung
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          checkoutUrl: resolveProductCheckoutUrl(
                            undefined,
                            prev.lynkUrl,
                            defaultLynkUrl,
                          ),
                        }))
                      }
                      className="text-[11px] font-semibold text-[#0E8A7C] hover:underline"
                    >
                      Auto + /checkout
                    </button>
                    {form.checkoutUrl.trim() ? (
                      <a
                        href={normalizeExternalUrl(form.checkoutUrl, testLinkHref)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#BC3469] hover:underline"
                      >
                        Tes Buy Now
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className="relative mt-1.5">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0E8A7C]/75" />
                  <input
                    type="text"
                    value={form.checkoutUrl}
                    onChange={(e) => setForm({ ...form, checkoutUrl: e.target.value })}
                    placeholder="https://lynk.id/daysheet/pyrexx1d1e4d/checkout"
                    className="w-full rounded-2xl border border-[#F4CADA] bg-white py-2.5 pl-10 pr-4 text-sm text-[#3E2333] focus:border-[#0E8A7C] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#3E2333]/65">
                  Tombol <strong>Buy Now</strong> mengarah ke link ini (otomatis{' '}
                  <span className="font-formula text-[#0E8A7C]">.../checkout</span> jika dikosongkan).
                </p>
              </div>

              {/* Link Demo Interaktif Spreadsheet (Tersembunyi dari API Publik) */}
              <div className="rounded-2xl border border-[#99E2D8] bg-[#F2FBF9] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0E8A7C]">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Link Demo Spreadsheet Interaktif (Opsional)
                  </label>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#99E2D8] px-2.5 py-0.5 text-[10px] font-semibold text-[#0E8A7C]">
                    <ShieldCheck className="h-3 w-3" />
                    Link Disembunyikan dari User
                  </span>
                </div>

                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0E8A7C]/75" />
                  <input
                    type="text"
                    value={form.demoUrl}
                    onChange={(e) => setForm({ ...form, demoUrl: e.target.value })}
                    placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                    className="w-full rounded-2xl border border-[#99E2D8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#3E2333] focus:border-[#0E8A7C] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                  />
                </div>

                <p className="text-[11px] leading-relaxed text-[#3E2333]/80">
                  User bisa langsung coba mengisi spreadsheet di dalam modal tanpa melihat menu{' '}
                  <strong>Home / File / Share</strong> atau tombol salin link. Gunakan{' '}
                  <strong>file salinan khusus demo</strong> (izin <em>Anyone with link → Editor</em> di Google Sheets, dan kunci sheet rumus jika perlu).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                    Kategori
                  </label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {CATEGORY_PRESETS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm({ ...form, category: cat })}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                          form.category === cat
                            ? 'bg-[#99325A] text-white'
                            : 'bg-white text-[#3E2333]/80 border border-[#F4CADA] hover:border-[#BC3469]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Atau ketik kategori sendiri"
                    className="mt-2 w-full rounded-xl border border-[#F4CADA] bg-white px-3.5 py-2 text-xs text-[#3E2333] focus:border-[#BC3469] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
                    Format File &amp; Label Sorotan
                  </label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {FORMAT_PRESETS.map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setForm({ ...form, fileFormat: fmt })}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                          form.fileFormat === fmt
                            ? 'bg-[#3E2333] text-white'
                            : 'bg-white text-[#3E2333]/80 border border-[#F4CADA]'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {BADGE_PRESETS.map((b) => (
                      <button
                        key={b || 'none'}
                        type="button"
                        onClick={() => setForm({ ...form, badge: b })}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                          form.badge === b
                            ? 'bg-[#BC3469] text-white'
                            : 'bg-[#FFF0F5] text-[#3E2333]/80 border border-[#F4CADA]'
                        }`}
                      >
                        {b || 'Tanpa Label'}
                      </button>
                    ))}
                  </div>

                  <label className="mt-3.5 inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.isVisible}
                      onChange={(e) => setForm({ ...form, isVisible: e.target.checked })}
                      className="h-4 w-4 accent-[#99325A] rounded"
                    />
                    <span className="text-xs font-semibold text-[#3E2333]">
                      Tampilkan di etalase publik
                    </span>
                  </label>
                </div>
              </div>
            </form>

            {/* Live Card Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-0">
              <div className="rounded-3xl border border-[#BC3469]/25 bg-[#F4CADA]/45 p-5 excel-grid-pink">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#99325A]">
                    Pratinjau Kartu Publik
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      form.isVisible ? 'bg-white text-[#99325A]' : 'bg-[#3E2333]/80 text-white'
                    }`}
                  >
                    {form.isVisible ? 'Tampil' : 'Tersembunyi'}
                  </span>
                </div>
                <ProductCard product={previewProduct} defaultLynkUrl={defaultLynkUrl} isPreview />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#F4CADA] bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#F4CADA] bg-white px-5 py-2.5 text-xs font-semibold text-[#3E2333] hover:bg-[#FFF0F5]"
          >
            Batal
          </button>
          <button
            type="submit"
            form="product-modal-form"
            disabled={saving || uploadingMain || uploadingGallery}
            className="inline-flex items-center gap-2 rounded-full bg-[#99325A] px-6 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-[#BC3469] disabled:opacity-60"
          >
            {editingProduct ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>
              {saving
                ? 'Menyimpan...'
                : editingProduct
                  ? 'Simpan Perubahan'
                  : 'Tambahkan ke Etalase'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
