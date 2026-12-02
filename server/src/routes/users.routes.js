import { Router } from 'express';
import {
  deleteUser,
  getUser,
  listUsers,
  listUsersQuery,
  updateMe,
  updateMeSchema,
  updateRole,
  updateRoleSchema,
} from '../controllers/users.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { idParam, validate } from '../middlewares/validate.js';

const router = Router();

// Accessible à tout utilisateur connecté, uniquement sur son propre compte
router.patch('/me', authenticate, validate(updateMeSchema), updateMe);

// Tout le reste est réservé aux administrateurs
router.use(authenticate, requireRole('ADMIN'));
router.get('/', validate(listUsersQuery, 'query'), listUsers);
router.get('/:id', validate(idParam, 'params'), getUser);
router.patch('/:id/role', validate(idParam, 'params'), validate(updateRoleSchema), updateRole);
router.delete('/:id', validate(idParam, 'params'), deleteUser);

export default router;
