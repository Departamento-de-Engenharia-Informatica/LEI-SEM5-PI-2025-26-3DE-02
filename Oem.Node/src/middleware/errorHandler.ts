import type { Request, Response, NextFunction } from 'express';
import createError from 'http-errors';
import { logger } from '../config/logger.js';

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(createError(404, 'Not found'));
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = err.status || 500;
  const message = err.message || 'Unexpected error';
  logger.error({ err }, 'API error');
  res.status(status).json({ error: message });
}
