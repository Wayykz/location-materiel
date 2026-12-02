import { z } from 'zod';
import { db, transaction } from '../db/index.js';
import { isAdmin } from '../middlewares/auth.js';
import {
  BLOCKING_STATUSES,
  CONDITIONS,
  RESERVATION_FROM,
  RESERVATION_SELECT,
  RESERVATION_STATUSES,
  addUsageLog,
  findReservation,
  formatReservation,
  getAccessibleReservation,
  setReservationStatus,
} from '../services/reservations.service.js';
import { countDays, isValidDate, today } from '../utils/dates.js';
import { conflict, notFound } from '../utils/httpError.js';
import { likePattern, listQuerySchema, orderClause, paginate } from '../utils/listQuery.js';

const MAX_DURATION_DAYS = 30;
const SORT = {
  startDate: 'r.start_date',
  createdAt: 'r.created_at',
  status: 'r.status',
  totalPrice: 'r.total_price',
};
const BLOCKING_SQL = BLOCKING_STATUSES.map((status) => `'${status}'`).join(', ');

const dateField = z
  .string()
  .refine(isValidDate, 'Date invalide (format attendu : AAAA-MM-JJ)');

// user_id n'est pas dans le schéma : il est toujours pris dans le jeton
export const createReservationSchema = z
  .object({
    equipmentId: z.coerce.number().int().positive(),
    startDate: dateField,
    endDate: dateField,
    userComment: z.string().trim().max(500).default(''),
  })
  .superRefine((data, ctx) => {
    if (!isValidDate(data.startDate) || !isValidDate(data.endDate)) return;
    if (data.startDate < today()) {
      ctx.addIssue({ code: 'custom', path: ['startDate'], message: 'La date de début est déjà passée' });
    }
    if (data.endDate < data.startDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'La date de fin doit suivre la date de début' });
    } else if (countDays(data.startDate, data.endDate) > MAX_DURATION_DAYS) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: `Durée maximale : ${MAX_DURATION_DAYS} jours` });
    }
  });

export const listReservationsQuery = listQuerySchema(Object.keys(SORT), {
  status: z.enum(RESERVATION_STATUSES).optional(),
  equipmentId: z.coerce.number().int().positive().optional(),
  userId: z.coerce.number().int().positive().optional(),
});

export const decisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  adminComment: z.string().trim().max(500).optional(),
});

export const checkoutSchema = z.object({
  condition: z.enum(CONDITIONS).default('GOOD'),
  note: z.string().trim().max(500).default(''),
});

export const returnSchema = z.object({
  condition: z.enum(CONDITIONS),
  note: z.string().trim().max(500).default(''),
});

function assertStatus(reservation, allowed, message) {
  if (!allowed.includes(reservation.status)) throw conflict(message);
}

export function listReservations(req, res) {
  const query = req.valid.query;
  const admin = isAdmin(req);
  const conditions = [];
  const params = [];

  if (admin) {
    if (query.userId) {
      conditions.push('r.user_id = ?');
      params.push(query.userId);
    }
  } else {
    // Un utilisateur ne voit que ses réservations, quel que soit le filtre envoyé
    conditions.push('r.user_id = ?');
    params.push(req.user.id);
  }

  if (query.status) {
    conditions.push('r.status = ?');
    params.push(query.status);
  }
  if (query.equipmentId) {
    conditions.push('r.equipment_id = ?');
    params.push(query.equipmentId);
  }
  if (query.search) {
    const pattern = likePattern(query.search);
    const searchable = ["e.name LIKE ? ESCAPE '\\'"];
    if (admin) searchable.push("u.email LIKE ? ESCAPE '\\'", "u.last_name LIKE ? ESCAPE '\\'");
    conditions.push(`(${searchable.join(' OR ')})`);
    params.push(...searchable.map(() => pattern));
  }

  const { rows, meta } = paginate({
    select: RESERVATION_SELECT,
    from: RESERVATION_FROM,
    conditions,
    params,
    orderBy: orderClause(query, SORT, 'r.created_at DESC', 'r.id DESC'),
    page: query.page,
    limit: query.limit,
  });
  res.json({ data: rows.map(formatReservation), meta });
}

export function getReservation(req, res) {
  res.json(formatReservation(getAccessibleReservation(req, req.valid.params.id)));
}

export function createReservation(req, res) {
  const { equipmentId, startDate, endDate, userComment } = req.valid.body;

  const id = transaction(() => {
    const equipment = db.prepare('SELECT * FROM equipments WHERE id = ?').get(equipmentId);
    if (!equipment || equipment.status === 'RETIRED') throw notFound('Matériel introuvable');
    if (equipment.status !== 'AVAILABLE') {
      throw conflict('Ce matériel est en maintenance et ne peut pas être réservé pour le moment');
    }

    const overlap = db
      .prepare(
        `SELECT 1 FROM reservations
         WHERE equipment_id = ? AND status IN (${BLOCKING_SQL})
           AND start_date <= ? AND end_date >= ?`,
      )
      .get(equipmentId, endDate, startDate);
    if (overlap) throw conflict('Ce matériel est déjà réservé sur tout ou partie de cette période');

    const totalPrice = Math.round(countDays(startDate, endDate) * equipment.daily_price * 100) / 100;
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO reservations (user_id, equipment_id, start_date, end_date, total_price, user_comment)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(req.user.id, equipmentId, startDate, endDate, totalPrice, userComment);
    return lastInsertRowid;
  });

  res.status(201).json(formatReservation(findReservation(id)));
}

/** Annulation par le propriétaire (ou un admin) tant que le matériel n'est pas remis. */
export function cancelReservation(req, res) {
  const reservation = getAccessibleReservation(req, req.valid.params.id);
  assertStatus(
    reservation,
    ['PENDING', 'APPROVED'],
    'Seule une réservation en attente ou validée peut être annulée',
  );
  setReservationStatus(reservation.id, 'CANCELLED');
  res.json(formatReservation(findReservation(reservation.id)));
}

export function decideReservation(req, res) {
  const reservation = getAccessibleReservation(req, req.valid.params.id);
  const { status, adminComment } = req.valid.body;

  assertStatus(reservation, ['PENDING'], 'Cette réservation a déjà été traitée');
  if (status === 'APPROVED' && reservation.equipment_status !== 'AVAILABLE') {
    throw conflict('Le matériel n’est pas disponible (maintenance ou retiré)');
  }

  setReservationStatus(reservation.id, status, adminComment);
  res.json(formatReservation(findReservation(reservation.id)));
}

/** Remise du matériel à l'emprunteur. */
export function checkoutReservation(req, res) {
  const reservation = getAccessibleReservation(req, req.valid.params.id);
  const { condition, note } = req.valid.body;

  assertStatus(reservation, ['APPROVED'], 'Seule une réservation validée peut être remise');
  if (reservation.start_date > today()) {
    throw conflict('Le matériel ne peut pas être remis avant la date de début');
  }
  if (reservation.equipment_status !== 'AVAILABLE') {
    throw conflict('Le matériel n’est pas disponible (maintenance ou retiré)');
  }

  transaction(() => {
    setReservationStatus(reservation.id, 'IN_PROGRESS');
    addUsageLog({
      equipmentId: reservation.equipment_id,
      reservationId: reservation.id,
      authorId: req.user.id,
      type: 'CHECKOUT',
      condition,
      note,
    });
  });
  res.json(formatReservation(findReservation(reservation.id)));
}

/** Retour du matériel : un matériel rendu endommagé passe automatiquement en maintenance. */
export function returnReservation(req, res) {
  const reservation = getAccessibleReservation(req, req.valid.params.id);
  const { condition, note } = req.valid.body;

  assertStatus(reservation, ['IN_PROGRESS'], 'Seul un matériel en cours de location peut être rendu');

  transaction(() => {
    setReservationStatus(reservation.id, 'RETURNED');
    addUsageLog({
      equipmentId: reservation.equipment_id,
      reservationId: reservation.id,
      authorId: req.user.id,
      type: 'RETURN',
      condition,
      note,
    });
    if (condition === 'DAMAGED') {
      db.prepare(
        "UPDATE equipments SET status = 'MAINTENANCE', updated_at = datetime('now') WHERE id = ?",
      ).run(reservation.equipment_id);
    }
  });
  res.json(formatReservation(findReservation(reservation.id)));
}
