import { z } from 'zod';
import { db, transaction } from '../db/index.js';
import { isAdmin } from '../middlewares/auth.js';
import {
  BLOCKING_STATUSES,
  CONDITIONS,
  LOG_TYPES,
  addUsageLog,
  getAccessibleReservation,
} from '../services/reservations.service.js';
import { today } from '../utils/dates.js';
import { conflict, fieldError, notFound } from '../utils/httpError.js';
import { likePattern, listQuerySchema, orderClause, paginate } from '../utils/listQuery.js';

const SORT = { createdAt: 'l.created_at', type: 'l.type' };
const SELECT = `l.*, e.name AS equipment_name, u.first_name AS author_first_name,
  u.last_name AS author_last_name`;
const FROM = `FROM usage_logs l
  JOIN equipments e ON e.id = l.equipment_id
  LEFT JOIN users u ON u.id = l.author_id`;

export const listUsageLogsQuery = listQuerySchema(Object.keys(SORT), {
  type: z.enum(LOG_TYPES).optional(),
  equipmentId: z.coerce.number().int().positive().optional(),
  reservationId: z.coerce.number().int().positive().optional(),
});

export const incidentSchema = z.object({
  note: z.string().trim().min(5).max(500),
  condition: z.enum(CONDITIONS).optional(),
});

export const maintenanceSchema = z.object({
  equipmentId: z.coerce.number().int().positive(),
  note: z.string().trim().min(3).max(500),
  condition: z.enum(CONDITIONS).optional(),
  equipmentStatus: z.enum(['AVAILABLE', 'MAINTENANCE']).optional(),
});

/** L'auteur (membre de l'équipe) n'est affiché qu'aux admins. */
function formatLog(row, admin) {
  const log = {
    id: row.id,
    type: row.type,
    condition: row.item_condition,
    note: row.note,
    createdAt: row.created_at,
    reservationId: row.reservation_id,
    equipment: { id: row.equipment_id, name: row.equipment_name },
  };
  if (admin) {
    log.author = row.author_id
      ? { id: row.author_id, name: `${row.author_first_name} ${row.author_last_name}` }
      : null;
  }
  return log;
}

function findLogs(reservationId) {
  return db
    .prepare(`SELECT ${SELECT} ${FROM} WHERE l.reservation_id = ? ORDER BY l.created_at, l.id`)
    .all(reservationId);
}

export function listReservationLogs(req, res) {
  const reservation = getAccessibleReservation(req, req.valid.params.id);
  const admin = isAdmin(req);
  res.json({ data: findLogs(reservation.id).map((row) => formatLog(row, admin)) });
}

/** Signalement d'un problème par l'emprunteur pendant la location. */
export function reportIncident(req, res) {
  const reservation = getAccessibleReservation(req, req.valid.params.id);
  if (reservation.status !== 'IN_PROGRESS') {
    throw conflict('Un incident ne peut être signalé que pendant la location');
  }

  const { note, condition } = req.valid.body;
  addUsageLog({
    equipmentId: reservation.equipment_id,
    reservationId: reservation.id,
    authorId: req.user.id,
    type: 'INCIDENT',
    condition,
    note,
  });
  res.status(201).json({ data: findLogs(reservation.id).map((row) => formatLog(row, isAdmin(req))) });
}

export function listUsageLogs(req, res) {
  const query = req.valid.query;
  const conditions = [];
  const params = [];

  for (const [key, column] of [
    ['type', 'l.type'],
    ['equipmentId', 'l.equipment_id'],
    ['reservationId', 'l.reservation_id'],
  ]) {
    if (query[key]) {
      conditions.push(`${column} = ?`);
      params.push(query[key]);
    }
  }
  if (query.search) {
    const pattern = likePattern(query.search);
    conditions.push("(l.note LIKE ? ESCAPE '\\' OR e.name LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern);
  }

  const { rows, meta } = paginate({
    select: SELECT,
    from: FROM,
    conditions,
    params,
    orderBy: orderClause(query, SORT, 'l.created_at DESC', 'l.id DESC'),
    page: query.page,
    limit: query.limit,
  });
  res.json({ data: rows.map((row) => formatLog(row, true)), meta });
}

/** Opération de maintenance (hors réservation), avec changement de statut optionnel. */
export function createMaintenanceLog(req, res) {
  const { equipmentId, note, condition, equipmentStatus } = req.valid.body;

  const equipment = db.prepare('SELECT * FROM equipments WHERE id = ?').get(equipmentId);
  if (!equipment) throw fieldError('equipmentId', 'Matériel inexistant');
  if (equipment.status === 'RETIRED' && equipmentStatus) {
    throw conflict('Ce matériel est retiré du parc');
  }
  if (equipmentStatus === 'MAINTENANCE') {
    const rented = db
      .prepare("SELECT 1 FROM reservations WHERE equipment_id = ? AND status = 'IN_PROGRESS'")
      .get(equipmentId);
    if (rented) throw conflict('Ce matériel est actuellement en location');
  }

  transaction(() => {
    addUsageLog({ equipmentId, authorId: req.user.id, type: 'MAINTENANCE', condition, note });
    if (equipmentStatus) {
      db.prepare("UPDATE equipments SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
        equipmentStatus,
        equipmentId,
      );
    }
  });

  const row = db
    .prepare(`SELECT ${SELECT} ${FROM} WHERE l.equipment_id = ? ORDER BY l.id DESC LIMIT 1`)
    .get(equipmentId);
  res.status(201).json(formatLog(row, true));
}

/** Périodes déjà prises (publiques) : aucune information sur les emprunteurs. */
export function getAvailability(req, res) {
  const { id } = req.valid.params;
  const equipment = db.prepare('SELECT id, status FROM equipments WHERE id = ?').get(id);
  if (!equipment || (equipment.status === 'RETIRED' && !isAdmin(req))) {
    throw notFound('Matériel introuvable');
  }

  const blocking = BLOCKING_STATUSES.map((status) => `'${status}'`).join(', ');
  const periods = db
    .prepare(
      `SELECT start_date, end_date FROM reservations
       WHERE equipment_id = ? AND status IN (${blocking}) AND end_date >= ?
       ORDER BY start_date`,
    )
    .all(id, today());

  res.json({
    equipmentId: equipment.id,
    reservable: equipment.status === 'AVAILABLE',
    bookedPeriods: periods.map((p) => ({ startDate: p.start_date, endDate: p.end_date })),
  });
}
