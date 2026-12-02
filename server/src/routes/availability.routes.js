import { Router } from 'express';
import { getAvailability } from '../controllers/usageLogs.controller.js';
import { optionalAuth } from '../middlewares/auth.js';
import { idParam, validate } from '../middlewares/validate.js';

const router = Router();

// GET /api/equipments/:id/availability (public)
router.get('/:id/availability', optionalAuth, validate(idParam, 'params'), getAvailability);

export default router;
