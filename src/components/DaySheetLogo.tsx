import React from 'react';

interface DaySheetLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const DaySheetLogo: React.FC<DaySheetLogoProps> = ({ size = 'md', className = '' }) => {
  const heightClass = size === 'sm' ? 'h-5' : size === 'lg' ? 'h-8' : 'h-6';

  return (
    <img
      src="/daysheet-logo.png"
      alt="Daysheet.id"
      title="Daysheet.id"
      draggable={false}
      className={`inline-block w-auto shrink-0 select-none object-contain ${heightClass} ${className}`}
    />
  );
};
