import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';

const Pagination = ({ page, totalPages, totalElements, pageSize, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;

  const start = page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, totalElements ?? (page + 1) * pageSize);

  return (
    <div className="ef-pagination">
      <span>
        {totalElements !== undefined
          ? `Affichage ${start}–${end} sur ${totalElements} résultat(s)`
          : `Page ${page + 1} sur ${totalPages}`}
      </span>
      <div className="ef-pagination-controls">
        <Button
          variant="secondary"
          size="sm"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          icon={ChevronLeft}
        >
          Précédent
        </Button>
        <span style={{ padding: '0 8px', fontWeight: 500, color: 'var(--color-text)' }}>
          {page + 1} / {totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          Suivant
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
