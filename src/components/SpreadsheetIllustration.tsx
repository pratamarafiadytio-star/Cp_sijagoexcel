import React, { useEffect, useRef } from 'react';
import { CheckCircle2, FileSpreadsheet, Globe, TrendingUp } from 'lucide-react';

interface SpreadsheetIllustrationProps {
  metricLabel: string;
  metricValue: string;
  metricGrowth: string;
  heroVideoUrl?: string;
}

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export const SpreadsheetIllustration: React.FC<SpreadsheetIllustrationProps> = ({
  metricLabel,
  metricValue,
  metricGrowth,
  heroVideoUrl,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const scanLineRef = useRef<HTMLDivElement | null>(null);
  const hasCustomVideo = Boolean(heroVideoUrl?.trim());

  // True 60fps GPU-translated native DOM motion with zero layout thrashing; pauses offscreen or in background tabs
  useEffect(() => {
    if (hasCustomVideo) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId = 0;
    let isInViewport = true;
    let maxTravel = 0;
    let scanWidth = 280;
    const start = performance.now();

    const measure = () => {
      if (scrollTrackRef.current) {
        const viewportH = scrollTrackRef.current.parentElement?.clientHeight || 235;
        const contentH = scrollTrackRef.current.scrollHeight || 420;
        maxTravel = Math.max(0, contentH - viewportH);
      }
      if (scanLineRef.current?.parentElement) {
        scanWidth = scanLineRef.current.parentElement.clientWidth || 280;
      }
    };

    measure();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (resizeObserver) {
      if (scrollTrackRef.current?.parentElement) {
        resizeObserver.observe(scrollTrackRef.current.parentElement);
      }
      if (scanLineRef.current?.parentElement) {
        resizeObserver.observe(scanLineRef.current.parentElement);
      }
    }

    const tick = (now: number) => {
      if (!isInViewport || document.hidden) {
        rafId = 0;
        return;
      }

      const t = (now - start) / 1000;

      if (scrollTrackRef.current && maxTravel > 0) {
        const cycle = (t % 14) / 14;
        const phase = cycle < 0.5 ? easeInOutSine(cycle * 2) : easeInOutSine((1 - cycle) * 2);
        const y = -(phase * maxTravel);
        scrollTrackRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }

      if (scanLineRef.current) {
        const ratio = 0.1 + ((Math.sin(t * 0.9) + 1) / 2) * 0.8;
        const xPx = ratio * scanWidth;
        scanLineRef.current.style.transform = `translate3d(${xPx.toFixed(1)}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && isInViewport && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined' && containerRef.current
        ? new IntersectionObserver(
            (entries) => {
              const visibleNow = entries[0]?.isIntersecting ?? true;
              isInViewport = visibleNow;
              if (visibleNow) startLoop();
              else stopLoop();
            },
            { threshold: 0.01 },
          )
        : null;

    if (intersectionObserver && containerRef.current) {
      intersectionObserver.observe(containerRef.current);
    }

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();
    return () => {
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [hasCustomVideo]);

  return (
    <div ref={containerRef} className="relative py-2 sm:py-4 select-none">
      {/* Subtle floor shadow */}
      <div className="pointer-events-none absolute inset-x-10 bottom-2 h-14 rounded-full bg-[#3E2333]/15 blur-xl" />

      <div className="relative z-10 pb-2 sm:pb-8 sm:pr-14">
        {/* 1. REALISTIC LAPTOP WITH RAZOR-SHARP 60FPS MOTION */}
        <div className="relative">
          <div className="rounded-t-[20px] border-[4px] border-[#261720] bg-[#1A1116] p-2 shadow-[0_24px_54px_-16px_rgba(38,23,32,0.42)] ring-1 ring-white/15">
            <div className="mb-1.5 flex items-center justify-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4B3542]" />
              <span className="h-1 w-1 rounded-full bg-[#0E8A7C]/80" />
            </div>

            <div className="relative h-[256px] sm:h-[280px] overflow-hidden rounded-xl bg-white ring-1 ring-black/10">
              {hasCustomVideo ? (
                <video
                  src={heroVideoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col bg-white text-[#3E2333]">
                  {/* Crisp Native Sticky Browser Bar */}
                  <div className="relative z-10 flex shrink-0 items-center justify-between border-b t-border bg-white px-3.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                      <span className="ml-2 inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[10px] font-semibold text-[#3E2333]">
                        <Globe className="h-2.5 w-2.5 text-[#0E8A7C]" />
                        excellovers × daysheet.id
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-bold text-[#047857]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                      Live
                    </span>
                  </div>

                  {/* Smooth GPU-Translated Scrollable Showcase */}
                  <div className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#FFFAF9] to-white">
                    <div ref={scrollTrackRef} className="space-y-3.5 p-3.5 will-change-transform">
                      {/* KPI & Crisp Vector Spline Card */}
                      <div className="rounded-2xl border t-border bg-white p-3.5 shadow-2xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider t-primary-text">
                              {metricLabel}
                            </span>
                            <p className="mt-0.5 font-editorial text-lg font-bold text-[#3E2333] sm:text-xl">
                              {metricValue}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold text-[#047857]">
                            <TrendingUp className="h-3 w-3" />
                            {metricGrowth}
                          </span>
                        </div>

                        <div className="relative mt-2.5 h-20 w-full">
                          {/* Live scanning guideline */}
                          <div
                            ref={scanLineRef}
                            className="pointer-events-none absolute top-0 bottom-2 left-0 w-[1.5px] bg-[#BC3469]/40 will-change-transform"
                            style={{ transform: 'translate3d(140px, 0, 0)' }}
                          />
                          <svg
                            viewBox="0 0 320 80"
                            className="h-full w-full"
                            preserveAspectRatio="none"
                          >
                            <defs>
                              <linearGradient id="crispArea" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.22" />
                                <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0.01" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M0 68 C45 60, 72 44, 110 49 C148 54, 175 24, 215 29 C255 34, 286 12, 320 8 L320 78 L0 78 Z"
                              fill="url(#crispArea)"
                            />
                            <path
                              d="M0 68 C45 60, 72 44, 110 49 C148 54, 175 24, 215 29 C255 34, 286 12, 320 8"
                              fill="none"
                              stroke="var(--theme-accent)"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>

                        <div className="flex justify-between text-[9px] font-semibold text-[#64748B]">
                          <span>Jun</span>
                          <span>Jul</span>
                          <span>Agu</span>
                          <span>Sep</span>
                          <span>Okt</span>
                          <span className="font-bold t-accent-text">Nov</span>
                        </div>
                      </div>

                      {/* Clean Spreadsheet Rows */}
                      <div className="rounded-2xl border t-border bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between border-b t-border pb-1.5 text-[10px] font-bold t-primary-text">
                          <span className="inline-flex items-center gap-1.5">
                            <FileSpreadsheet className="h-3.5 w-3.5 t-accent-text" />
                            Pengolahan Data Otomatis
                          </span>
                          <span className="text-[#0E8A7C]">Tersinkron</span>
                        </div>

                        {[
                          { name: 'Rekap Kas Harian', val: 'Rp 6.450.000', tag: 'Rapi' },
                          { name: 'Tracker Stok & Restock', val: '148 SKU', tag: 'Aman' },
                          { name: 'Laporan Penjualan Bulanan', val: metricValue, tag: 'Siap' },
                        ].map((row) => (
                          <div
                            key={row.name}
                            className="flex items-center justify-between rounded-xl border t-border t-bg px-3 py-2 text-[10.5px]"
                          >
                            <span className="font-semibold text-[#3E2333]">{row.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-formula font-bold t-primary-text">{row.val}</span>
                              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-bold text-[#047857]">
                                {row.tag}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Website System Preview */}
                      <div className="rounded-2xl bg-gradient-to-r from-[#0E8A7C] to-[#3B82F6] p-3.5 text-white">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-white/85">
                          Jasa Pembuatan Website · Daysheet.id
                        </span>
                        <p className="mt-0.5 font-editorial text-sm font-bold">
                          Company Profile, Katalog Produk &amp; Panel Admin
                        </p>
                        <div className="mt-2.5 grid grid-cols-3 gap-2 text-[10px]">
                          {['Tampilan Rapi', 'Galeri Foto', 'Link Checkout'].map((item) => (
                            <div
                              key={item}
                              className="flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1.5 font-semibold"
                            >
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              <span className="truncate">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Realistic Brushed Aluminum Laptop Base */}
          <div className="relative mx-auto -ml-[3%] h-3.5 w-[106%] rounded-b-2xl border-t border-white/40 bg-gradient-to-b from-[#D7D2D6] via-[#B4ACB2] to-[#7D737A] shadow-[0_14px_26px_-10px_rgba(38,23,32,0.5)]">
            <div className="mx-auto h-1 w-16 rounded-b-md bg-[#6B6168]/70" />
          </div>
        </div>

        {/* 2. REALISTIC SMARTPHONE MOCKUP */}
        <div className="animate-float-gentle relative mt-6 mx-auto w-[215px] sm:mt-0 sm:w-[186px] sm:absolute sm:right-0 sm:bottom-0 rounded-[32px] border-[4px] border-[#261720] bg-[#1A1116] p-1.5 shadow-[0_24px_46px_-14px_rgba(26,17,22,0.5)] ring-1 ring-white/20">
          <span className="pointer-events-none absolute -left-[6px] top-14 h-6 w-[2px] rounded-l bg-[#3E2333]" />
          <span className="pointer-events-none absolute -left-[6px] top-22 h-6 w-[2px] rounded-l bg-[#3E2333]" />
          <span className="pointer-events-none absolute -right-[6px] top-16 h-9 w-[2px] rounded-r bg-[#3E2333]" />

          {/* Dynamic Island */}
          <div className="mx-auto mb-1.5 mt-0.5 flex h-3.5 w-16 items-center justify-end rounded-full bg-black px-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1E3A5F]" />
          </div>

          <div className="overflow-hidden rounded-[22px] bg-[#FFFAF9] p-2.5 text-[#3E2333]">
            <div className="flex items-center justify-between border-b t-border pb-1.5">
              <span className="font-editorial text-[11px] font-bold text-[#3E2333]">
                Web Katalog
              </span>
              <span className="rounded-full border border-[#99E2D8] bg-[#E6F7F5] px-1.5 py-0.5 text-[8px] font-bold text-[#0E8A7C]">
                Mobile
              </span>
            </div>

            <div className="mt-2 rounded-xl bg-gradient-to-br from-[#0E8A7C] via-[#1B9E94] to-[#56A8F5] p-2.5 text-white shadow-xs">
              <span className="block text-[8px] uppercase tracking-wider text-white/90">
                150+ Project
              </span>
              <span className="mt-0.5 block font-editorial text-xs font-bold leading-tight">
                Data &amp; Website Usaha
              </span>
            </div>

            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between rounded-lg border t-border bg-white p-1.5">
                <div className="min-w-0">
                  <span className="block truncate text-[9px] font-bold text-[#3E2333]">
                    Rekap Kas Excel
                  </span>
                  <span className="block text-[8px] font-semibold t-accent-text">Rp 25.000</span>
                </div>
                <span className="rounded-full t-primary-bg px-2 py-0.5 text-[8px] font-semibold text-white">
                  Buy Now
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border t-border bg-white p-1.5">
                <div className="min-w-0">
                  <span className="block truncate text-[9px] font-bold text-[#3E2333]">
                    Website Usaha
                  </span>
                  <span className="block text-[8px] font-semibold text-[#0E8A7C]">Custom Web</span>
                </div>
                <span className="rounded-full border border-[#99E2D8] bg-[#E6F7F5] px-2 py-0.5 text-[8px] font-semibold text-[#0E8A7C]">
                  Lihat
                </span>
              </div>
            </div>

            <div className="mx-auto mt-2.5 h-1 w-14 rounded-full bg-[#3E2333]/20" />
          </div>
        </div>
      </div>
    </div>
  );
};
