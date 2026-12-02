/*
 * Tableau générique.
 * columns : [{ key, label, sortable, sortKey, render: (row) => node, className }]
 * sort    : { key, order } — onSort(key, order) est appelé au clic sur un en-tête triable
 * actions : (row) => node — ajoute une colonne « Actions »
 */
export default function DataTable({
  columns,
  rows,
  loading = false,
  sort,
  onSort,
  actions,
  rowKey = (row) => row.id,
  emptyMessage = 'Aucun élément à afficher',
}) {
  const handleSort = (column) => {
    if (!column.sortable || !onSort) return;
    const key = column.sortKey ?? column.key;
    const order = sort?.key === key && sort.order === 'asc' ? 'desc' : 'asc';
    onSort(key, order);
  };

  const sortIndicator = (column) => {
    const key = column.sortKey ?? column.key;
    if (sort?.key !== key) return '↕';
    return sort.order === 'asc' ? '↑' : '↓';
  };

  const ariaSort = (column) => {
    const key = column.sortKey ?? column.key;
    if (!column.sortable || sort?.key !== key) return undefined;
    return sort.order === 'asc' ? 'ascending' : 'descending';
  };

  const colCount = columns.length + (actions ? 1 : 0);

  return (
    <div className={`table-wrapper${loading ? ' is-loading' : ''}`}>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className} aria-sort={ariaSort(column)}>
                {column.sortable && onSort ? (
                  <button type="button" className="th-sort" onClick={() => handleSort(column)}>
                    {column.label} <span className="sort-indicator">{sortIndicator(column)}</span>
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
            {actions && <th className="col-actions">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={colCount} className="table-empty">
                {loading ? 'Chargement…' : emptyMessage}
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} className={column.className} data-label={column.label}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
              {actions && (
                <td className="col-actions" data-label="Actions">
                  <div className="row-actions">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
