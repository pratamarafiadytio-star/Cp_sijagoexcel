import React from 'react';
import { ExcelLoversLogo } from './ExcelLoversLogo';

interface BrandLockupProps {
  size?: 'sm' | 'md';
  shimmer?: boolean;
  className?: string;
}

/**
 * Unified Excel Lovers logo + gleaming Sijagoexcel editorial wordmark lockup.
 */
export const BrandLockup: React.FC<BrandLockupProps> = ({
  size = 'md',
  shimmer = true,
  className = '',
}) => {
  const logoHeight = size === 'sm' ? 'h-5 sm:h-6' : 'h-6 sm:h-7';
  const dividerHeight = size === 'sm' ? 'h-4' : 'h-5';
  const wordmarkSize = size === 'sm' ? 'text-sm sm:text-[15px]' : 'text-[15px] sm:text-lg';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 select-none ${className}`}>
      <ExcelLoversLogo className={logoHeight} shimmer={shimmer} />
      <span
        className={`${dividerHeight} w-px shrink-0 bg-gradient-to-b from-transparent via-[var(--theme-border)] to-transparent`}
        aria-hidden="true"
      />
      <span className="inline-flex items-baseline gap-0.5 min-w-0">
        <span
          className={`font-editorial font-extrabold tracking-tight whitespace-nowrap t-primary-text ${wordmarkSize}`}
        >
          Sijagoexcel
        </span>
      </span>
    </div>
  );
};
