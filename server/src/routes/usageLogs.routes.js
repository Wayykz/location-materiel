import { Router } from 'express';
import {
  createMaintenanceLog,
  listUsageLogs,
  listUsageLogsQuery,
  maintenanceSchema,
} from '../controllers/usageLogs.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));
router.get('/', validate(listUsageLogsQuery, 'query'), listUsageLogs);
router.post('/', validate(maintenanceSchema), createMaintenanceLog);

export default router;
