export const EQUIPMENT_STATUSES = {
  AVAILABLE: { label: 'Disponible', tone: 'green' },
  MAINTENANCE: { label: 'En maintenance', tone: 'orange' },
  RETIRED: { label: 'Retiré', tone: 'gray' },
};

export const CATALOG_SORTS = [
  { value: 'name:asc', label: 'Nom (A → Z)' },
  { value: 'dailyPrice:asc', label: 'Prix croissant' },
  { value: 'dailyPrice:desc', label: 'Prix décroissant' },
  { value: 'createdAt:desc', label: 'Nouveautés' },
];
