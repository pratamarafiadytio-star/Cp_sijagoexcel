import React from 'react';

interface ExcelLoversLogoProps {
  className?: string;
}

export const ExcelLoversLogo: React.FC<ExcelLoversLogoProps> = ({ className = 'h-7' }) => {
  return (
    <img
      src="/excel-lovers-logo.png"
      alt="Excel Lovers"
      draggable={false}
      className={`inline-block w-auto shrink-0 select-none object-contain ${className}`}
    />
  );
};
