import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  ClipboardPaste,
  DownloadCloud,
  ExternalLink,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type { ProductDraft } from '../../types/site';
import { bulkImportProducts, formatRupiah, pullLynkProducts } from '../../services/siteApi';

interface LynkPullModalProps {
  open: boolean;
  defaultLynkUrl: string;
  onClose: () => void;
  onImported: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const LynkPullModal: React.FC<LynkPullModalProps> = ({
  open,
  defaultLynkUrl,
  onClose,
  onImported,
  onNotify,
}) => {
  const [lynkUrl, setLynkUrl] = useState(defaultLynkUrl);
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [wasBlocked, setWasBlocked] = useState(false);
  const [candidates, setCandidates] = useState<Array<ProductDraft & { selected: boolean }>>([]);

  if (!open) return null;

  const handleRemotePull = async () => {
    setLoading(true);
    setStatusMessage('');
    setWasBlocked(false);
    try {
      const res = await pullLynkProducts({ mode: 'remote', url: lynkUrl });
      setStatusMessage(res.message);
      setWasBlocked(Boolean(res.blocked));
      if (res.items.length > 0) {
        setCandidates(res.items.map((item) => ({ ...item, selected: true })));
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Gagal menarik data dari Lynk.id');
    } finally {
      setLoading(false);
    }
  };

  const handleParsePaste = async () => {
    if (!rawText.trim()) {
      onNotify('Tempel dulu daftar produk atau tautan Lynk.id.', 'error');
      return;
    }
    setLoading(true);
    setStatusMessage('');
    try {
      const res = await pullLynkProducts({ mode: 'paste', rawText });
      setStatusMessage(res.message);
      setWasBlocked(false);
      setCandidates(res.items.map((item) => ({ ...item, selected: true })));
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Gagal membaca teks yang ditempel');
    } finally {
      setLoading(false);
    }
  };

  const handleFillSamplePaste = () => {
    setRawText(
      [
        `Template Rekap Kas Harian | 25000 | ${defaultLynkUrl} | Catat pemasukan dan pengeluaran harian otomatis.`,
        `Tracker Stok & Restock Barang | 35000 | ${defaultLynkUrl} | Pantau stok masuk, keluar, dan batas restock otomatis.`,
        `Dashboard Penjualan Bulanan | 49000 | ${defaultLynkUrl} | Rekap omzet per produk lengkap dengan grafik tren bulanan.`,
      ].join('\n'),
    );
  };

  const toggleCandidate = (index: number) => {
    setCandidates((prev) =>
      prev.map((item, i) => (i === index ? { ...item, selected: !item.selected } : item)),
    );
  };

  const updateCandidate = (index: number, patch: Partial<ProductDraft>) => {
    setCandidates((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  };

  const selectedItems = candidates.filter((c) => c.selected);

  const handleConfirmImport = async () => {
    if (selectedItems.length === 0) return;
    setImporting(true);
    try {
      const payload: ProductDraft[] = selectedItems.map(({ selected: _s, ...rest }) => rest);
      const res = await bulkImportProducts(payload, true);
      await onImported();
      onNotify(
        `${res.added.length} produk berhasil ditambahkan ke etalase publik${
          res.skipped > 0 ? ` (${res.skipped} duplikat dilewati)` : ''
        }.`,
      );
      setCandidates([]);
      setRawText('');
      setStatusMessage('');
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengimpor produk', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2333]/50 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#F4CADA] bg-[#FFFAF9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#F4CADA] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F5] text-[#BC3469] border border-[#F4CADA]">
              <DownloadCloud className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#3E2333]">
                Tarik Produk dari Lynk.id
              </h2>
              <p className="text-xs text-[#3E2333]/65">
                Ambil daftar produk secara otomatis atau tempel langsung dari toko Lynk.id kamu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#F4CADA] bg-white p-2 text-[#3E2333]/75 hover:bg-[#FFF0F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {/* Step 1: Remote Fetch */}
          <div className="rounded-2xl border border-[#F4CADA] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wide text-[#99325A]">
                1. Tarik dari URL Toko Lynk.id
              </label>
              <a
                href={lynkUrl || defaultLynkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#BC3469] hover:underline"
              >
                Buka toko di tab baru
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="url"
                value={lynkUrl}
                onChange={(e) => setLynkUrl(e.target.value)}
                placeholder="https://lynk.id/firdasf01"
                className="flex-1 rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-4 py-2.5 text-sm text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                disabled={loading}
                onClick={handleRemotePull}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#99325A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BC3469] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'Menarik...' : 'Tarik Otomatis'}</span>
              </button>
            </div>
          </div>

          {/* Feedback banner */}
          {statusMessage ? (
            <div
              className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
                wasBlocked
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-[#F4CADA] bg-[#FFF4F8] text-[#3E2333]'
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#BC3469]" />
              <p className="leading-relaxed">{statusMessage}</p>
            </div>
          ) : null}

          {/* Step 2: Smart Paste Import */}
          <div className="rounded-2xl border border-[#F4CADA] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#99325A]">
                <ClipboardPaste className="h-3.5 w-3.5" />
                2. Impor Cepat (Tempel Teks / Link / HTML dari Lynk.id)
              </span>
              <button
                type="button"
                onClick={handleFillSamplePaste}
                className="text-[11px] font-semibold text-[#BC3469] hover:underline"
              >
                Lihat format contoh
              </button>
            </div>
            <p className="mt-1 text-xs text-[#3E2333]/70">
              Bisa tempel langsung hasil copy-paste dari halaman Lynk.id, daftar link produk (1 per baris), atau format{' '}
              <span className="font-formula text-[#99325A]">Nama | Harga | Link | Deskripsi</span>.
            </p>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Contoh:\nTemplate Kas UMKM | 25000 | https://lynk.id/firdasf01/kas-umkm | Catatan uang masuk & keluar harian.\nTracker Stok Toko | 35000 | https://lynk.id/firdasf01/stok-toko | Pantau sisa stok & peringatan restock.`}
              className="mt-3 w-full rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] p-3.5 text-xs text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={handleParsePaste}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#99325A]/30 bg-[#FFF4F8] px-5 py-2 text-xs font-semibold text-[#99325A] hover:bg-[#F4CADA]/60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Baca &amp; Pratinjau Produk</span>
              </button>
            </div>
          </div>

          {/* Parsed Candidates Review */}
          {candidates.length > 0 ? (
            <div className="rounded-2xl border border-[#BC3469]/30 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-[#F4CADA]/70 pb-3">
                <h3 className="font-editorial text-lg font-bold text-[#3E2333]">
                  Pratinjau Produk Terbaca ({selectedItems.length}/{candidates.length} dipilih)
                </h3>
              </div>

              <div className="mt-3 space-y-3">
                {candidates.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      item.selected
                        ? 'border-[#BC3469]/40 bg-[#FFF4F8]/60'
                        : 'border-[#F4CADA]/60 bg-[#FFFAF9] opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => toggleCandidate(idx)}
                        className="mt-1 h-4 w-4 accent-[#99325A]"
                      />
                      <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateCandidate(idx, { name: e.target.value })}
                          className="sm:col-span-6 rounded-xl border border-[#F4CADA] bg-white px-3 py-1.5 text-xs font-semibold text-[#3E2333]"
                        />
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => updateCandidate(idx, { category: e.target.value })}
                          className="sm:col-span-3 rounded-xl border border-[#F4CADA] bg-white px-3 py-1.5 text-xs text-[#3E2333]"
                        />
                        <div className="sm:col-span-3 flex items-center rounded-xl border border-[#F4CADA] bg-white px-3 py-1.5 text-xs font-semibold text-[#BC3469]">
                          {item.price !== null ? formatRupiah(item.price) : 'Tanpa harga'}
                        </div>
                        <input
                          type="text"
                          value={item.lynkUrl}
                          onChange={(e) => updateCandidate(idx, { lynkUrl: e.target.value })}
                          className="sm:col-span-12 rounded-xl border border-[#F4CADA] bg-white px-3 py-1.5 text-[11px] font-formula text-[#99325A]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#F4CADA] bg-white px-6 py-4">
          <span className="text-xs text-[#3E2333]/65">
            Produk duplikat dengan nama sama otomatis dilewati.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#F4CADA] bg-white px-5 py-2 text-xs font-semibold text-[#3E2333] hover:bg-[#FFF0F5]"
            >
              Tutup
            </button>
            {selectedItems.length > 0 ? (
              <button
                type="button"
                disabled={importing}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#99325A] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#BC3469] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span>
                  {importing
                    ? 'Mengimpor...'
                    : `Tampilkan ${selectedItems.length} Produk di Publik`}
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
