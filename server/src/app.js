import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import './utils/zodFr.js';
import { config } from './config.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import availabilityRoutes from './routes/availability.routes.js';
import categoriesRoutes from './routes/categories.routes.js';
import equipmentsRoutes from './routes/equipments.routes.js';
import reservationsRoutes from './routes/reservations.routes.js';
import usageLogsRoutes from './routes/usageLogs.routes.js';
import usersRoutes from './routes/users.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.clientUrl }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/equipments', equipmentsRoutes);
  app.use('/api/equipments', availabilityRoutes);
  app.use('/api/reservations', reservationsRoutes);
  app.use('/api/usage-logs', usageLogsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
