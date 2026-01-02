import axios from 'axios';
import createError from 'http-errors';
import { VesselVisitExecutionModel, getNextVveId, VveStatus } from '../models/VesselVisitExecution.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
/**
 * Create a new Vessel Visit Execution
 */
export async function createVesselVisitExecution(payload) {
    // Check if VVE already exists for this VVN
    const existing = await VesselVisitExecutionModel.findOne({ vvnId: payload.vvnId });
    if (existing) {
        throw createError(409, `VVE already exists for VVN ${payload.vvnId}`);
    }
    const id = await getNextVveId();
    const doc = await VesselVisitExecutionModel.create({
        id,
        vvnId: payload.vvnId,
        vesselIdentifier: payload.vesselIdentifier,
        actualArrivalTime: new Date(payload.actualArrivalTime),
        status: VveStatus.InProgress,
        createdByUserId: payload.createdByUserId,
        createdByName: payload.createdByName,
        notes: payload.notes ?? ''
    });
    logger.info({ vveId: id, vvnId: payload.vvnId }, 'Created VVE');
    return doc.toObject();
}
/**
 * Get a VVE by ID
 */
export async function getVesselVisitExecution(id) {
    return VesselVisitExecutionModel.findOne({ id }).lean();
}
/**
 * Query VVEs with optional filters
 */
export async function queryVesselVisitExecutions(query) {
    const filter = {};
    if (query.status) {
        filter.status = query.status;
    }
    if (query.vvnId) {
        filter.vvnId = query.vvnId;
    }
    if (query.fromDate || query.toDate) {
        filter.actualArrivalTime = {};
        if (query.fromDate) {
            filter.actualArrivalTime.$gte = new Date(query.fromDate);
        }
        if (query.toDate) {
            filter.actualArrivalTime.$lte = new Date(query.toDate);
        }
    }
    return VesselVisitExecutionModel.find(filter).sort({ createdAt: -1 }).lean();
}
/**
 * Update a VVE
 */
export async function updateVesselVisitExecution(id, payload) {
    const vve = await VesselVisitExecutionModel.findOne({ id });
    if (!vve)
        return null;
    if (payload.status !== undefined) {
        vve.status = payload.status;
    }
    if (payload.notes !== undefined) {
        vve.notes = payload.notes;
    }
    if (payload.actualArrivalTime !== undefined) {
        vve.actualArrivalTime = new Date(payload.actualArrivalTime);
    }
    await vve.save();
    logger.info({ vveId: id }, 'Updated VVE');
    return vve.toObject();
}
/**
 * Delete a VVE
 */
export async function deleteVesselVisitExecution(id) {
    const res = await VesselVisitExecutionModel.deleteOne({ id });
    return res.deletedCount === 1;
}
/**
 * Fetch approved VVNs from Backend API
 * These are VVNs that can have VVEs created for them
 */
export async function fetchApprovedVvns(authHeader) {
    try {
        const url = `${env.backendApiUrl}/vessel-visits`;
        const headers = {};
        if (authHeader) {
            headers['Authorization'] = authHeader;
        }
        const response = await axios.get(url, {
            params: { status: 'Approved' },
            headers
        });
        // Filter out VVNs that already have a VVE
        const existingVveVvnIds = await VesselVisitExecutionModel.distinct('vvnId');
        const available = response.data.filter(vvn => !existingVveVvnIds.includes(vvn.id));
        return available;
    }
    catch (err) {
        logger.error({ err }, 'Failed to fetch approved VVNs from Backend');
        if (err.response?.status === 401) {
            throw createError(401, 'Unauthorized to fetch VVNs');
        }
        throw createError(502, 'Failed to communicate with Backend API');
    }
}
/**
 * Get a specific VVN by ID from Backend API
 */
export async function fetchVvnById(vvnId, authHeader) {
    try {
        const url = `${env.backendApiUrl}/vessel-visits/${vvnId}`;
        const headers = {};
        if (authHeader) {
            headers['Authorization'] = authHeader;
        }
        const response = await axios.get(url, { headers });
        return response.data;
    }
    catch (err) {
        if (err.response?.status === 404) {
            return null;
        }
        logger.error({ err, vvnId }, 'Failed to fetch VVN from Backend');
        throw createError(502, 'Failed to communicate with Backend API');
    }
}
