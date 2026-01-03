import type { Request, Response, NextFunction } from 'express';
import createError from 'http-errors';
import {
  createOperationPlan,
  deleteOperationPlan,
  generateOperationPlans,
  getOperationPlan,
  queryOperationPlans,
  updateOperationPlan,
  updateOperationTask
} from '../services/operationPlanService.js';

function getUserContext(req: Request) {
  // Try explicit headers first
  const headerId = (req.headers['x-user-id'] as string | undefined) || '';
  const headerName = (req.headers['x-user-name'] as string | undefined) || '';

  // Try to decode JWT without verification (for convenience only)
  let jwtSub = '';
  let jwtName = '';
  const auth = req.headers.authorization || '';
  const parts = auth.split(' ');
  if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
    const token = parts[1];
    const segments = token.split('.');
    if (segments.length >= 2) {
      try {
        const json = Buffer.from(segments[1], 'base64').toString('utf8');
        const payload = JSON.parse(json);
        jwtSub = payload.sub || payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || '';
        jwtName = payload.name || payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || jwtSub;
      } catch {
        // ignore decode errors, fall back to headers
      }
    }
  }

  const userId = headerId || jwtSub || 'anonymous';
  const userName = headerName || jwtName || userId;
  return { userId: String(userId), userName: String(userName) };
}

export async function generate(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, userName } = getUserContext(req);
    const plans = await generateOperationPlans({
      ...req.body,
      requestedByUserId: String(userId),
      requestedByName: String(userName)
    });
    res.json(plans);
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, userName } = getUserContext(req);
    const plan = await createOperationPlan({
      ...req.body,
      createdByUserId: req.body.createdByUserId || String(userId),
      createdByName: req.body.createdByName || String(userName)
    });
    res.status(201).json(plan);
  } catch (err) {
    next(err);
  }
}

export async function query(req: Request, res: Response, next: NextFunction) {
  try {
    const plans = await queryOperationPlans({
      targetDate: req.query.targetDate as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      vvnId: req.query.vvnId as string | undefined,
      vesselId: req.query.vesselId as string | undefined,
      status: req.query.status as string | undefined,
      sortBy: req.query.sortBy as 'targetDate' | 'createdAt' | 'status' | 'algorithm' | undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
    });
    res.json(plans);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const plan = await getOperationPlan(req.params.id);
    if (!plan) return next(createError(404, 'Not found'));
    res.json(plan);
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const userCtx = getUserContext(req);
    const payload = {
      ...req.body,
      updatedByUserId: req.body.updatedByUserId || userCtx.userId,
      updatedByEmail: req.body.updatedByEmail || userCtx.userName
    };

    const result = await updateOperationPlan(req.params.id, payload);

    // If conflicts were detected, return 409 Conflict
    if (result.conflicts.length > 0) {
      return res.status(409).json({
        error: 'Resource conflicts detected',
        conflicts: result.conflicts
      });
    }

    if (!result.plan) return next(createError(404, 'Not found'));
    res.json(result.plan);
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const userCtx = getUserContext(req);
    const payload = {
      ...req.body,
      taskId: req.params.taskId,
      updatedByUserId: req.body.updatedByUserId || userCtx.userId,
      updatedByEmail: req.body.updatedByEmail || userCtx.userName
    };

    const result = await updateOperationTask(req.params.id, payload);

    // If conflicts were detected, return 409 Conflict
    if (result.conflicts.length > 0) {
      return res.status(409).json({
        error: 'Resource conflicts detected',
        conflicts: result.conflicts
      });
    }

    if (!result.plan) return next(createError(404, 'Plan or task not found'));
    res.json(result.plan);
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await deleteOperationPlan(req.params.id);
    if (!ok) return next(createError(404, 'Not found'));
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
