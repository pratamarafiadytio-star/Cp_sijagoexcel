import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationControlsProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
}

export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize: number,
): {
  safePage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  pageItems: T[];
} {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(Math.max(1, requestedPage), totalPages);
  const startIndex = (safePage - 1) * safeSize;
  const endIndex = Math.min(startIndex + safeSize, items.length);
  return {
    safePage,
    totalPages,
    startIndex,
    endIndex,
    pageItems: items.slice(startIndex, endIndex),
  };
}

function buildPageSlots(currentPage: number, totalPages: number): Array<number | 'dots'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'dots'> = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);
  if (left > 2) pages.push('dots');
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < totalPages - 1) pages.push('dots');
  pages.push(totalPages);
  return pages;
}

/**
 * Reusable themed pagination bar for storefront catalog and admin product tables.
 */
export const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalItems,
  pageSize,
  itemLabel = 'item',
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  if (totalPages <= 1 || totalItems === 0) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);
  const slots = buildPageSlots(safePage, totalPages);

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t t-border pt-4 sm:flex-row">
      <p className="text-xs opacity-75">
        Menampilkan <span className="font-bold t-text">{start}–{end}</span> dari{' '}
        <span className="font-bold t-text">{totalItems}</span> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex h-8 items-center gap-1 rounded-full border t-border t-surface px-3 text-xs font-semibold t-text transition hover:t-soft disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        {slots.map((slot, index) =>
          slot === 'dots' ? (
            <span key={`dots-${index}`} className="px-1.5 text-xs opacity-50">
              ...
            </span>
          ) : (
            <button
              key={slot}
              type="button"
              onClick={() => onPageChange(slot)}
              aria-current={slot === safePage ? 'page' : undefined}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2.5 text-xs font-bold transition ${
                slot === safePage
                  ? 't-primary-bg text-white shadow-xs'
                  : 'border t-border t-surface t-text hover:t-soft'
              }`}
            >
              {slot}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex h-8 items-center gap-1 rounded-full border t-border t-surface px-3 text-xs font-semibold t-text transition hover:t-soft disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Halaman berikutnya"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
