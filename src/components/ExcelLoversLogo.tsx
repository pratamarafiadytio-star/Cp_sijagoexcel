import React from 'react';
import { publicAssetUrl } from '../services/siteApi';
import { SITE_BRAND } from '../config/siteConfig';

interface ExcelLoversLogoProps {
  className?: string;
  shimmer?: boolean;
  luxury?: boolean;
}

export const ExcelLoversLogo: React.FC<ExcelLoversLogoProps> = ({
  className = 'h-7',
  shimmer = true,
  luxury = false,
}) => {
  const src = publicAssetUrl(SITE_BRAND.logoPath);

  if (!shimmer) {
    return (
      <img
        src={src}
        alt={SITE_BRAND.name}
        draggable={false}
        className={`inline-block w-auto shrink-0 select-none object-contain ${className}`}
      />
    );
  }

  return (
    <span className="logo-shimmer-shell relative inline-flex shrink-0 items-center overflow-hidden">
      <img
        src={src}
        alt={SITE_BRAND.name}
        draggable={false}
        className={`relative block w-auto shrink-0 select-none object-contain ${className}`}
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
