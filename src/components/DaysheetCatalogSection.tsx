import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  FileSpreadsheet,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import type { DaysheetCatalogResponse, DaysheetLynkProduct } from '../types/site';
import { fetchDaysheetProducts, formatRupiah } from '../services/siteApi';
import { DaySheetLogo } from './DaySheetLogo';
import { ScrollReveal } from './ScrollReveal';
import { PaginationControls, paginateItems } from './PaginationControls';

const DAYSHEET_PAGE_SIZE = 6;

const DaysheetProductCard: React.FC<{ item: DaysheetLynkProduct }> = ({ item }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const priceLabel = formatRupiah(item.price);
  const originalPriceLabel = formatRupiah(item.originalPrice);
  const discountPct =
    item.originalPrice && item.price !== null && item.originalPrice > item.price
      ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
      : 0;

  return (
    <article className="group flex h-full flex-col justify-between overflow-hidden cute-card hover:-translate-y-0.5">
      <div>
        <div className="relative aspect-square w-full overflow-hidden border-b border-[#99E2D8]/60 bg-white">
          {item.imageUrl && !imgFailed ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              width={400}
              height={400}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#F0FDFA] text-[#0E8A7C]">
              <FileSpreadsheet className="h-12 w-12 opacity-60" />
            </div>
          )}

          {discountPct > 0 ? (
            <span className="absolute top-3 left-3 rounded-md bg-[#0E8A7C] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-xs">
              Hemat {discountPct}%
            </span>
          ) : null}

          {item.ratingText ? (
            <span className="absolute bottom-2.5 left-3 rounded-md border border-[#99E2D8] bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#0F766E] shadow-2xs">
              {item.ratingText}
            </span>
          ) : null}
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#99E2D8] bg-[#F0FDFA] px-2 py-0.5 text-[#0E8A7C]">
              <FileSpreadsheet className="h-3 w-3" />
              <span>Daysheet.id</span>
            </span>
            <span className="uppercase tracking-wider text-slate-400 text-[10px]">
              {item.type === 'digital' ? 'Digital Template' : item.type}
            </span>
          </div>

          <h3 className="mt-2.5 line-clamp-2 font-editorial text-lg font-bold leading-snug t-text">
            {item.name}
          </h3>

          {item.description ? (
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed t-text opacity-75">
              {item.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="border-t border-[#99E2D8]/50 px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            {priceLabel ? (
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-editorial text-lg font-bold text-[#0E8A7C]">
                  {priceLabel}
                </span>
                {originalPriceLabel ? (
                  <span className="text-xs line-through opacity-50">{originalPriceLabel}</span>
                ) : null}
              </div>
            ) : (
              <span className="text-xs font-semibold text-[#0E8A7C]">Cek harga di Lynk.id</span>
            )}
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <a
            href={item.productUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#99E2D8] bg-[#F0FDFA] px-3 py-2 text-xs font-semibold text-[#0E8A7C] transition-colors hover:bg-[#CCFBF1]"
          >
            <span>Lihat</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <a
            href={item.checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0E8A7C] px-3 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Beli Sekarang</span>
          </a>
        </div>
      </div>
    </article>
  );
};

export const DaysheetCatalogSection: React.FC = () => {
  const [catalog, setCatalog] = useState<DaysheetCatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    void fetchDaysheetProducts().then((res) => {
      if (!active) return;
      setCatalog(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(() => catalog?.items ?? [], [catalog]);
  const { safePage, pageItems } = useMemo(
    () => paginateItems(items, currentPage, DAYSHEET_PAGE_SIZE),
    [items, currentPage],
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <section
      id="daysheet-produk"
      ref={sectionRef}
      className="cv-auto border-t t-border t-surface py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="flex flex-col gap-5 rounded-3xl border border-[#99E2D8]/80 bg-gradient-to-br from-[#F0FDFA] via-white to-[#ECFDF5] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 shadow-2xs">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <DaySheetLogo size="md" />
                <span className="inline-flex items-center gap-1 rounded-full border border-[#99E2D8] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0E8A7C]">
                  <Sparkles className="h-3 w-3" />
                  <span>Partner Resmi · Live Lynk.id</span>
                </span>
              </div>

              <h2 className="mt-3 font-editorial text-2xl font-bold tracking-tight t-text sm:text-3xl">
                Koleksi Produk &amp; Template dari{' '}
                <span className="text-[#0E8A7C]">Daysheet.id</span>
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed t-text opacity-80">
                Sistem spreadsheet bisnis, dashboard keuangan, HPP kuliner, hingga inventory control
                siap pakai dari partner kolaborasi kami — tersinkron langsung dari katalog resmi
                Daysheet di Lynk.id.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="https://daysheet.id"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#0E8A7C] hover:bg-[#F0FDFA]"
              >
                <span>Kunjungi daysheet.id</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={catalog?.storeUrl || 'https://lynk.id/daysheet'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0E8A7C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-90"
              >
                <span>Toko Lynk.id</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </ScrollReveal>

        {loading ? (
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-[420px] animate-pulse rounded-3xl border border-[#99E2D8]/50 bg-[#F0FDFA]/60"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pageItems.map((item, idx) => (
                <ScrollReveal key={item.id} delayMs={Math.min(idx * 55, 220)}>
                  <DaysheetProductCard item={item} />
                </ScrollReveal>
              ))}
            </div>

            <PaginationControls
              currentPage={safePage}
              totalItems={items.length}
              pageSize={DAYSHEET_PAGE_SIZE}
              itemLabel="produk Daysheet.id"
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>
    </section>
  );
};
