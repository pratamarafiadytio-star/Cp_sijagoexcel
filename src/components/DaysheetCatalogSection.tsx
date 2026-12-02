import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import type { DaysheetCatalogResponse, DaysheetLynkProduct } from '../types/site';
import { fetchDaysheetProducts, publicAssetUrl } from '../services/siteApi';
import { SITE_BRAND, STOREFRONT_CONFIG } from '../config/siteConfig';
import { DaySheetLogo } from './DaySheetLogo';
import { ScrollReveal, type RevealDirection } from './ScrollReveal';

const DaysheetProductCard: React.FC<{ item: DaysheetLynkProduct }> = ({ item }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const coverSrc = item.imageUrl ? publicAssetUrl(item.imageUrl) : '';

  return (
    <article className="group flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#99E2D8]/85 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#0E8A7C]/45 hover:shadow-xl">
      <div>
        {/* Crisp 1:1 HD Cover Poster Stage matching Lynk.id Square Covers */}
        <div className="relative aspect-square w-full overflow-hidden border-b border-[#99E2D8]/55 bg-white">
          {coverSrc && !imgFailed ? (
            <img
              src={coverSrc}
              alt={item.name}
              width={800}
              height={800}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#F0FDFA] text-[#0E8A7C]">
              <FileSpreadsheet className="h-14 w-14 opacity-70" />
            </div>
          )}

          {item.badge ? (
            <span className="absolute top-3.5 left-3.5 rounded-full bg-[#0E8A7C] px-3 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm">
              {item.badge}
            </span>
          ) : null}

          {item.ratingText ? (
            <span className="absolute bottom-3 left-3.5 rounded-full border border-[#99E2D8] bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#0F766E] shadow-xs backdrop-blur-xs">
              {item.ratingText}
            </span>
          ) : null}
        </div>

        {/* Clean Card Body */}
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-[#F0FDFA] px-2.5 py-0.5 text-[#0E8A7C]">
              <FileSpreadsheet className="h-3 w-3 shrink-0" />
              <span>{item.category || 'Daysheet.id'}</span>
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Google Sheets
            </span>
          </div>

          <h3 className="mt-3 line-clamp-2 font-editorial text-xl font-bold leading-snug t-text">
            {item.name}
          </h3>

          {item.description ? (
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed t-text opacity-75 sm:text-[13px]">
              {item.description}
            </p>
          ) : null}

          {item.features && item.features.length > 0 ? (
            <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5">
              {item.features.slice(0, 3).map((feat) => (
                <li
                  key={feat}
                  className="flex items-center gap-2 text-xs font-medium text-slate-600"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0E8A7C]" />
                  <span className="truncate">{feat}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {/* Clean Dual Action Footer (No Price) */}
      <div className="border-t border-[#99E2D8]/50 bg-[#F8FFFE] px-5 py-4 sm:px-6">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={item.productUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#99E2D8] bg-white px-3 py-2.5 text-xs font-semibold text-[#0E8A7C] transition-colors hover:bg-[#F0FDFA]"
          >
            <span>Lihat</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <a
            href={item.checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0E8A7C] px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Pesan Produk</span>
          </a>
        </div>
      </div>
    </article>
  );
};

export const DaysheetCatalogSection: React.FC = () => {
  const [catalog, setCatalog] = useState<DaysheetCatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [shouldFetch, setShouldFetch] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || shouldFetch) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldFetch(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldFetch(true);
          observer.disconnect();
        }
      },
      { rootMargin: '450px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldFetch]);

  useEffect(() => {
    if (!shouldFetch) return;
    let active = true;
    void fetchDaysheetProducts().then((res) => {
      if (!active) return;
      setCatalog(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [shouldFetch]);

  const items = useMemo(
    () => (catalog?.items ?? []).slice(0, STOREFRONT_CONFIG.daysheetFeaturedLimit),
    [catalog],
  );

  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <section
      id="daysheet-produk"
      ref={sectionRef}
      className="border-t t-border t-surface py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal direction="blur">
          <div className="flex flex-col gap-5 rounded-3xl border border-[#99E2D8]/80 bg-gradient-to-br from-[#F0FDFA] via-white to-[#ECFDF5] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 shadow-2xs">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <DaySheetLogo size="md" />
                <span className="inline-flex items-center gap-1 rounded-full border border-[#99E2D8] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0E8A7C]">
                  <Sparkles className="h-3 w-3" />
                  <span>3 Produk Terlaris</span>
                </span>
              </div>

              <h2 className="mt-3 font-editorial text-2xl font-bold tracking-tight t-text sm:text-3xl">
                Template Unggulan dari{' '}
                <span className="text-[#0E8A7C]">Daysheet.id</span>
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed t-text opacity-80">
                Tiga sistem spreadsheet terlaris dari partner kolaborasi kami untuk keuangan pribadi,
                F&amp;B + HPP, hingga manajemen stok usaha.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={SITE_BRAND.partnerProductsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#0E8A7C] hover:bg-[#F0FDFA]"
              >
                <span>Lihat Semua di {SITE_BRAND.partnerName}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={catalog?.storeUrl || SITE_BRAND.partnerLynkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0E8A7C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-90"
              >
                <span>Etalase</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </ScrollReveal>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-[460px] animate-pulse rounded-3xl border border-[#99E2D8]/50 bg-[#F0FDFA]/60"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {items.map((item, idx) => {
              const cardDirection: RevealDirection =
                idx === 0 ? 'blur-left' : idx === 1 ? 'blur' : 'blur-right';
              const cardDelay = idx === 1 ? 150 : idx === 2 ? 260 : 0;
              return (
                <ScrollReveal key={item.id} direction={cardDirection} delayMs={cardDelay}>
                  <DaysheetProductCard item={item} />
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
