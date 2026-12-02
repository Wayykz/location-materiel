import { Router } from 'express';
import {
  cancelReservation,
  checkoutReservation,
  checkoutSchema,
  createReservation,
  createReservationSchema,
  decideReservation,
  decisionSchema,
  getReservation,
  listReservations,
  listReservationsQuery,
  returnReservation,
  returnSchema,
} from '../controllers/reservations.controller.js';
import { incidentSchema, listReservationLogs, reportIncident } from '../controllers/usageLogs.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { idParam, validate } from '../middlewares/validate.js';

const router = Router();
const withId = validate(idParam, 'params');
const adminOnly = requireRole('ADMIN');

router.use(authenticate);

// Utilisateur : uniquement ses réservations (contrôlé dans les contrôleurs)
router.get('/', validate(listReservationsQuery, 'query'), listReservations);
router.post('/', validate(createReservationSchema), createReservation);
router.get('/:id', withId, getReservation);
router.patch('/:id/cancel', withId, cancelReservation);
router.get('/:id/logs', withId, listReservationLogs);
router.post('/:id/incidents', withId, validate(incidentSchema), reportIncident);

// Opérations réservées aux admins
router.patch('/:id/status', adminOnly, withId, validate(decisionSchema), decideReservation);
router.post('/:id/checkout', adminOnly, withId, validate(checkoutSchema), checkoutReservation);
router.post('/:id/return', adminOnly, withId, validate(returnSchema), returnReservation);

export default router;
