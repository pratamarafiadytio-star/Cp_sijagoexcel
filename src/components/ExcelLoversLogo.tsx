import React from 'react';
import { publicAssetUrl } from '../services/siteApi';

interface ExcelLoversLogoProps {
  className?: string;
}

export const ExcelLoversLogo: React.FC<ExcelLoversLogoProps> = ({ className = 'h-7' }) => {
  return (
    <img
      src={publicAssetUrl('/excel-lovers-logo.png')}
      alt="Excel Lovers"
      draggable={false}
      className={`inline-block w-auto shrink-0 select-none object-contain ${className}`}
    />
  );
};
