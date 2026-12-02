import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  FileSpreadsheet,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type { DemoInspectResult, Product, ProductDraft } from '../../types/site';
import { ProductCard } from '../ProductCard';
import {
  ensureCheckoutSuffix,
  formatRupiah,
  inspectAdminDemoUrl,
  normalizeExternalUrl,
  resolveProductCheckoutUrl,
  uploadProductImages,
} from '../../services/siteApi';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  defaultLynkUrl: string;
  allowDemoEdit?: boolean;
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

const CATEGORY_PRESETS = [
  'Financial Tracker',
  'Monthly Personal Budgeting',
  'Annual Personal Budgeting',
  'Habit Tracker',
  'Special Edition',
  'Layanan Custom',
];
const BADGE_PRESETS = ['', 'New Product', 'Populer', '5 Tema', 'Paket Hemat', 'Best Value', 'Custom Order'];
const FORMAT_PRESETS = ['Spreadsheet', 'Spreadsheet Bundle', 'All Template Bundle', 'Excel (.xlsx)', 'Google Sheets', 'Custom Service'];

const APPS_SCRIPT_LOCK_FORMULAS = `function kunciSemuaSelRumus() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tag = 'Auto-Lock Rumus Demo';
  var sheets = ss.getSheets();
  var totalLockedRanges = 0;

  for (var s = 0; s < sheets.length; s++) {
    var sheet = sheets[s];

    // Skip hanya jika 1 sheet penuh benar-benar terkunci ketat tanpa pengecualian
    var sheetProts = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);
    var isStrictFullSheetLock = false;
    for (var sp = 0; sp < sheetProts.length; sp++) {
      if (!sheetProts[sp].isWarningOnly() && sheetProts[sp].getUnprotectedRanges().length === 0) {
        isStrictFullSheetLock = true;
        break;
      }
    }
    if (isStrictFullSheetLock) continue;

    // Bersihkan proteksi rumus otomatis lama agar tidak dobel
    var rangeProts = sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE);
    for (var p = 0; p < rangeProts.length; p++) {
      if (rangeProts[p].getDescription() === tag) {
        rangeProts[p].remove();
      }
    }

    var dataRange = sheet.getDataRange();
    if (dataRange.getNumRows() === 0 || dataRange.getNumColumns() === 0) continue;
    var formulas = dataRange.getFormulas();
    var formulasR1 = dataRange.getFormulasR1C1();
    var startR = dataRange.getRow();
    var startC = dataRange.getColumn();

    function isFormulaCell(rIdx, cIdx) {
      var f1 = formulas[rIdx] && formulas[rIdx][cIdx];
      var f2 = formulasR1[rIdx] && formulasR1[rIdx][cIdx];
      return Boolean((f1 && f1.charAt(0) === '=') || (f2 && f2.charAt(0) === '='));
    }

    var formulaGrid = [];
    for (var r = 0; r < formulas.length; r++) {
      formulaGrid[r] = [];
      for (var c = 0; c < formulas[r].length; c++) {
        formulaGrid[r][c] = isFormulaCell(r, c);
      }
    }

    // Perluas proteksi ke seluruh area sel gabungan (merged cells seperti B21:C21)
    var mergedRanges = dataRange.getMergedRanges();
    for (var m = 0; m < mergedRanges.length; m++) {
      var mr = mergedRanges[m];
      var mrR0 = mr.getRow() - startR;
      var mrC0 = mr.getColumn() - startC;
      var mrR1 = mrR0 + mr.getNumRows() - 1;
      var mrC1 = mrC0 + mr.getNumColumns() - 1;
      var hasF = false;
      for (var rr = Math.max(0, mrR0); rr <= Math.min(formulaGrid.length - 1, mrR1) && !hasF; rr++) {
        for (var cc = Math.max(0, mrC0); cc <= Math.min(formulaGrid[rr].length - 1, mrC1); cc++) {
          if (formulaGrid[rr][cc]) { hasF = true; break; }
        }
      }
      if (hasF) {
        for (var rr2 = Math.max(0, mrR0); rr2 <= Math.min(formulaGrid.length - 1, mrR1); rr2++) {
          for (var cc2 = Math.max(0, mrC0); cc2 <= Math.min(formulaGrid[rr2].length - 1, mrC1); cc2++) {
            formulaGrid[rr2][cc2] = true;
          }
        }
      }
    }

    // Gabungkan sel rumus berurutan menjadi blok persegi agar cepat & rapi
    var blocks = [];
    for (var r2 = 0; r2 < formulaGrid.length; r2++) {
      var c2 = 0;
      while (c2 < formulaGrid[r2].length) {
        if (formulaGrid[r2][c2]) {
          var cStart = c2;
          while (c2 + 1 < formulaGrid[r2].length && formulaGrid[r2][c2 + 1]) {
            c2++;
          }
          var merged = false;
          for (var b = blocks.length - 1; b >= 0; b--) {
            if (blocks[b].rEnd === r2 - 1 && blocks[b].cStart === cStart && blocks[b].cEnd === c2) {
              blocks[b].rEnd = r2;
              merged = true;
              break;
            }
          }
          if (!merged) {
            blocks.push({ rStart: r2, rEnd: r2, cStart: cStart, cEnd: c2 });
          }
        }
        c2++;
      }
    }

    for (var i = 0; i < blocks.length; i++) {
      var blk = blocks[i];
      var rng = sheet.getRange(
        startR + blk.rStart,
        startC + blk.cStart,
        blk.rEnd - blk.rStart + 1,
        blk.cEnd - blk.cStart + 1
      );
      var prot = rng.protect().setDescription(tag);
      prot.setWarningOnly(false);
      prot.removeEditors(prot.getEditors());
      if (prot.canDomainEdit()) prot.setDomainEdit(false);
      totalLockedRanges++;
    }
  }

  SpreadsheetApp.getUi().alert('Selesai! ' + totalLockedRanges + ' blok sel berisi rumus berhasil dikunci ketat (hanya Pemilik yang bisa edit). Uji lewat Incognito untuk melihat mode pengunjung.');
}`;

function createInitialForm(product: Product | null, defaultLynkUrl: string): ProductFormState {
  if (product) {
    return {
      name: product.name,
      description: product.description,
      priceInput: product.price !== null && product.price !== undefined ? String(product.price) : '',
      lynkUrl: product.lynkUrl,
      checkoutUrl: resolveProductCheckoutUrl(
        product.checkoutUrl,
        product.lynkUrl,
        defaultLynkUrl,
      ),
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
  allowDemoEdit = true,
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
  const [showLockScript, setShowLockScript] = useState(false);
  const [copiedLockScript, setCopiedLockScript] = useState(false);
  const [inspectingDemo, setInspectingDemo] = useState(false);
  const [demoInspectResult, setDemoInspectResult] = useState<DemoInspectResult | null>(null);

  const mainFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setForm(createInitialForm(editingProduct, defaultLynkUrl));
      setUploadError('');
      setDemoInspectResult(null);
    }
  }, [open, editingProduct, defaultLynkUrl]);

  const handleInspectDemo = async () => {
    const clean = form.demoUrl.trim();
    if (!clean) return;
    setInspectingDemo(true);
    try {
      const res = await inspectAdminDemoUrl(clean);
      setDemoInspectResult(res);
    } finally {
      setInspectingDemo(false);
    }
  };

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
        ? resolveProductCheckoutUrl(form.checkoutUrl, safeLynkUrl, defaultLynkUrl)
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border t-border t-bg t-text shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b t-border t-surface px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border t-border t-soft t-accent-text">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-editorial text-xl font-bold t-text">
                {editingProduct ? 'Edit Produk Etalase' : 'Tambah Produk Baru'}
              </h2>
              <p className="text-xs opacity-65">
                Upload foto utama &amp; sub foto produk sebanyak yang dibutuhkan, lalu simpan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!editingProduct ? (
              <button
                type="button"
                onClick={handleFillExample}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-3.5 py-1.5 text-xs font-semibold t-primary-text hover:opacity-85"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Isi Contoh
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border t-border t-surface p-2 opacity-75 hover:t-soft hover:t-accent-text hover:opacity-100"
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
              <div className="rounded-2xl border t-border t-surface p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide t-primary-text">
                      Foto Produk &amp; Galeri Sub Foto
                    </h3>
                    <p className="text-[11px] opacity-65">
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
                  <label className="block text-[11px] font-bold opacity-75 mb-1.5">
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
                    <div className="flex flex-col gap-3 rounded-2xl border t-border t-soft p-3 sm:flex-row sm:items-center">
                      <img
                        src={form.thumbnailUrl}
                        alt="Foto utama"
                        className="h-24 w-36 shrink-0 rounded-xl border t-border t-surface object-cover"
                      />
                      <div className="flex-1 space-y-2">
                        <span className="inline-flex items-center gap-1 rounded-full t-primary-bg px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          <Star className="h-2.5 w-2.5 fill-white" />
                          Foto Utama
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={uploadingMain}
                            onClick={() => mainFileRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-full border t-border t-surface px-3 py-1.5 text-xs font-semibold t-primary-text hover:t-soft"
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
                      className="flex w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed t-border t-bg px-4 py-5 text-xs font-semibold t-primary-text transition-colors hover:t-soft"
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
                    <label className="text-[11px] font-bold opacity-75">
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
                      className="inline-flex items-center gap-1.5 rounded-full t-soft border t-border px-3 py-1.5 text-xs font-semibold t-primary-text hover:opacity-85"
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
                          className="group relative overflow-hidden rounded-xl border t-border t-bg"
                        >
                          <img
                            src={url}
                            alt={`Sub foto ${idx + 1}`}
                            className="h-24 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 border-t t-border t-surface px-1.5 py-1">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSubPhoto(idx, -1)}
                                className="rounded p-1 t-primary-text hover:t-soft disabled:opacity-30"
                                title="Geser kiri"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.galleryUrls.length - 1}
                                onClick={() => handleMoveSubPhoto(idx, 1)}
                                className="rounded p-1 t-primary-text hover:t-soft disabled:opacity-30"
                                title="Geser kanan"
                              >
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handlePromoteSubPhoto(idx)}
                                className="rounded px-1.5 py-0.5 text-[10px] font-semibold t-accent-text hover:t-soft"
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
                    <p className="rounded-xl border border-dashed t-border t-bg px-3 py-3 text-center text-[11px] opacity-60">
                      Belum ada sub foto. Bisa pilih beberapa foto sekaligus untuk preview isi sheet/dashboard.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                  Nama Produk <span className="t-accent-text">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Template Rekap Kas Harian"
                  className="mt-1.5 w-full rounded-2xl border t-input px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                    Deskripsi Singkat
                  </label>
                  <span className="text-[11px] opacity-55">{form.description.length} karakter</span>
                </div>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Jelaskan manfaat utama template ini untuk pekerjaan harian..."
                  className="mt-1.5 w-full rounded-2xl border t-input px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                      Harga (Rupiah)
                    </label>
                    {form.priceInput ? (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, priceInput: '' })}
                        className="text-[11px] font-semibold t-accent-text hover:underline"
                      >
                        Kosongkan
                      </button>
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold t-primary-text">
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
                      className="w-full rounded-2xl border t-input py-2.5 pl-10 pr-4 text-sm font-formula placeholder:font-sans"
                    />
                  </div>
                  <p className="mt-1 text-[11px] opacity-65">
                    {parsedPrice !== null
                      ? `Tampil: ${formatRupiah(parsedPrice)}`
                      : 'Kosongkan jika harga tidak ditampilkan.'}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                      Link Produk <span className="t-accent-text">*</span>
                    </label>
                    <a
                      href={testLinkHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold t-accent-text hover:underline"
                    >
                      Tes link
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="relative mt-1.5">
                    <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 t-primary-text opacity-65" />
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
                      placeholder="https://lynk.id/firdasf01/..."
                      className="w-full rounded-2xl border t-input py-2.5 pl-10 pr-4 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Link Buy Now / Checkout Langsung */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                    Link Buy Now / Checkout Langsung
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          checkoutUrl: ensureCheckoutSuffix(
                            prev.checkoutUrl.trim() || prev.lynkUrl,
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
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold t-accent-text hover:underline"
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
                    placeholder="https://lynk.id/firdasf01/.../checkout"
                    className="w-full rounded-2xl border t-input py-2.5 pl-10 pr-4 text-sm"
                  />
                </div>
                <p className="mt-1 text-[11px] opacity-65">
                  Tombol <strong>Buy Now</strong> mengarah ke link ini (otomatis{' '}
                  <span className="font-formula text-[#0E8A7C]">.../checkout</span> jika dikosongkan).
                </p>
              </div>

              {/* Link Demo Interaktif Spreadsheet (Khusus 3 Produk Teratas Hero) */}
              {allowDemoEdit ? (
                <div className="rounded-2xl border border-[#99E2D8] bg-[#F2FBF9] p-4 space-y-2.5 text-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0E8A7C]">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Link Demo Spreadsheet Interaktif (Opsional)
                  </label>
                  <div className="flex items-center gap-2">
                    {form.demoUrl.trim() ? (
                      <button
                        type="button"
                        disabled={inspectingDemo}
                        onClick={() => void handleInspectDemo()}
                        className="inline-flex items-center gap-1 rounded-full border border-[#0E8A7C]/30 bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0E8A7C] hover:bg-[#E6F7F5] disabled:opacity-50"
                      >
                        {inspectingDemo ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-3 w-3" />
                        )}
                        <span>{inspectingDemo ? 'Mengecek...' : 'Cek Akses Sheet'}</span>
                      </button>
                    ) : null}
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#99E2D8] px-2.5 py-0.5 text-[10px] font-semibold text-[#0E8A7C]">
                      <ShieldCheck className="h-3 w-3" />
                      Link Disembunyikan dari User
                    </span>
                  </div>
                </div>

                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0E8A7C]/75" />
                  <input
                    type="text"
                    value={form.demoUrl}
                    onChange={(e) => {
                      setForm({ ...form, demoUrl: e.target.value });
                      setDemoInspectResult(null);
                    }}
                    placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                    className="w-full rounded-2xl border border-[#99E2D8] bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:border-[#0E8A7C] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                  />
                </div>

                {demoInspectResult ? (
                  <div
                    className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                      demoInspectResult.accessMode === 'restricted' || !demoInspectResult.ok
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : demoInspectResult.accessMode === 'viewer' ||
                            demoInspectResult.accessMode === 'published'
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {demoInspectResult.accessLabel}
                    {demoInspectResult.sheets.length > 0
                      ? ` · ${demoInspectResult.sheets.length} tab sheet terdeteksi (${demoInspectResult.sheets.map((s) => s.name).slice(0, 4).join(', ')}${demoInspectResult.sheets.length > 4 ? ', ...' : ''})`
                      : ''}
                  </div>
                ) : null}

                <p className="text-[11px] leading-relaxed text-slate-700">
                  User bisa langsung klik antar tab sheet &amp; mengisi data input di dalam modal tanpa melihat menu{' '}
                  <strong>Home / File / Share</strong>. Gunakan <strong>file salinan khusus demo</strong> (Share: <em>Anyone with link → Editor</em>).
                </p>

                <div className="rounded-xl border border-[#99E2D8] bg-white p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0E8A7C]">
                      <Lock className="h-3.5 w-3.5" />
                      Kunci Otomatis Semua Sel Rumus (Anti Diubah Pengunjung)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowLockScript((prev) => !prev)}
                      className="text-[11px] font-bold text-[#0E8A7C] hover:underline"
                    >
                      {showLockScript ? 'Tutup Panduan Script' : 'Lihat Script Auto-Kunci Rumus'}
                    </button>
                  </div>

                  {showLockScript ? (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        Karena embed Google Sheets menjaga keamanan lintas domain, kunci rumus dilakukan langsung di file Google Sheets demo Anda (cukup 1x klik, otomatis mengunci semua sel bertanda <code>=</code> di semua tab sambil membiarkan sel input tetap bebas diisi):
                      </p>
                      <ol className="list-decimal pl-4 text-[11px] space-y-0.5 text-slate-700">
                        <li>Buka file Google Sheets demo Anda → klik menu <strong>Ekstensi (Extensions) → Apps Script</strong>.</li>
                        <li>Hapus isi editor, paste script di bawah, klik <strong>Simpan (Ctrl+S)</strong> lalu klik <strong>Run</strong> &amp; izinkan akses.</li>
                        <li><strong>Penting saat mengetes:</strong> Google Sheets selalu mengizinkan <em>akun Pemilik (Owner)</em> mengedit sel terkunci — uji lewat <strong>Incognito (Ctrl+Shift+N)</strong> agar melihat proteksi seperti pengunjung umum.</li>
                      </ol>
                      <pre className="max-h-40 overflow-auto rounded-lg bg-slate-900 p-2.5 text-[10px] text-emerald-300 font-mono">
                        {APPS_SCRIPT_LOCK_FORMULAS}
                      </pre>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(APPS_SCRIPT_LOCK_FORMULAS);
                          setCopiedLockScript(true);
                          window.setTimeout(() => setCopiedLockScript(false), 2500);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0E8A7C] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B6E63]"
                      >
                        {copiedLockScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedLockScript ? 'Script Tersalin!' : 'Salin Script Auto-Kunci Rumus'}</span>
                      </button>
                    </div>
                  ) : null}
                </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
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
                            ? 't-primary-bg text-white'
                            : 't-surface t-text opacity-85 border t-border hover:opacity-100'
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
                    className="mt-2 w-full rounded-xl border t-input px-3.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide t-primary-text">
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
                            ? 't-primary-bg text-white'
                            : 't-surface t-text opacity-85 border t-border'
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
                            ? 't-accent-bg text-white'
                            : 't-soft t-text opacity-85 border t-border'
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
                      className="h-4 w-4 accent-[var(--theme-primary)] rounded"
                    />
                    <span className="text-xs font-semibold t-text">
                      Tampilkan di etalase publik
                    </span>
                  </label>
                </div>
              </div>
            </form>

            {/* Live Card Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-0">
              <div className="rounded-3xl border t-border t-soft p-5 excel-grid-bg">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider t-primary-text">
                    Pratinjau Kartu Publik
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      form.isVisible ? 't-surface t-primary-text' : 'bg-slate-800 text-white'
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
        <div className="flex items-center justify-end gap-2.5 border-t t-border t-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border t-border t-surface px-5 py-2.5 text-xs font-semibold t-text hover:t-soft"
          >
            Batal
          </button>
          <button
            type="submit"
            form="product-modal-form"
            disabled={saving || uploadingMain || uploadingGallery}
            className="inline-flex items-center gap-2 rounded-full t-primary-bg px-6 py-2.5 text-xs font-semibold text-white shadow-md hover:opacity-90 disabled:opacity-60"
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
