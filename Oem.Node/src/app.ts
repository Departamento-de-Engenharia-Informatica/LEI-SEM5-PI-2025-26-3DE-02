import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import pinoHttp from 'pino-http';
import operationPlanRoutes from './routes/operationPlans.js';
import vesselVisitExecutionRoutes from './routes/vesselVisitExecutions.js';
import incidentRoutes from './routes/incidents.js';
import incidentTypeRoutes from './routes/incidentTypes.js';
import complementaryTaskRoutes from './routes/complementaryTasks.js';
import complementaryTaskCategoryRoutes from './routes/complementaryTaskCategories.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { logger } from './config/logger.js';

export function createApp() {
  const app = express();

  app.use(pinoHttp({ logger }));
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan('dev'));

  app.use('/api/operationplans', operationPlanRoutes);
  app.use('/api/vessel-visit-executions', vesselVisitExecutionRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/incident-types', incidentTypeRoutes);
  app.use('/api/complementary-tasks', complementaryTaskRoutes);
  app.use('/api/complementary-task-categories', complementaryTaskCategoryRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
