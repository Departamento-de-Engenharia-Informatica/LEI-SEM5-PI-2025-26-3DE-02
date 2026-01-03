import type { Request, Response, NextFunction } from 'express';
import createError from 'http-errors';
import {
    createVesselVisitExecution,
    getVesselVisitExecution,
    getVesselVisitExecutionWithMetrics,
    queryVesselVisitExecutions,
    updateVesselVisitExecution,
    deleteVesselVisitExecution,
    fetchApprovedVvns,
    fetchVvnById
} from '../services/vesselVisitExecutionService.js';

/**
 * Extract user context from request headers or JWT
 */
function getUserContext(req: Request) {
    // Try explicit headers first
    const headerId = (req.headers['x-user-id'] as string | undefined) || '';
    const headerName = (req.headers['x-user-name'] as string | undefined) || '';

    // Try to decode JWT without verification (for convenience only)
    let jwtSub = '';
    let jwtName = '';
    let jwtEmail = '';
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
                jwtEmail = payload.email || payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || '';
                jwtName = payload.name || payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || '';
            } catch {
                // ignore decode errors, fall back to headers
            }
        }
    }

    const userId = headerId || jwtSub || 'anonymous';
    // Use name if available, otherwise email (more readable than UUID), otherwise userId
    const userName = headerName || jwtName || jwtEmail || userId;
    return { userId: String(userId), userName: String(userName) };
}


/**
 * Create a new VVE
 * POST /api/vessel-visit-executions
 */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const { userId, userName } = getUserContext(req);
        const authHeader = req.headers.authorization;

        // Validate that VVN exists and is approved
        const vvnId = req.body.vvnId;
        if (!vvnId) {
            return next(createError(400, 'vvnId is required'));
        }

        const vvn = await fetchVvnById(vvnId, authHeader);
        if (!vvn) {
            return next(createError(404, `VVN ${vvnId} not found`));
        }
        if (vvn.status !== 'Approved') {
            return next(createError(400, `VVN ${vvnId} is not approved (status: ${vvn.status})`));
        }

        const vve = await createVesselVisitExecution({
            vvnId: vvn.id,
            vesselIdentifier: req.body.vesselIdentifier || vvn.imoNumber,
            actualArrivalTime: req.body.actualArrivalTime || new Date().toISOString(),
            notes: req.body.notes,
            createdByUserId: String(userId),
            createdByName: String(userName),
            // Cache VVN data for metrics calculation
            estimatedArrival: vvn.estimatedArrival,
            estimatedDeparture: vvn.estimatedDeparture,
            assignedDockId: vvn.assignedDockId
        });

        res.status(201).json(vve);
    } catch (err) {
        next(err);
    }
}

/**
 * Query VVEs
 * GET /api/vessel-visit-executions
 */
export async function query(req: Request, res: Response, next: NextFunction) {
    try {
        const vves = await queryVesselVisitExecutions({
            status: req.query.status as string | undefined,
            vvnId: req.query.vvnId ? Number(req.query.vvnId) : undefined,
            vesselIdentifier: req.query.vesselIdentifier as string | undefined,
            fromDate: req.query.fromDate as string | undefined,
            toDate: req.query.toDate as string | undefined
        });
        res.json(vves);
    } catch (err) {
        next(err);
    }
}

/**
 * Get VVE by ID
 * GET /api/vessel-visit-executions/:id
 */
export async function getById(req: Request, res: Response, next: NextFunction) {
    try {
        const vve = await getVesselVisitExecutionWithMetrics(req.params.id);
        if (!vve) return next(createError(404, 'VVE not found'));
        res.json(vve);
    } catch (err) {
        next(err);
    }
}

/**
 * Update VVE
 * PUT /api/vessel-visit-executions/:id
 * US 4.1.8: Extract user info from token for audit logging
 */
export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        // Extract user info from decoded token (if available)
        const tokenData = (req as any).tokenData;
        const payload = {
            ...req.body,
            userId: tokenData?.email || 'anonymous',
            userName: tokenData?.name || tokenData?.email || 'Anonymous User'
        };

        const vve = await updateVesselVisitExecution(req.params.id, payload);
        if (!vve) return next(createError(404, 'VVE not found'));
        res.json(vve);
    } catch (err) {
        next(err);
    }
}

/**
 * Delete VVE
 * DELETE /api/vessel-visit-executions/:id
 */
export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const ok = await deleteVesselVisitExecution(req.params.id);
        if (!ok) return next(createError(404, 'VVE not found'));
        res.status(204).send();
    } catch (err) {
        next(err);
    }
}

/**
 * Get approved VVNs available for VVE creation
 * GET /api/vessel-visit-executions/available-vvns
 */
export async function getAvailableVvns(req: Request, res: Response, next: NextFunction) {
    try {
        const authHeader = req.headers.authorization;
        const vvns = await fetchApprovedVvns(authHeader);
        res.json(vvns);
    } catch (err) {
        next(err);
    }
}
