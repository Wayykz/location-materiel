// Les dates de réservation sont stockées au format AAAA-MM-JJ (comparables en texte)

const pad = (value) => String(value).padStart(2, '0');

function parts(dateString) {
  return dateString.split('-').map(Number);
}

export function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const today = () => toDateString(new Date());

export function addDays(dateString, days) {
  const [y, m, d] = parts(dateString);
  return toDateString(new Date(y, m - 1, d + days));
}

export function isValidDate(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const [y, m, d] = parts(dateString);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Nombre de jours facturés, bornes incluses (du 10 au 12 = 3 jours). */
export function countDays(start, end) {
  const [a, b] = [start, end].map((value) => {
    const [y, m, d] = parts(value);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86_400_000) + 1;
}
