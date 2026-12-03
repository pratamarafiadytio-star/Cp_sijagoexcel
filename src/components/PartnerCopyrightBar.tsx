import React from 'react';
import { SITE_BRAND } from '../config/siteConfig';
import { DaySheetLogo } from './DaySheetLogo';

interface PartnerCopyrightBarProps {
  className?: string;
}

/**
 * Clean centered partner copyright strip anchored in its own non-overlapping footer slot
 * so scrollable page/panel content always stays cleanly above it.
 */
export const PartnerCopyrightBar: React.FC<PartnerCopyrightBarProps> = ({ className = '' }) => {
  const currentYear = new Date().getFullYear();

  return (
    <div
      className={`shrink-0 border-t t-border t-bg/95 px-4 py-2.5 sm:py-3 ${className}`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border t-border t-surface px-4 py-1.5 text-xs t-text shadow-2xs">
          <a
            href={SITE_BRAND.partnerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center transition-opacity hover:opacity-80"
            title={`Kunjungi ${SITE_BRAND.partnerName}`}
          >
            <DaySheetLogo size="sm" />
          </a>
          <span className="h-4 w-px bg-[var(--theme-border)]" aria-hidden="true" />
          <p className="text-center text-[11.5px] opacity-80">
            &copy; {currentYear}{' '}
            <a
              href={SITE_BRAND.partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold t-text hover:underline"
            >
              daysheet.id
            </a>{' '}
            &bull; All rights reserved
          </p>
        </div>
      </div>
    </div>
  );
};
