import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

/** Toutes les catégories, sous forme d'options pour les listes déroulantes. */
export function useCategoryOptions(refreshKey) {
  const [options, setOptions] = useState([]);

  useEffect(() => {
    api('/categories', { params: { limit: 100, sort: 'name' } })
      .then((result) => setOptions(result.data.map((c) => ({ value: String(c.id), label: c.name }))))
      .catch(() => setOptions([]));
  }, [refreshKey]);

  return options;
}
