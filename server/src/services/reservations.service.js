import { db } from '../db/index.js';
import { isAdmin } from '../middlewares/auth.js';
import { notFound } from '../utils/httpError.js';

export const RESERVATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'IN_PROGRESS', 'RETURNED'];
// Statuts qui bloquent le matériel sur la période réservée
export const BLOCKING_STATUSES = ['PENDING', 'APPROVED', 'IN_PROGRESS'];
export const LOG_TYPES = ['CHECKOUT', 'RETURN', 'INCIDENT', 'MAINTENANCE'];
export const CONDITIONS = ['GOOD', 'WORN', 'DAMAGED'];

export const RESERVATION_SELECT = `r.*, e.name AS equipment_name, e.image_url AS equipment_image,
  e.status AS equipment_status, u.email AS user_email, u.first_name AS user_first_name,
  u.last_name AS user_last_name`;
export const RESERVATION_FROM = `FROM reservations r
  JOIN equipments e ON e.id = r.equipment_id
  JOIN users u ON u.id = r.user_id`;

export function findReservation(id) {
  return db.prepare(`SELECT ${RESERVATION_SELECT} ${RESERVATION_FROM} WHERE r.id = ?`).get(id);
}

/**
 * Renvoie la réservation si l'utilisateur y a droit (propriétaire ou admin).
 * Sinon 404 et non 403 : on ne révèle pas l'existence des réservations des autres.
 */
export function getAccessibleReservation(req, id) {
  const row = findReservation(id);
  if (!row || (!isAdmin(req) && row.user_id !== req.user.id)) {
    throw notFound('Réservation introuvable');
  }
  return row;
}

export function formatReservation(row) {
  return {
    id: row.id,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    totalPrice: row.total_price,
    userComment: row.user_comment,
    adminComment: row.admin_comment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    equipment: {
      id: row.equipment_id,
      name: row.equipment_name,
      imageUrl: row.equipment_image,
      status: row.equipment_status,
    },
    user: {
      id: row.user_id,
      email: row.user_email,
      firstName: row.user_first_name,
      lastName: row.user_last_name,
    },
  };
}

export function setReservationStatus(id, status, adminComment) {
  db.prepare(
    `UPDATE reservations
     SET status = ?, admin_comment = COALESCE(?, admin_comment), updated_at = datetime('now')
     WHERE id = ?`,
  ).run(status, adminComment ?? null, id);
}

export function addUsageLog({ equipmentId, reservationId = null, authorId, type, condition = null, note = '' }) {
  db.prepare(
    `INSERT INTO usage_logs (equipment_id, reservation_id, author_id, type, item_condition, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(equipmentId, reservationId, authorId, type, condition, note);
}
