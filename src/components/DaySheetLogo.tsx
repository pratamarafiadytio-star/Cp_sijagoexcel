import React from 'react';
import { publicAssetUrl } from '../services/siteApi';
import { SITE_BRAND } from '../config/siteConfig';

interface DaySheetLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  shimmer?: boolean;
  luxury?: boolean;
}

export const DaySheetLogo: React.FC<DaySheetLogoProps> = ({
  size = 'md',
  className = '',
  shimmer = true,
  luxury = false,
}) => {
  const heightClass = size === 'sm' ? 'h-5' : size === 'lg' ? 'h-8' : 'h-6';
  const src = publicAssetUrl(SITE_BRAND.partnerLogoPath);

  if (!shimmer) {
    return (
      <img
        src={src}
        alt={SITE_BRAND.partnerName}
        title={SITE_BRAND.partnerName}
        draggable={false}
        className={`inline-block w-auto shrink-0 select-none object-contain ${heightClass} ${className}`}
      />
    );
  }

  return (
    <span className="logo-shimmer-shell relative inline-flex shrink-0 items-center overflow-hidden">
      <img
        src={src}
        alt={SITE_BRAND.partnerName}
        title={SITE_BRAND.partnerName}
        draggable={false}
        className={`relative block w-auto shrink-0 select-none object-contain ${heightClass} ${className}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          luxury ? 'logo-shimmer-overlay-luxury' : 'logo-shimmer-overlay'
        }`}
        style={{
          WebkitMaskImage: `url("${src}")`,
          maskImage: `url("${src}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
      />
    </span>
  );
};
