import { Router } from 'express';
import {
  categorySchema,
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  listCategoriesQuery,
  updateCategory,
} from '../controllers/categories.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { idParam, validate } from '../middlewares/validate.js';

const router = Router();
const adminOnly = [authenticate, requireRole('ADMIN')];

// Lecture publique
router.get('/', validate(listCategoriesQuery, 'query'), listCategories);
router.get('/:id', validate(idParam, 'params'), getCategory);

// Écriture réservée aux admins
router.post('/', ...adminOnly, validate(categorySchema), createCategory);
router.put('/:id', ...adminOnly, validate(idParam, 'params'), validate(categorySchema), updateCategory);
router.delete('/:id', ...adminOnly, validate(idParam, 'params'), deleteCategory);

export default router;
