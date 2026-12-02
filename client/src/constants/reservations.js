export const RESERVATION_STATUSES = {
  PENDING: { label: 'En attente', tone: 'orange' },
  APPROVED: { label: 'Validée', tone: 'blue' },
  IN_PROGRESS: { label: 'En cours', tone: 'purple' },
  RETURNED: { label: 'Terminée', tone: 'green' },
  REJECTED: { label: 'Refusée', tone: 'red' },
  CANCELLED: { label: 'Annulée', tone: 'gray' },
};

export const LOG_TYPES = {
  CHECKOUT: { label: 'Remise', tone: 'blue' },
  RETURN: { label: 'Retour', tone: 'green' },
  INCIDENT: { label: 'Incident', tone: 'red' },
  MAINTENANCE: { label: 'Maintenance', tone: 'orange' },
};

export const CONDITIONS = {
  GOOD: { label: 'Bon état', tone: 'green' },
  WORN: { label: 'Usé', tone: 'orange' },
  DAMAGED: { label: 'Endommagé', tone: 'red' },
};

export const CANCELLABLE = ['PENDING', 'APPROVED'];
