import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Globe,
  Images,
  Play,
  ShoppingCart,
} from 'lucide-react';
import type { Product } from '../types/site';
import {
  formatRupiah,
  normalizeExternalUrl,
  resolveProductCheckoutUrl,
  trackAnalyticsEvent,
} from '../services/siteApi';
import { collectProductPhotos } from '../utils/productPhotos';

interface ProductCardProps {
  product: Product;
  defaultLynkUrl?: string;
  isPreview?: boolean;
  onInspect?: (product: Product) => void;
  onOpenDemo?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = memo(({
  product,
  defaultLynkUrl = 'https://lynk.id',
  isPreview = false,
  onInspect,
  onOpenDemo,
}) => {
  const formattedPrice = useMemo(() => formatRupiah(product.price), [product.price]);
  const productHref = useMemo(
    () => normalizeExternalUrl(product.lynkUrl, defaultLynkUrl),
    [product.lynkUrl, defaultLynkUrl],
  );
  const checkoutHref = useMemo(
    () => resolveProductCheckoutUrl(product.checkoutUrl, product.lynkUrl, defaultLynkUrl),
    [product.checkoutUrl, product.lynkUrl, defaultLynkUrl],
  );
  const fileFormat = product.fileFormat || 'Excel (.xlsx)';
  const isWebsiteService =
    /website|web|landing/i.test(fileFormat) || /website|web|landing/i.test(product.category || '');
  const FormatIcon = isWebsiteService ? Globe : FileSpreadsheet;
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const allPhotos = useMemo(() => collectProductPhotos(product), [product]);
  const photos = useMemo(
    () => (failedUrls.length === 0 ? allPhotos : allPhotos.filter((url) => !failedUrls.includes(url))),
    [allPhotos, failedUrls],
  );
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const handleImageError = useCallback((brokenUrl: string) => {
    setFailedUrls((prev) => (prev.includes(brokenUrl) ? prev : [...prev, brokenUrl]));
  }, []);

  const safeIdx = Math.min(activePhotoIdx, Math.max(0, photos.length - 1));
  const activePhoto = photos[safeIdx];
  const visibleThumbs = photos.slice(0, 4);
  const extraCount = photos.length - visibleThumbs.length;

  return (
    <article className="group relative flex h-full flex-col justify-between overflow-hidden cute-card hover:-translate-y-0.5">
      {/* Clean Flush Cover Stage (No fake macOS dots, no nested double frames) */}
      {photos.length > 0 ? (
        <div className="border-b t-border bg-white">
          <div
            className={`relative aspect-square w-full overflow-hidden bg-white ${!isPreview && onInspect ? 'cursor-pointer' : ''}`}
            onClick={() => {
              if (!isPreview && onInspect) onInspect(product);
            }}
          >
            <img
              src={activePhoto}
              alt={product.name}
              width={400}
              height={400}
              className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
              loading="lazy"
              decoding="async"
              onError={() => handleImageError(activePhoto)}
            />

            {product.badge ? (
              <span className="absolute top-3 left-3 rounded-md t-accent-bg px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-xs">
                {product.badge}
              </span>
            ) : null}

            {!isPreview && onInspect ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspect(product);
                }}
                className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg border t-border bg-white/95 px-2.5 py-1 text-[11px] font-semibold t-primary-text shadow-xs hover:t-soft"
                title="Lihat detail & galeri foto"
              >
                <Eye className="h-3 w-3 t-accent-text" />
                <span>Detail</span>
              </button>
            ) : null}

            {photos.length > 1 ? (
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                <Images className="h-3 w-3" />
                {safeIdx + 1}/{photos.length}
              </span>
            ) : null}
          </div>

          {photos.length > 1 ? (
            <div className="flex items-center gap-1.5 border-t t-border t-surface px-3 py-2">
              {visibleThumbs.map((url, idx) => {
                const isActive = idx === safeIdx;
                return (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`relative h-10 flex-1 overflow-hidden rounded-lg border bg-white p-0.5 transition-all ${
                      isActive
                        ? 'border-[var(--theme-accent)] ring-1 ring-[var(--theme-accent)]'
                        : 't-border opacity-80 hover:opacity-100'
                    }`}
                    title={`Lihat foto ${idx + 1}`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} preview ${idx + 1}`}
                      width={48}
                      height={48}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                      onError={() => handleImageError(url)}
                    />
                  </button>
                );
              })}

              {extraCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!isPreview && onInspect) onInspect(product);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border t-border t-soft text-[11px] font-bold t-primary-text"
                  title={`Lihat ${extraCount} foto lainnya`}
                >
                  +{extraCount}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 t-primary-text">
            <FormatIcon className="h-3.5 w-3.5 shrink-0 t-accent-text" />
            <span>{product.category || 'Umum'}</span>
            <span className="opacity-35">·</span>
            <span className="opacity-70">{fileFormat}</span>
          </span>

          {photos.length === 0 && product.badge ? (
            <span className="rounded-md t-accent-bg px-2 py-0.5 text-[10px] font-bold text-white">
              {product.badge}
            </span>
          ) : null}
        </div>

        {/* Product Title */}
        {isPreview ? (
          <h3 className="mt-3 font-editorial text-lg font-bold leading-snug t-text sm:text-xl">
            {product.name || 'Nama Produk Template'}
          </h3>
        ) : (
          <a
            href={productHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-start gap-1.5 group/title"
            title="Buka halaman produk"
          >
            <h3 className="font-editorial text-lg font-bold leading-snug t-text transition-colors group-hover/title:underline sm:text-xl">
              {product.name || 'Nama Produk Template'}
            </h3>
            <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 opacity-45 group-hover/title:opacity-100" />
          </a>
        )}

        <p className="mt-2 flex-1 text-[13.5px] leading-relaxed t-text opacity-80">
          {product.description ||
            'Deskripsi singkat manfaat template Excel untuk mempermudah pekerjaan harian.'}
        </p>

        {/* Footer: Price + Demo + Lihat Produk + Buy Now */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t t-border pt-3.5">
          <div className="min-w-0">
            {formattedPrice ? (
              <>
                <span className="block text-[10px] font-bold uppercase tracking-wider opacity-55">
                  Harga
                </span>
                <span className="font-editorial text-lg font-bold t-accent-text sm:text-xl">
                  {formattedPrice}
                </span>
              </>
            ) : (
              <span className="text-xs font-semibold opacity-75">Cek detail / Konsultasi</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {product.hasDemo || product.demoUrl ? (
              isPreview ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#99E2D8] bg-[#F0FDFA] px-2.5 py-1.5 text-[11px] font-bold text-[#0E8A7C]">
                  <Play className="h-3 w-3 fill-current" />
                  <span>Demo</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenDemo?.(product)}
                  className="cute-pill inline-flex items-center gap-1 rounded-full border border-[#99E2D8] bg-[#F0FDFA] px-2.5 py-1.5 text-[11px] font-bold text-[#0E8A7C] hover:bg-[#CCFBF1]"
                  title="Coba demo interaktif spreadsheet"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Demo</span>
                </button>
              )
            ) : null}

            {isPreview ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full border t-border t-soft px-2.5 py-1.5 text-[11px] font-semibold t-primary-text">
                  Lihat
                  <ArrowUpRight className="h-3 w-3" />
                </span>
                <span className="inline-flex items-center gap-1 rounded-full t-gradient-btn px-3 py-1.5 text-[11px] font-semibold shadow-sm">
                  <ShoppingCart className="h-3 w-3" />
                  Buy Now
                </span>
              </>
            ) : (
              <>
                <a
                  href={productHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void trackAnalyticsEvent('product_click', product.id);
                  }}
                  className="cute-pill inline-flex items-center gap-1 rounded-full border t-border t-soft px-2.5 py-1.5 text-[11px] font-semibold t-primary-text hover:opacity-85"
                  title="Buka halaman produk"
                >
                  <span>Lihat</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
                <a
                  href={checkoutHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void trackAnalyticsEvent('product_click', product.id);
                  }}
                  className="cute-pill inline-flex items-center gap-1 rounded-full t-gradient-btn px-3.5 py-1.5 text-[11px] font-semibold shadow-xs hover:opacity-95"
                  title="Beli / Checkout sekarang"
                >
                  <ShoppingCart className="h-3 w-3" />
                  <span>Buy Now</span>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
});
