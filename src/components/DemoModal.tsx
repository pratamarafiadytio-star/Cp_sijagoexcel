import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  HelpCircle,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  MousePointerClick,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import type { DemoSheetTab, Product } from '../types/site';
import {
  fetchDemoSheets,
  formatRupiah,
  normalizeExternalUrl,
  publicAssetUrl,
  resolveDemoEmbedUrl,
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
  const [introDone, setIntroDone] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTips, setShowTips] = useState(true);
  const [sheets, setSheets] = useState<DemoSheetTab[]>([]);
  const [activeTabGid, setActiveTabGid] = useState<string>('');
  const [iframeGid, setIframeGid] = useState<string>('');
  const [embedSrc, setEmbedSrc] = useState<string>('');
  const [switchingTab, setSwitchingTab] = useState(false);
  const [lockNotice, setLockNotice] = useState(false);

  useEffect(() => {
    setIframeLoaded(false);
    setIntroDone(false);
    setIsFullscreen(false);
    setShowTips(true);
    setSheets([]);
    setActiveTabGid('');
    setIframeGid('');
    setEmbedSrc('');
    setSwitchingTab(false);
    setLockNotice(false);

    if (!product) return;
    let cancelled = false;

    void resolveDemoEmbedUrl(product.id).then((url) => {
      if (!cancelled) setEmbedSrc(url);
    });

    void fetchDemoSheets(product.id).then((list) => {
      if (cancelled || list.length === 0) return;
      setSheets(list);
      const def = list.find((s) => s.isDefault) || list[0];
      setActiveTabGid(def.gid);
    });

    // Brief smooth branded reveal so the opening transition feels intentional and polished
    const timer = window.setTimeout(() => {
      setIntroDone(true);
    }, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [product?.id]);

  useEffect(() => {
    if (!product || !iframeGid) return;
    let cancelled = false;
    void resolveDemoEmbedUrl(product.id, iframeGid).then((url) => {
      if (!cancelled && url) setEmbedSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [product?.id, iframeGid]);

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

  if (!product) return null;

  const productHref = normalizeExternalUrl(product.lynkUrl, defaultLynkUrl);
  const checkoutHref = resolveProductCheckoutUrl(
    product.checkoutUrl,
    product.lynkUrl,
    defaultLynkUrl,
  );
  const priceLabel = formatRupiah(product.price);
  const showSheet = iframeLoaded && introDone;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1219]/75 p-2 sm:p-4 backdrop-blur-sm select-none"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className={`flex flex-col overflow-hidden border t-border bg-white shadow-2xl transition-all duration-300 ${isFullscreen
            ? 'h-[97vh] w-[98vw] rounded-2xl'
            : 'h-[90vh] w-full max-w-6xl rounded-3xl'
          }`}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Top Studio Experience Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b t-border bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            {product.thumbnailUrl ? (
              <img
                src={publicAssetUrl(product.thumbnailUrl)}
                alt={product.name}
                className="h-10 w-10 shrink-0 rounded-xl border t-border bg-white p-0.5 object-contain shadow-2xs"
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
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold text-[#047857]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  Live Demo Interaktif
                </span>
              </div>
              <p className="text-[11px] opacity-75">
                Klik antar tab sheet di bawah &amp; coba isi datanya — nama &amp; struktur tab tetap terlindungi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTips((s) => !s)}
              className={`hidden md:inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${showTips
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
              className="hidden sm:inline-flex items-center justify-center rounded-full border t-border bg-white p-2 t-text hover:opacity-75"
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
              className="hidden sm:inline-flex items-center gap-1 rounded-full border t-border t-soft px-3.5 py-2 text-xs font-semibold t-primary-text hover:opacity-80"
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
              className="inline-flex items-center gap-1.5 rounded-full t-primary-bg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Buy Now</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full border t-border bg-white p-2 t-text hover:opacity-75"
              aria-label="Tutup demo"
              title="Tutup demo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Guided Experience Strip */}
        {showTips ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b t-border bg-gradient-to-r from-[#FFF5F8] via-[#F7FBFF] to-[#F0FDFA] px-4 py-2 text-[11px] sm:px-6">
            <div className="flex flex-wrap items-center gap-4 text-[#3E2333]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <MousePointerClick className="h-3.5 w-3.5 text-[#BC3469]" />
                1. Klik tab sheet di bawah (misal Setup / Bulan) lalu isi selnya
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-[#0E8A7C]" />
                2. Rekap &amp; grafik otomatis menyesuaikan
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
                3. Suka dengan hasilnya? Klik Buy Now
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

        {/* Interactive Spreadsheet Stage */}
        <div className="relative flex-1 bg-[#F8FAFC] overflow-hidden">
          {/* Branded Experience Splash Overlay while sheet boots */}
          <div
            className={`absolute inset-0 z-30 flex items-center justify-center bg-gradient-to-br from-[#FFFAF9] via-white to-[#EEFBF8] p-6 transition-all duration-500 ${showSheet ? 'pointer-events-none opacity-0 scale-105' : 'opacity-100 scale-100'
              }`}
          >
            <div className="w-full max-w-md rounded-3xl border t-border bg-white p-7 text-center shadow-xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#99E2D8] bg-[#E6F7F5] text-[#0E8A7C]">
                <FileSpreadsheet className="h-7 w-7 animate-pulse" />
              </div>

              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-3 py-1 text-[10px] font-bold uppercase tracking-wider t-primary-text">
                <ShieldCheck className="h-3 w-3 text-[#0E8A7C]" />
                Excel Lovers × Daysheet.id
              </span>

              <h4 className="mt-3 font-editorial text-xl font-bold t-text">
                Menyiapkan Pengalaman Demo
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3E2333]/75">
                Membuka lembar kerja <strong className="t-text">{product.name}</strong> dalam mode interaktif terproteksi...
              </p>

              {/* Smooth animated loading bar */}
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#F1E6EB]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#BC3469] to-[#0E8A7C] animate-fill-progress" />
              </div>

              <div className="mt-4 flex items-center justify-center gap-4 text-[11px] font-semibold text-[#3E2333]/70">
                <span>✓ Siap diisi &amp; pindah sheet</span>
                <span>✓ Link sumber terlindungi</span>
              </div>
            </div>
          </div>

          {/* Subtle indicator when switching between locked sheet tabs */}
          {switchingTab ? (
            <div className="pointer-events-none absolute top-3 right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#0E8A7C] shadow-md">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Membuka sheet...</span>
            </div>
          ) : null}

          {/* Embedded Spreadsheet Frame */}
          {embedSrc ? (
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

          {/* Bottom Locked Sheet Bar */}
          {sheets.length > 0 ? (
            <div
              className="absolute bottom-0 inset-x-0 z-20 flex h-10 items-center gap-2 border-t border-slate-200 bg-[#F8FAFC] px-3 select-none shadow-[0_-4px_14px_rgba(15,23,42,0.06)]"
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
                      onClick={() => {
                        if (tab.gid === activeTabGid) return;
                        setActiveTabGid(tab.gid);
                        setIframeGid(tab.gid);
                        setSwitchingTab(true);
                      }}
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
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${isActive
                          ? 'border-[#0E8A7C]/35 bg-white text-[#0E8A7C] shadow-2xs'
                          : 'border-transparent bg-slate-200/60 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        }`}
                    >
                      <Lock className={`h-3 w-3 shrink-0 ${isActive ? 'text-[#0E8A7C]' : 'text-slate-400'}`} />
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
          ) : (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 z-20 flex h-9 items-center justify-between select-none">
              {/* Cover only the far-left '+' Add Sheet icon so '[≡]' and all sheet tabs are 100% clickable */}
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
          )}
        </div>
      </div>
    </div>
  );
};
