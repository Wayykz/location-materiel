import { Router } from 'express';
import {
  createEquipment,
  deleteEquipment,
  equipmentSchema,
  equipmentUpdateSchema,
  getEquipment,
  listEquipments,
  listEquipmentsQuery,
  updateEquipment,
} from '../controllers/equipments.controller.js';
import { authenticate, optionalAuth, requireRole } from '../middlewares/auth.js';
import { idParam, validate } from '../middlewares/validate.js';

const router = Router();
const adminOnly = [authenticate, requireRole('ADMIN')];

// Catalogue public (un admin connecté voit en plus le matériel retiré et les n° de série)
router.get('/', optionalAuth, validate(listEquipmentsQuery, 'query'), listEquipments);
router.get('/:id', optionalAuth, validate(idParam, 'params'), getEquipment);

router.post('/', ...adminOnly, validate(equipmentSchema), createEquipment);
router.patch('/:id', ...adminOnly, validate(idParam, 'params'), validate(equipmentUpdateSchema), updateEquipment);
router.delete('/:id', ...adminOnly, validate(idParam, 'params'), deleteEquipment);

export default router;
