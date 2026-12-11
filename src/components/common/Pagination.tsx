import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize = 10,
}) => {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems || currentPage * pageSize);

  return (
    <div className="flex items-center justify-between px-3 py-3 bg-white border-t border-borderSubtle text-xs text-slateText-muted">
      <div>
        {totalItems !== undefined ? (
          <span>
            Showing <strong className="font-semibold text-slateText-main">{startItem}</strong> to{' '}
            <strong className="font-semibold text-slateText-main">{endItem}</strong> of{' '}
            <strong className="font-semibold text-slateText-main">{totalItems}</strong> records
          </span>
        ) : (
          <span>
            Page <strong className="font-semibold text-slateText-main">{currentPage}</strong> of{' '}
            <strong className="font-semibold text-slateText-main">{totalPages}</strong>
          </span>
        )}
      </div>
      <div className="flex items-center space-x-1">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="p-1 rounded-control border border-borderSubtle bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-2 text-xs font-medium text-slateText-main">{currentPage}</span>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="p-1 rounded-control border border-borderSubtle bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
