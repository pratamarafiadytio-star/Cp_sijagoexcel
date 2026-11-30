import React, { useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Globe,
  Images,
  Play,
  ShoppingCart,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { Product } from '../types/site';
import {
  formatRupiah,
  normalizeExternalUrl,
  resolveProductCheckoutUrl,
  trackAnalyticsEvent,
} from '../services/siteApi';
import { collectProductPhotos } from './ProductDetailModal';

interface ProductCardProps {
  product: Product;
  defaultLynkUrl?: string;
  isPreview?: boolean;
  onInspect?: (product: Product) => void;
  onOpenDemo?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  defaultLynkUrl = 'https://lynk.id',
  isPreview = false,
  onInspect,
  onOpenDemo,
}) => {
  const formattedPrice = formatRupiah(product.price);
  const productHref = normalizeExternalUrl(product.lynkUrl, defaultLynkUrl);
  const checkoutHref = resolveProductCheckoutUrl(
    product.checkoutUrl,
    product.lynkUrl,
    defaultLynkUrl,
  );
  const fileFormat = product.fileFormat || 'Excel (.xlsx)';
  const isWebsiteService =
    /website|web|landing/i.test(fileFormat) || /website|web|landing/i.test(product.category || '');
  const FormatIcon = isWebsiteService ? Globe : FileSpreadsheet;
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const photos = collectProductPhotos(product).filter((url) => !failedUrls.includes(url));
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const handleImageError = (brokenUrl: string) => {
    setFailedUrls((prev) => (prev.includes(brokenUrl) ? prev : [...prev, brokenUrl]));
  };

  const safeIdx = Math.min(activePhotoIdx, Math.max(0, photos.length - 1));
  const activePhoto = photos[safeIdx];
  const visibleThumbs = photos.slice(0, 4);
  const extraCount = photos.length - visibleThumbs.length;

  return (
    <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border t-border t-surface transition-all duration-300 hover:-translate-y-1 soft-plum-shadow">
      {/* Photo Stage + Sub-Photo Strip */}
      {photos.length > 0 ? (
        <div className="border-b t-border t-soft">
          <div
            className={`relative aspect-[16/10] w-full overflow-hidden ${
              !isPreview && onInspect ? 'cursor-pointer' : ''
            }`}
            onClick={() => {
              if (!isPreview && onInspect) onInspect(product);
            }}
          >
            <img
              src={activePhoto}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              onError={() => handleImageError(activePhoto)}
            />

            {product.badge ? (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full t-accent-bg px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                <Sparkles className="h-3 w-3" />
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
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#3E2333] shadow-sm hover:bg-white"
                title="Lihat detail & galeri foto"
              >
                <Eye className="h-3 w-3 t-accent-text" />
                <span>Detail</span>
              </button>
            ) : null}

            {photos.length > 1 ? (
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#3E2333]/80 px-2.5 py-1 text-[10px] font-semibold text-white">
                <Images className="h-3 w-3 text-[#F4CADA]" />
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
                    className={`relative h-10 flex-1 overflow-hidden rounded-lg border transition-all ${
                      isActive
                        ? 'border-[var(--theme-accent)] ring-1 ring-[var(--theme-accent)]'
                        : 't-border opacity-80 hover:opacity-100'
                    }`}
                    title={`Lihat foto ${idx + 1}`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} preview ${idx + 1}`}
                      className="h-full w-full object-cover"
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
      ) : (
        <div className="flex items-center justify-between border-b t-border t-soft px-5 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium t-primary-text">
            <FormatIcon className="h-3.5 w-3.5 t-accent-text" />
            {fileFormat}
          </span>
          {product.badge ? (
            <span className="inline-flex items-center gap-1 rounded-full t-accent-bg px-2.5 py-0.5 text-[10px] font-semibold text-white">
              <Sparkles className="h-2.5 w-2.5" />
              {product.badge}
            </span>
          ) : (
            <span className="text-[10px] font-semibold uppercase tracking-wider opacity-45">
              Siap Pakai
            </span>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-3 py-1 text-xs font-semibold t-primary-text">
            <Tag className="h-3 w-3" />
            {product.category || 'Umum'}
          </span>

          {photos.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium opacity-75">
              <FormatIcon className="h-3 w-3 t-accent-text" />
              {fileFormat}
            </span>
          ) : null}
        </div>

        {/* Product Title linking to Lynk.id Product Page */}
        {isPreview ? (
          <h3 className="mt-3.5 font-editorial text-xl font-bold leading-snug t-text">
            {product.name || 'Nama Produk Template'}
          </h3>
        ) : (
          <a
            href={productHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3.5 inline-flex items-start gap-1.5 group/title"
            title="Buka halaman produk"
          >
            <h3 className="font-editorial text-xl font-bold leading-snug t-text transition-colors group-hover/title:underline">
              {product.name || 'Nama Produk Template'}
            </h3>
            <ExternalLink className="mt-1.5 h-3.5 w-3.5 shrink-0 opacity-45 group-hover/title:opacity-100" />
          </a>
        )}

        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed opacity-85">
          {product.description ||
            'Deskripsi singkat manfaat template Excel untuk mempermudah pekerjaan harian.'}
        </p>

        {/* Footer: Price + Demo + Lihat Produk (lynkUrl) + Buy Now (checkoutUrl) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t t-border pt-4">
          <div className="min-w-0">
            {formattedPrice ? (
              <>
                <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-60">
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
                  className="inline-flex items-center gap-1 rounded-full border border-[#99E2D8] bg-[#F0FDFA] px-2.5 py-1.5 text-[11px] font-bold text-[#0E8A7C] transition-colors hover:bg-[#CCFBF1]"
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
                <span className="inline-flex items-center gap-1 rounded-full t-primary-bg px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm">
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
                  className="inline-flex items-center gap-1 rounded-full border t-border t-soft px-2.5 py-1.5 text-[11px] font-semibold t-primary-text transition-opacity hover:opacity-80"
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
                  className="inline-flex items-center gap-1 rounded-full t-primary-bg px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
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
};
