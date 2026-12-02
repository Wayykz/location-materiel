/** Pastille colorée. tone : gray | blue | green | orange | red | purple */
export default function Badge({ tone = 'gray', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/** Affiche une valeur à partir d'un dictionnaire { VALEUR: { label, tone } }. */
export function StatusBadge({ value, map }) {
  const entry = map[value] ?? { label: value, tone: 'gray' };
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}
