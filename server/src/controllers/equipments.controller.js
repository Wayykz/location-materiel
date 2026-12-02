import { z } from 'zod';
import { db } from '../db/index.js';
import { isAdmin } from '../middlewares/auth.js';
import { conflict, fieldError, notFound } from '../utils/httpError.js';
import { likePattern, listQuerySchema, orderClause, paginate } from '../utils/listQuery.js';
import { isForeignKeyError, isUniqueError } from '../utils/sqliteErrors.js';

export const EQUIPMENT_STATUSES = ['AVAILABLE', 'MAINTENANCE', 'RETIRED'];

const SORT = { name: 'e.name', dailyPrice: 'e.daily_price', status: 'e.status', createdAt: 'e.created_at' };
const SELECT = 'e.*, c.name AS category_name';
const FROM = 'FROM equipments e JOIN categories c ON c.id = e.category_id';

// Correspondance champ API -> colonne SQL (liste blanche pour les mises à jour)
const COLUMNS = {
  name: 'name',
  description: 'description',
  serialNumber: 'serial_number',
  dailyPrice: 'daily_price',
  status: 'status',
  imageUrl: 'image_url',
  categoryId: 'category_id',
};

// http(s) uniquement : pas de "javascript:" ou "data:" injecté dans une balise <img>
const httpUrl = z
  .string()
  .trim()
  .url()
  .max(500)
  .refine((value) => /^https?:\/\//i.test(value), 'L’URL doit commencer par http:// ou https://');

export const equipmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).default(''),
  serialNumber: z.string().trim().min(3).max(50),
  dailyPrice: z.coerce.number().min(0).max(10000),
  status: z.enum(EQUIPMENT_STATUSES).default('AVAILABLE'),
  imageUrl: z.preprocess((value) => (value === '' ? null : value), httpUrl.nullable().optional()),
  categoryId: z.coerce.number().int().positive(),
});

export const equipmentUpdateSchema = equipmentSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Aucune modification fournie',
  });

export const listEquipmentsQuery = listQuerySchema(Object.keys(SORT), {
  categoryId: z.coerce.number().int().positive().optional(),
  status: z.enum(EQUIPMENT_STATUSES).optional(),
});

/** Le numéro de série est une donnée interne : visible uniquement par un admin. */
export function formatEquipment(row, withInternalFields = false) {
  const item = {
    id: row.id,
    name: row.name,
    description: row.description,
    dailyPrice: row.daily_price,
    status: row.status,
    imageUrl: row.image_url,
    category: { id: row.category_id, name: row.category_name },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (withInternalFields) item.serialNumber = row.serial_number;
  return item;
}

function findEquipment(id) {
  return db.prepare(`SELECT ${SELECT} ${FROM} WHERE e.id = ?`).get(id);
}

function assertCategoryExists(categoryId) {
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(categoryId)) {
    throw fieldError('categoryId', 'Catégorie inexistante');
  }
}

function save(sql, params) {
  try {
    return db.prepare(sql).run(...params);
  } catch (err) {
    if (isUniqueError(err)) throw conflict('Ce numéro de série est déjà utilisé');
    throw err;
  }
}

export function listEquipments(req, res) {
  const query = req.valid.query;
  const admin = isAdmin(req);
  const conditions = [];
  const params = [];

  // Le matériel retiré du catalogue n'est visible que par les admins
  if (!admin) conditions.push("e.status != 'RETIRED'");

  if (query.search) {
    const pattern = likePattern(query.search);
    const searchable = ["e.name LIKE ? ESCAPE '\\'", "e.description LIKE ? ESCAPE '\\'"];
    if (admin) searchable.push("e.serial_number LIKE ? ESCAPE '\\'");
    conditions.push(`(${searchable.join(' OR ')})`);
    params.push(...searchable.map(() => pattern));
  }
  if (query.categoryId) {
    conditions.push('e.category_id = ?');
    params.push(query.categoryId);
  }
  if (query.status) {
    conditions.push('e.status = ?');
    params.push(query.status);
  }

  const { rows, meta } = paginate({
    select: SELECT,
    from: FROM,
    conditions,
    params,
    orderBy: orderClause(query, SORT, 'e.name ASC', 'e.id'),
    page: query.page,
    limit: query.limit,
  });
  res.json({ data: rows.map((row) => formatEquipment(row, admin)), meta });
}

export function getEquipment(req, res) {
  const row = findEquipment(req.valid.params.id);
  const admin = isAdmin(req);
  if (!row || (row.status === 'RETIRED' && !admin)) throw notFound('Matériel introuvable');
  res.json(formatEquipment(row, admin));
}

export function createEquipment(req, res) {
  const data = req.valid.body;
  assertCategoryExists(data.categoryId);

  const { lastInsertRowid } = save(
    `INSERT INTO equipments (name, description, serial_number, daily_price, status, image_url, category_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.description,
      data.serialNumber,
      data.dailyPrice,
      data.status,
      data.imageUrl ?? null,
      data.categoryId,
    ],
  );
  res.status(201).json(formatEquipment(findEquipment(lastInsertRowid), true));
}

export function updateEquipment(req, res) {
  const { id } = req.valid.params;
  const data = req.valid.body;

  if (!findEquipment(id)) throw notFound('Matériel introuvable');
  if (data.categoryId !== undefined) assertCategoryExists(data.categoryId);

  const fields = Object.keys(COLUMNS).filter((key) => data[key] !== undefined);
  const assignments = fields.map((key) => `${COLUMNS[key]} = ?`);
  save(
    `UPDATE equipments SET ${assignments.join(', ')}, updated_at = datetime('now') WHERE id = ?`,
    [...fields.map((key) => data[key]), id],
  );
  res.json(formatEquipment(findEquipment(id), true));
}

export function deleteEquipment(req, res) {
  const { id } = req.valid.params;
  if (!findEquipment(id)) throw notFound('Matériel introuvable');

  try {
    db.prepare('DELETE FROM equipments WHERE id = ?').run(id);
  } catch (err) {
    if (isForeignKeyError(err)) {
      throw conflict(
        'Ce matériel possède un historique de réservations : passez-le plutôt au statut « Retiré »',
      );
    }
    throw err;
  }
  res.status(204).end();
}
