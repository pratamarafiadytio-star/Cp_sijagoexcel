import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Globe,
  Images,
  Play,
  ShoppingCart,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { Product } from '../types/site';
import {
  formatRupiah,
  normalizeExternalUrl,
  publicAssetUrl,
  resolveProductCheckoutUrl,
  trackAnalyticsEvent,
} from '../services/siteApi';

interface ProductDetailModalProps {
  product: Product | null;
  defaultLynkUrl: string;
  onClose: () => void;
  onOpenDemo?: (product: Product) => void;
}

export function collectProductPhotos(product: Product): string[] {
  const raw = [product.thumbnailUrl, ...(product.galleryUrls ?? [])];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const trimmed = typeof item === 'string' ? item.trim() : '';
    if (!trimmed) continue;
    const resolved = publicAssetUrl(trimmed);
    if (!resolved || seen.has(resolved)) continue;
    seen.add(resolved);
    unique.push(resolved);
  }
  return unique;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  defaultLynkUrl,
  onClose,
  onOpenDemo,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<string[]>([]);

  useEffect(() => {
    setActiveIndex(0);
    setFailedUrls([]);
  }, [product?.id]);

  if (!product) return null;

  const photos = collectProductPhotos(product).filter((url) => !failedUrls.includes(url));
  const hasPhotos = photos.length > 0;
  const safeIndex = Math.min(activeIndex, Math.max(0, photos.length - 1));
  const currentPhoto = photos[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? photos.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev >= photos.length - 1 ? 0 : prev + 1));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2333]/55 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border t-border t-bg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b t-border bg-white px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-3 py-1 text-xs font-semibold t-primary-text">
              <Tag className="h-3 w-3" />
              {product.category || 'Umum'}
            </span>
            {product.badge ? (
              <span className="inline-flex items-center gap-1 rounded-full t-accent-bg px-3 py-1 text-[11px] font-semibold text-white">
                <Sparkles className="h-3 w-3" />
                {product.badge}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#F4CADA] bg-white p-1.5 text-[#3E2333]/75 hover:bg-[#FFF0F5] hover:text-[#BC3469]"
            aria-label="Tutup detail produk"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Photo Gallery Stage */}
          {hasPhotos ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-[#F4CADA] bg-[#FFF4F8]">
                <img
                  src={currentPhoto}
                  alt={`${product.name} — foto ${safeIndex + 1}`}
                  className="max-h-[380px] w-full object-contain bg-[#FFF4F8]"
                  onError={() =>
                    setFailedUrls((prev) =>
                      prev.includes(currentPhoto) ? prev : [...prev, currentPhoto],
                    )
                  }
                />

                {photos.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-[#F4CADA] bg-white/90 p-2 text-[#3E2333] shadow-md transition-colors hover:bg-white hover:text-[#BC3469]"
                      aria-label="Foto sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-[#F4CADA] bg-white/90 p-2 text-[#3E2333] shadow-md transition-colors hover:bg-white hover:text-[#BC3469]"
                      aria-label="Foto berikutnya"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                ) : null}

                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#3E2333]/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  <Images className="h-3.5 w-3.5 text-[#F4CADA]" />
                  {safeIndex + 1} / {photos.length}
                </span>
              </div>

              {/* Sub-photo thumbnail strip */}
              {photos.length > 1 ? (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {photos.map((photoUrl, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={`${photoUrl}-${idx}`}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                          active
                            ? 'border-[#BC3469] ring-2 ring-[#F4CADA]'
                            : 'border-[#F4CADA] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={photoUrl}
                          alt={`Thumbnail ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Product Details */}
          <div>
            <h3 className="font-editorial text-2xl font-bold text-[#3E2333] sm:text-3xl">
              {product.name}
            </h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#3E2333]/85">
              {product.description}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[#F4CADA] bg-white p-4 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-2">
              {/website|web|landing/i.test(product.fileFormat || '') ||
              /website|web|landing/i.test(product.category || '') ? (
                <Globe className="h-4 w-4 text-[#BC3469]" />
              ) : (
                <FileSpreadsheet className="h-4 w-4 text-[#BC3469]" />
              )}
              <span>Format / Layanan: {product.fileFormat || 'Excel (.xlsx)'}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#BC3469]" />
              <span>
                {/website|web|landing/i.test(product.fileFormat || '') ||
                /website|web|landing/i.test(product.category || '')
                  ? 'Konsultasi & pemesanan langsung'
                  : 'Pengiriman file instan & siap pakai'}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Purchase Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t t-border bg-white px-5 py-4 sm:px-6">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-55">
              Harga Template
            </span>
            <span className="font-editorial text-2xl font-bold t-accent-text">
              {formatRupiah(product.price) || 'Hubungi Admin'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(product.hasDemo || product.demoUrl) && onOpenDemo ? (
              <button
                type="button"
                onClick={() => {
                  const target = product;
                  onClose();
                  onOpenDemo(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-[#F0FDFA] px-4 py-2.5 text-xs font-bold text-[#0E8A7C] hover:bg-[#CCFBF1]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Coba Demo</span>
              </button>
            ) : null}
            <a
              href={normalizeExternalUrl(product.lynkUrl, defaultLynkUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void trackAnalyticsEvent('product_click', product.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-4 py-2.5 text-xs font-semibold t-primary-text transition-opacity hover:opacity-80"
            >
              <span>Lihat Produk</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={resolveProductCheckoutUrl(
                product.checkoutUrl,
                product.lynkUrl,
                defaultLynkUrl,
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void trackAnalyticsEvent('product_click', product.id);
              }}
              className="inline-flex items-center gap-2 rounded-full t-primary-bg px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-90"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Buy Now</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
