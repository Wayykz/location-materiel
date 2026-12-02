function pageNumbers(current, total) {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);

  // Insère des « … » entre les numéros non consécutifs
  return sorted.flatMap((page, index) =>
    index > 0 && page - sorted[index - 1] > 1 ? ['…', page] : [page],
  );
}

/** meta : { page, totalPages, total } tel que renvoyé par l'API */
export default function Pagination({ meta, onPageChange }) {
  if (!meta) return null;
  const { page, totalPages, total } = meta;

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="pagination-info">
        {total} résultat{total > 1 ? 's' : ''}
      </span>
      {totalPages > 1 && (
        <div className="pagination-pages">
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            ‹ Précédent
          </button>
          {pageNumbers(page, totalPages).map((item, index) =>
            item === '…' ? (
              <span key={`gap-${index}`} className="pagination-gap">…</span>
            ) : (
              <button
                key={item}
                type="button"
                className={`btn btn-sm ${item === page ? 'btn-primary' : 'btn-ghost'}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Suivant ›
          </button>
        </div>
      )}
    </nav>
  );
}
