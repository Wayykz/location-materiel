import { z } from 'zod';
import { db } from '../db/index.js';
import { conflict, notFound } from '../utils/httpError.js';
import { likePattern, listQuerySchema, orderClause, paginate } from '../utils/listQuery.js';
import { isUniqueError } from '../utils/sqliteErrors.js';

const SORT = { name: 'c.name', equipmentCount: 'equipment_count', createdAt: 'c.created_at' };
const SELECT = `c.*, (SELECT COUNT(*) FROM equipments e
                  WHERE e.category_id = c.id AND e.status != 'RETIRED') AS equipment_count`;

export const listCategoriesQuery = listQuerySchema(Object.keys(SORT));

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(500).default(''),
});

function formatCategory(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    equipmentCount: row.equipment_count,
    createdAt: row.created_at,
  };
}

function findCategory(id) {
  const row = db.prepare(`SELECT ${SELECT} FROM categories c WHERE c.id = ?`).get(id);
  if (!row) throw notFound('Catégorie introuvable');
  return row;
}

function save(sql, params) {
  try {
    return db.prepare(sql).run(...params);
  } catch (err) {
    if (isUniqueError(err)) throw conflict('Une catégorie porte déjà ce nom');
    throw err;
  }
}

export function listCategories(req, res) {
  const query = req.valid.query;
  const conditions = [];
  const params = [];

  if (query.search) {
    conditions.push("c.name LIKE ? ESCAPE '\\'");
    params.push(likePattern(query.search));
  }

  const { rows, meta } = paginate({
    select: SELECT,
    from: 'FROM categories c',
    conditions,
    params,
    orderBy: orderClause(query, SORT, 'c.name ASC', 'c.id'),
    page: query.page,
    limit: query.limit,
  });
  res.json({ data: rows.map(formatCategory), meta });
}

export function getCategory(req, res) {
  res.json(formatCategory(findCategory(req.valid.params.id)));
}

export function createCategory(req, res) {
  const { name, description } = req.valid.body;
  const { lastInsertRowid } = save('INSERT INTO categories (name, description) VALUES (?, ?)', [
    name,
    description,
  ]);
  res.status(201).json(formatCategory(findCategory(lastInsertRowid)));
}

export function updateCategory(req, res) {
  const { id } = req.valid.params;
  const { name, description } = req.valid.body;
  findCategory(id);
  save('UPDATE categories SET name = ?, description = ? WHERE id = ?', [name, description, id]);
  res.json(formatCategory(findCategory(id)));
}

export function deleteCategory(req, res) {
  const { id } = req.valid.params;
  findCategory(id);

  const { count } = db
    .prepare('SELECT COUNT(*) AS count FROM equipments WHERE category_id = ?')
    .get(id);
  if (count > 0) {
    throw conflict('Impossible de supprimer une catégorie qui contient du matériel');
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.status(204).end();
}
