export const ROLES = {
  USER: { label: 'Utilisateur', tone: 'blue' },
  ADMIN: { label: 'Administrateur', tone: 'purple' },
};

export const toOptions = (map) =>
  Object.entries(map).map(([value, { label }]) => ({ value, label }));
