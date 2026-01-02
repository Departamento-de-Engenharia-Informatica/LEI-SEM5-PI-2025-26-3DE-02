import createError from 'http-errors';
import { createVesselVisitExecution, getVesselVisitExecution, queryVesselVisitExecutions, updateVesselVisitExecution, deleteVesselVisitExecution, fetchApprovedVvns, fetchVvnById } from '../services/vesselVisitExecutionService.js';
/**
 * Extract user context from request headers or JWT
 */
function getUserContext(req) {
    // Try explicit headers first
    const headerId = req.headers['x-user-id'] || '';
    const headerName = req.headers['x-user-name'] || '';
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
            }
            catch {
                // ignore decode errors, fall back to headers
            }
        }
    }
    const userId = headerId || jwtSub || 'anonymous';
    const userName = headerName || jwtName || userId;
    return { userId: String(userId), userName: String(userName) };
}
/**
 * Create a new VVE
 * POST /api/vessel-visit-executions
 */
export async function create(req, res, next) {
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
            createdByName: String(userName)
        });
        res.status(201).json(vve);
    }
    catch (err) {
        next(err);
    }
}
/**
 * Query VVEs
 * GET /api/vessel-visit-executions
 */
export async function query(req, res, next) {
    try {
        const vves = await queryVesselVisitExecutions({
            status: req.query.status,
            vvnId: req.query.vvnId ? Number(req.query.vvnId) : undefined,
            fromDate: req.query.fromDate,
            toDate: req.query.toDate
        });
        res.json(vves);
    }
    catch (err) {
        next(err);
    }
}
/**
 * Get VVE by ID
 * GET /api/vessel-visit-executions/:id
 */
export async function getById(req, res, next) {
    try {
        const vve = await getVesselVisitExecution(req.params.id);
        if (!vve)
            return next(createError(404, 'VVE not found'));
        res.json(vve);
    }
    catch (err) {
        next(err);
    }
}
/**
 * Update VVE
 * PUT /api/vessel-visit-executions/:id
 */
export async function update(req, res, next) {
    try {
        const vve = await updateVesselVisitExecution(req.params.id, req.body);
        if (!vve)
            return next(createError(404, 'VVE not found'));
        res.json(vve);
    }
    catch (err) {
        next(err);
    }
}
/**
 * Delete VVE
 * DELETE /api/vessel-visit-executions/:id
 */
export async function remove(req, res, next) {
    try {
        const ok = await deleteVesselVisitExecution(req.params.id);
        if (!ok)
            return next(createError(404, 'VVE not found'));
        res.status(204).send();
    }
    catch (err) {
        next(err);
    }
}
/**
 * Get approved VVNs available for VVE creation
 * GET /api/vessel-visit-executions/available-vvns
 */
export async function getAvailableVvns(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        const vvns = await fetchApprovedVvns(authHeader);
        res.json(vvns);
    }
    catch (err) {
        next(err);
    }
}
