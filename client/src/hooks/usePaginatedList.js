import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

/**
 * Gère l'état d'une liste paginée côté API (page, recherche, tri, filtres)
 * et recharge les données à chaque changement.
 */
export function usePaginatedList(endpoint, { initialQuery = {}, refreshKey } = {}) {
  const [query, setQuery] = useState(() => ({
    page: 1,
    limit: 10,
    search: '',
    order: 'asc',
    ...initialQuery,
  }));
  const [state, setState] = useState({ rows: [], meta: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState((current) => ({ ...current, loading: true, error: null }));

    api(endpoint, { params: query })
      .then((result) => {
        if (!cancelled) setState({ rows: result.data, meta: result.meta, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled) setState((current) => ({ ...current, loading: false, error: err.message }));
      });

    return () => {
      cancelled = true;
    };
  }, [endpoint, query, refreshKey]);

  const update = useCallback((patch, resetPage = true) => {
    setQuery((current) => ({ ...current, ...patch, ...(resetPage && { page: 1 }) }));
  }, []);

  return {
    ...state,
    query,
    setPage: useCallback((page) => update({ page }, false), [update]),
    setSearch: useCallback((search) => update({ search }), [update]),
    setSort: useCallback((sort, order) => update({ sort, order }), [update]),
    setFilter: useCallback((name, value) => update({ [name]: value }), [update]),
  };
}
