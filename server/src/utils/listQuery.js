import { z } from 'zod';
import { db } from '../db/index.js';

/** Schéma commun des paramètres de liste : pagination, recherche et tri. */
export function listQuerySchema(sortKeys, filters = {}) {
  return z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    sort: z.enum(sortKeys).optional(),
    order: z.enum(['asc', 'desc']).default('asc'),
    ...filters,
  });
}

/** Échappe les caractères spéciaux de LIKE (à utiliser avec ESCAPE '\'). */
export function likePattern(text) {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/**
 * Construit le ORDER BY à partir d'une liste blanche de colonnes :
 * la valeur envoyée par le client n'est jamais injectée directement.
 */
export function orderClause(query, columns, fallback, tiebreak) {
  const main = query.sort
    ? `${columns[query.sort]} ${query.order === 'desc' ? 'DESC' : 'ASC'}`
    : fallback;
  return `${main}, ${tiebreak}`;
}

export function paginate({ select, from, conditions = [], params = [], orderBy, page, limit }) {
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { total } = db.prepare(`SELECT COUNT(*) AS total ${from} ${where}`).get(...params);
  const rows = db
    .prepare(`SELECT ${select} ${from} ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit);

  return {
    rows,
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}
