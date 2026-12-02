import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  HelpCircle,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RefreshCw,
  ShoppingCart,
  X,
} from 'lucide-react';
import type { DemoSheetTab, Product } from '../types/site';
import {
  formatRupiah,
  normalizeExternalUrl,
  publicAssetUrl,
  resolveDemoInfo,
  resolveProductCheckoutUrl,
  trackAnalyticsEvent,
} from '../services/siteApi';

interface DemoModalProps {
  product: Product | null;
  defaultLynkUrl: string;
  onClose: () => void;
}

export const DemoModal: React.FC<DemoModalProps> = ({ product, defaultLynkUrl, onClose }) => {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [resolving, setResolving] = useState(true);
  const [demoError, setDemoError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTips, setShowTips] = useState(true);
  const [sheets, setSheets] = useState<DemoSheetTab[]>([]);
  const [activeTabGid, setActiveTabGid] = useState<string>('');
  const [embedSrc, setEmbedSrc] = useState<string>('');
  const [switchingTab, setSwitchingTab] = useState(false);
  const [lockNotice, setLockNotice] = useState(false);

  const loadInitialDemo = useCallback(async (targetProduct: Product) => {
    setIframeLoaded(false);
    setResolving(true);
    setDemoError(false);
    setSheets([]);
    setActiveTabGid('');
    setEmbedSrc('');
    setSwitchingTab(false);

    const info = await resolveDemoInfo(targetProduct.id);
    if (!info.embedUrl) {
      setDemoError(true);
      setResolving(false);
      return;
    }

    setEmbedSrc(info.embedUrl);
    if (info.sheets.length > 0) {
      setSheets(info.sheets);
      const def = info.sheets.find((s) => s.isDefault) || info.sheets[0];
      setActiveTabGid(def.gid);
    }
    setResolving(false);
  }, []);

  useEffect(() => {
    setIsFullscreen(false);
    setShowTips(true);
    setLockNotice(false);
    if (!product) return;

    let cancelled = false;
    void (async () => {
      if (!cancelled) {
        await loadInitialDemo(product);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [product, loadInitialDemo]);

  // Safety timeout: never keep lightweight spinner blocking if iframe fires late
  useEffect(() => {
    if (!embedSrc || (iframeLoaded && !switchingTab)) return;
    const capTimer = window.setTimeout(() => {
      setIframeLoaded(true);
      setSwitchingTab(false);
    }, 3000);
    return () => window.clearTimeout(capTimer);
  }, [embedSrc, iframeLoaded, switchingTab]);

  useEffect(() => {
    if (!lockNotice) return;
    const t = window.setTimeout(() => setLockNotice(false), 2200);
    return () => window.clearTimeout(t);
  }, [lockNotice]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const handleSelectSheetTab = async (tab: DemoSheetTab) => {
    if (!product || tab.gid === activeTabGid) return;
    setActiveTabGid(tab.gid);
    setSwitchingTab(true);
    const info = await resolveDemoInfo(product.id, tab.gid);
    if (info.embedUrl && info.embedUrl !== embedSrc) {
      setEmbedSrc(info.embedUrl);
    } else {
      setSwitchingTab(false);
    }
  };

  if (!product) return null;

  const productHref = normalizeExternalUrl(product.lynkUrl, defaultLynkUrl);
  const checkoutHref = resolveProductCheckoutUrl(
    product.checkoutUrl,
    product.lynkUrl,
    defaultLynkUrl,
  );
  const priceLabel = formatRupiah(product.price);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1219]/75 p-2 sm:p-4 backdrop-blur-sm select-none"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className={`flex flex-col overflow-hidden border t-border bg-white shadow-2xl transition-all duration-200 ${
          isFullscreen
            ? 'h-[97vh] w-[98vw] rounded-xl'
            : 'h-[90vh] w-full max-w-6xl rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b t-border bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            {product.thumbnailUrl ? (
              <img
                src={publicAssetUrl(product.thumbnailUrl)}
                alt={product.name}
                className="h-10 w-10 shrink-0 rounded-xl border t-border bg-white p-0.5 object-contain"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#99E2D8] bg-[#E6F7F5] text-[#0E8A7C]">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-editorial text-base font-bold t-text sm:text-lg">
                  {product.name}
                </h3>
                <span className="inline-flex items-center rounded-md border border-[#99E2D8] bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-bold text-[#0E8A7C]">
                  Demo Interaktif
                </span>
              </div>
              <p className="text-[11px] opacity-75">
                Sel input bebas diisi, sel rumus/proteksi tetap terkunci &amp; nama sheet di bawah tidak bisa diubah.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTips((s) => !s)}
              className={`hidden md:inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                showTips
                  ? 'border-[#99E2D8] bg-[#F0FDFA] text-[#0E8A7C]'
                  : 't-border bg-white t-text hover:opacity-80'
              }`}
              title="Tampilkan / sembunyikan panduan singkat"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Panduan</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              className="hidden sm:inline-flex items-center justify-center rounded-lg border t-border bg-white p-2 t-text hover:opacity-75"
              title={isFullscreen ? 'Perkecil tampilan' : 'Perbesar layar penuh'}
              aria-label="Toggle ukuran modal"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            {priceLabel ? (
              <span className="hidden lg:inline-block font-editorial text-base font-bold t-accent-text mx-1">
                {priceLabel}
              </span>
            ) : null}

            <a
              href={productHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void trackAnalyticsEvent('product_click', product.id);
              }}
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border t-border t-soft px-3.5 py-2 text-xs font-semibold t-primary-text hover:opacity-80"
            >
              <span>Lihat</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <a
              href={checkoutHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void trackAnalyticsEvent('product_click', product.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg t-primary-bg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Buy Now</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border t-border bg-white p-2 t-text hover:opacity-75"
              aria-label="Tutup demo"
              title="Tutup demo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Guided Experience Strip */}
        {showTips ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b t-border bg-slate-50 px-4 py-2 text-[11px] sm:px-6">
            <div className="flex flex-wrap items-center gap-4 text-[#3E2333]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <MousePointerClick className="h-3.5 w-3.5 text-[#BC3469]" />
                1. Pilih sheet di bawah &amp; coba ketik data input
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0E8A7C]" />
                2. Rekap otomatis menyesuaikan
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShoppingCart className="h-3.5 w-3.5 text-[#047857]" />
                3. Suka hasilnya? Klik Buy Now
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowTips(false)}
              className="text-[10px] font-bold text-[#3E2333]/55 hover:text-[#3E2333]"
            >
              Sembunyikan
            </button>
          </div>
        ) : null}

        {/* Interactive Spreadsheet Stage — Streams Immediately */}
        <div className="relative flex-1 bg-white overflow-hidden">
          {/* Lightweight Non-Blocking Loading Chip */}
          {(resolving || (embedSrc && !iframeLoaded)) && !demoError ? (
            <div className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border t-border bg-white/95 px-4 py-2 text-xs font-semibold t-primary-text shadow-md">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0E8A7C]" />
              <span>Memuat lembar kerja...</span>
            </div>
          ) : null}

          {/* Error / Broken Link Fallback */}
          {demoError ? (
            <div className="flex h-full items-center justify-center p-6">
              <div className="max-w-md rounded-2xl border t-border bg-slate-50 p-6 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-amber-600" />
                <h4 className="mt-3 font-editorial text-lg font-bold t-text">
                  Link demo belum dapat dibuka
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                  Tautan demo Google Sheets untuk template ini belum aktif atau perlu diperbarui di
                  Panel Admin.
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadInitialDemo(product)}
                    className="inline-flex items-center gap-1.5 rounded-lg border t-border bg-white px-4 py-2 text-xs font-semibold t-primary-text hover:t-soft"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Coba Lagi</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg t-primary-bg px-4 py-2 text-xs font-semibold text-white"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Subtle indicator when switching between locked sheet tabs */}
          {switchingTab && iframeLoaded ? (
            <div className="pointer-events-none absolute top-3 right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#0E8A7C] shadow-md">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Membuka sheet...</span>
            </div>
          ) : null}

          {/* Embedded Spreadsheet Frame */}
          {embedSrc && !demoError ? (
            <iframe
              src={embedSrc}
              title={`Demo Interaktif ${product.name}`}
              referrerPolicy="no-referrer"
              onLoad={() => {
                setIframeLoaded(true);
                setSwitchingTab(false);
              }}
              className="h-full w-full border-0 bg-white"
              allow="clipboard-read; clipboard-write"
            />
          ) : null}

          {/* Bottom Locked Sheet Bar (42px solid bar covers Google's native bottom bar & rename/delete menus completely) */}
          {!demoError && sheets.length > 0 ? (
            <div
              className="absolute bottom-0 inset-x-0 z-20 flex h-[42px] items-center gap-2 border-t border-slate-200 bg-[#F8FAFC] px-3 select-none shadow-[0_-4px_14px_rgba(15,23,42,0.06)]"
              onContextMenu={(e) => e.preventDefault()}
              onDoubleClick={(e) => {
                e.preventDefault();
                setLockNotice(true);
              }}
            >
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                title="Nama tab sheet dikunci — tidak dapat diganti nama, ditambah, atau dihapus"
              >
                <Lock className="h-3 w-3" />
                <span className="hidden sm:inline">Tab Terkunci</span>
              </span>

              <div className="flex flex-1 items-center gap-1.5 overflow-x-auto py-1">
                {sheets.map((tab) => {
                  const isActive = tab.gid === activeTabGid;
                  return (
                    <button
                      key={tab.gid}
                      type="button"
                      onClick={() => void handleSelectSheetTab(tab)}
                      onDoubleClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setLockNotice(true);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setLockNotice(true);
                      }}
                      title={`Buka sheet "${tab.name}" (nama tab dikunci)`}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                        isActive
                          ? 'border-[#0E8A7C]/35 bg-white text-[#0E8A7C] shadow-2xs'
                          : 'border-transparent bg-slate-200/60 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                      }`}
                    >
                      <Lock
                        className={`h-3 w-3 shrink-0 ${isActive ? 'text-[#0E8A7C]' : 'text-slate-400'}`}
                      />
                      <span>{tab.name}</span>
                    </button>
                  );
                })}
              </div>

              {lockNotice ? (
                <span className="hidden md:inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-medium text-white">
                  <Lock className="h-2.5 w-2.5 text-emerald-300" />
                  Nama tab dikunci pada mode demo
                </span>
              ) : null}
            </div>
          ) : !demoError && embedSrc ? (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 z-20 flex h-9 items-center justify-between select-none">
              <button
                type="button"
                onClick={() => setLockNotice(true)}
                onDoubleClick={(e) => {
                  e.preventDefault();
                  setLockNotice(true);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setLockNotice(true);
                }}
                className="pointer-events-auto flex h-9 w-[50px] items-center justify-center border-t border-r border-slate-200 bg-white/95 text-[#0E8A7C] hover:bg-[#F0FDFA]"
                title="Tambah sheet baru dinonaktifkan — klik tab sheet di kanan untuk pindah sheet"
                aria-label="Info proteksi tambah sheet"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
              {lockNotice ? (
                <span className="pointer-events-auto mr-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-medium text-white shadow-md">
                  <Lock className="h-3 w-3 text-emerald-300" />
                  Klik nama sheet di bawah untuk pindah &amp; isi data • Tambah sheet dikunci
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
