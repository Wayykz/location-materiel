const dateFormatter = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const priceFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/** Accepte "AAAA-MM-JJ" (date locale) ou "AAAA-MM-JJ HH:MM:SS" (UTC, format SQLite). */
function parseDate(value) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(`${value.replace(' ', 'T')}Z`);
}

export const formatDate = (value) => (value ? dateFormatter.format(parseDate(value)) : '—');
export const formatDateTime = (value) => (value ? dateTimeFormatter.format(parseDate(value)) : '—');
export const formatPrice = (value) => priceFormatter.format(value ?? 0);

export function todayString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Nombre de jours, bornes incluses. */
export function countDays(start, end) {
  if (!start || !end || end < start) return 0;
  return Math.round((parseDate(end) - parseDate(start)) / 86_400_000) + 1;
}

export const fullName = (person) => (person ? `${person.firstName} ${person.lastName}` : '—');
