import React, { useEffect, useState } from 'react';
import { SITE_BRAND, STOREFRONT_CONFIG } from '../config/siteConfig';
import { ExcelLoversLogo } from './ExcelLoversLogo';
import { DaySheetLogo } from './DaySheetLogo';

interface SplashLoaderProps {
  onFadeOutStart?: () => void;
  onComplete?: () => void;
}

/**
 * Luxury branded splash loader with gleaming Excel Lovers logo shimmer and smooth fade-out transition.
 */
export const SplashLoader: React.FC<SplashLoaderProps> = ({ onFadeOutStart, onComplete }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const holdMs = prefersReduced ? 120 : STOREFRONT_CONFIG.splashHoldMs;
    const fadeMs = prefersReduced ? 150 : STOREFRONT_CONFIG.splashFadeOutMs;

    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
      onFadeOutStart?.();
    }, holdMs);

    const doneTimer = window.setTimeout(() => {
      onComplete?.();
    }, holdMs + fadeMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFadeOutStart, onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Memuat ${SITE_BRAND.name}`}
      className={`splash-overlay fixed inset-0 z-[100] flex flex-col items-center justify-center t-bg excel-grid-bg px-6 ${
        fadingOut ? 'splash-fade-out' : 'splash-visible'
      }`}
    >
      {/* Subtle Luxury Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--theme-accent) 28%, #fde68a 22%) 0%, transparent 72%)',
        }}
      />

      <div className="relative flex flex-col items-center">
        {/* Gleaming Logo Pedestal */}
        <div className="splash-logo-stage relative flex items-center justify-center rounded-3xl border t-border bg-white/95 px-8 py-6 shadow-[0_24px_60px_-20px_rgba(153,50,90,0.28)]">
          <span
            aria-hidden="true"
            className="sparkle-dot sparkle-dot-1 pointer-events-none absolute -top-1.5 right-6 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_12px_3px_rgba(251,191,36,0.75)]"
          />
          <span
            aria-hidden="true"
            className="sparkle-dot sparkle-dot-2 pointer-events-none absolute bottom-2 left-5 h-1.5 w-1.5 rounded-full bg-rose-300 shadow-[0_0_10px_2px_rgba(244,114,182,0.7)]"
          />
          <ExcelLoversLogo className="h-11 sm:h-14" shimmer luxury />
        </div>

        {/* Collab Subtitle */}
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold t-text opacity-75">
          <span>Collab with</span>
          <DaySheetLogo size="sm" />
        </div>

        {/* Silky Luxury Progress Bar */}
        <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full border t-border bg-white/80">
          <div className="splash-progress-bar h-full rounded-full t-gradient-btn" />
        </div>
      </div>
    </div>
  );
};
