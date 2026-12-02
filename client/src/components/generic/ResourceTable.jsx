import { usePaginatedList } from '../../hooks/usePaginatedList.js';
import DataTable from './DataTable.jsx';
import Pagination from './Pagination.jsx';
import SearchBar from './SearchBar.jsx';

/*
 * Liste complète branchée sur un endpoint paginé de l'API :
 * recherche + filtres + tableau triable + pagination.
 *
 * <ResourceTable
 *   endpoint="/users"
 *   columns={[...]}
 *   filters={[{ name: 'role', label: 'Rôle', options: [{ value: 'ADMIN', label: 'Admin' }] }]}
 *   actions={(row) => <button>…</button>}
 *   refreshKey={n}   // incrémenter pour recharger après une action
 * />
 */
export default function ResourceTable({
  endpoint,
  columns,
  filters = [],
  actions,
  toolbar,
  initialQuery,
  refreshKey,
  searchPlaceholder,
  emptyMessage,
}) {
  const list = usePaginatedList(endpoint, { initialQuery, refreshKey });

  return (
    <div className="resource-table">
      <div className="table-toolbar">
        <SearchBar value={list.query.search} onSearch={list.setSearch} placeholder={searchPlaceholder} />
        {filters.map((filter) => (
          <select
            key={filter.name}
            className="input input-filter"
            aria-label={filter.label}
            value={list.query[filter.name] ?? ''}
            onChange={(e) => list.setFilter(filter.name, e.target.value || undefined)}
          >
            <option value="">{filter.label} : tous</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ))}
        {toolbar && <div className="toolbar-extra">{toolbar}</div>}
      </div>

      {list.error && <div className="alert alert-error">{list.error}</div>}

      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        sort={{ key: list.query.sort, order: list.query.order }}
        onSort={list.setSort}
        actions={actions}
        emptyMessage={emptyMessage}
      />
      <Pagination meta={list.meta} onPageChange={list.setPage} />
    </div>
  );
}
