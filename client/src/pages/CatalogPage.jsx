import { Link } from 'react-router-dom';
import EquipmentImage from '../components/EquipmentImage.jsx';
import { StatusBadge } from '../components/generic/Badge.jsx';
import Pagination from '../components/generic/Pagination.jsx';
import SearchBar from '../components/generic/SearchBar.jsx';
import Loader from '../components/Loader.jsx';
import { CATALOG_SORTS, EQUIPMENT_STATUSES } from '../constants/equipments.js';
import { useCategoryOptions } from '../hooks/useCategories.js';
import { usePaginatedList } from '../hooks/usePaginatedList.js';
import { formatPrice } from '../utils/format.js';

export default function CatalogPage() {
  const categories = useCategoryOptions();
  const list = usePaginatedList('/equipments', { initialQuery: { limit: 9, sort: 'name' } });
  const { query } = list;

  const handleSort = (value) => {
    const [sort, order] = value.split(':');
    list.setSort(sort, order);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Catalogue</h1>
          <p className="muted">Tout le matériel disponible à la location.</p>
        </div>
      </div>

      <div className="table-toolbar">
        <SearchBar value={query.search} onSearch={list.setSearch} placeholder="Rechercher du matériel…" />
        <select
          className="input input-filter"
          aria-label="Catégorie"
          value={query.categoryId ?? ''}
          onChange={(e) => list.setFilter('categoryId', e.target.value || undefined)}
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select
          className="input input-filter"
          aria-label="Disponibilité"
          value={query.status ?? ''}
          onChange={(e) => list.setFilter('status', e.target.value || undefined)}
        >
          <option value="">Tous les statuts</option>
          <option value="AVAILABLE">Disponible</option>
          <option value="MAINTENANCE">En maintenance</option>
        </select>
        <select
          className="input input-filter"
          aria-label="Tri"
          value={`${query.sort}:${query.order}`}
          onChange={(e) => handleSort(e.target.value)}
        >
          {CATALOG_SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {list.error && <div className="alert alert-error">{list.error}</div>}
      {list.loading && list.rows.length === 0 && <Loader />}
      {!list.loading && list.rows.length === 0 && <p className="muted">Aucun matériel ne correspond à votre recherche.</p>}

      <div className={`catalog-grid${list.loading ? ' is-loading' : ''}`}>
        {list.rows.map((item) => (
          <Link key={item.id} to={`/materiel/${item.id}`} className="card equipment-card">
            <EquipmentImage equipment={item} />
            <div className="equipment-card-body">
              <span className="muted small">{item.category.name}</span>
              <h2>{item.name}</h2>
              <div className="equipment-card-footer">
                <strong>{formatPrice(item.dailyPrice)} <span className="muted small">/ jour</span></strong>
                <StatusBadge value={item.status} map={EQUIPMENT_STATUSES} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <Pagination meta={list.meta} onPageChange={list.setPage} />
    </>
  );
}
