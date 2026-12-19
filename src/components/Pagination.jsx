import { ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';

export function Pagination({
  page,
  totalPages,
  count,
  pageSize,
  hasNext,
  hasPrevious,
  onPageChange,
}) {
  if (count === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(count, page * pageSize);

  return (
    <div className="pagination">
      <div className="pagination-info">
        Показано <strong>{from}–{to}</strong> из <strong>{count}</strong>
      </div>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!hasPrevious || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon />
          Назад
        </button>
        <span className="pagination-page">
          Стр. {page} / {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!hasNext || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Вперёд
          <ChevronRightIcon />
        </button>
      </div>
    </div>
  );
}
