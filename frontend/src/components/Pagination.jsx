import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, totalElements, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return totalElements > 0 ? (
      <div className="pagination">
        <span className="text-sm text-muted">Showing {totalElements} record{totalElements === 1 ? '' : 's'}</span>
      </div>
    ) : null;
  }

  return (
    <div className="pagination">
      <span className="text-sm text-muted">
        Page <strong>{page + 1}</strong> of <strong>{totalPages}</strong> ({totalElements} total)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} /> Prev
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
