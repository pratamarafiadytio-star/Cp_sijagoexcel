import React from 'react';
import { publicAssetUrl } from '../services/siteApi';
import { SITE_BRAND } from '../config/siteConfig';

interface DaySheetLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const DaySheetLogo: React.FC<DaySheetLogoProps> = ({ size = 'md', className = '' }) => {
  const heightClass = size === 'sm' ? 'h-5' : size === 'lg' ? 'h-8' : 'h-6';

  return (
    <img
      src={publicAssetUrl(SITE_BRAND.partnerLogoPath)}
      alt={SITE_BRAND.partnerName}
      title={SITE_BRAND.partnerName}
      draggable={false}
      className={`inline-block w-auto shrink-0 select-none object-contain ${heightClass} ${className}`}
    />
  );
};
