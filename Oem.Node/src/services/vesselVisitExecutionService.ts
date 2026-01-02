import axios from 'axios';
import createError from 'http-errors';
import {
    VesselVisitExecutionModel,
    getNextVveId,
    VveStatus,
    type VesselVisitExecutionDoc
} from '../models/VesselVisitExecution.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Request payload for creating a VVE
 */
export type CreateVveRequest = {
    vvnId: number;
    vesselIdentifier: string;
    actualArrivalTime: string; // ISO datetime
    notes?: string;
    createdByUserId: string;
    createdByName: string;
};

/**
 * Request payload for updating a VVE
 */
export type UpdateVveRequest = {
    status?: string;
    notes?: string;
    actualArrivalTime?: string;
};

/**
 * Query parameters for VVE listing
 */
export type VveQuery = {
    status?: string;
    vvnId?: number;
    fromDate?: string;
    toDate?: string;
};

/**
 * VVN DTO from Backend API (subset of fields we need)
 */
export type VvnDto = {
    id: number;
    imoNumber: string;
    estimatedArrival: string;
    estimatedDeparture: string;
    status: string;
    operationalStatus?: string;
    assignedDockId?: number;
};

/**
 * Create a new Vessel Visit Execution
 */
export async function createVesselVisitExecution(payload: CreateVveRequest): Promise<any> {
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
export async function getVesselVisitExecution(id: string): Promise<any | null> {
    return VesselVisitExecutionModel.findOne({ id }).lean();
}

/**
 * Query VVEs with optional filters
 */
export async function queryVesselVisitExecutions(query: VveQuery): Promise<any[]> {
    const filter: Record<string, unknown> = {};

    if (query.status) {
        filter.status = query.status;
    }

    if (query.vvnId) {
        filter.vvnId = query.vvnId;
    }

    if (query.fromDate || query.toDate) {
        filter.actualArrivalTime = {};
        if (query.fromDate) {
            (filter.actualArrivalTime as any).$gte = new Date(query.fromDate);
        }
        if (query.toDate) {
            (filter.actualArrivalTime as any).$lte = new Date(query.toDate);
        }
    }

    return VesselVisitExecutionModel.find(filter).sort({ createdAt: -1 }).lean();
}

/**
 * Update a VVE
 */
export async function updateVesselVisitExecution(
    id: string,
    payload: UpdateVveRequest
): Promise<any | null> {
    const vve = await VesselVisitExecutionModel.findOne({ id });
    if (!vve) return null;

    if (payload.status !== undefined) {
        vve.status = payload.status as any;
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
export async function deleteVesselVisitExecution(id: string): Promise<boolean> {
    const res = await VesselVisitExecutionModel.deleteOne({ id });
    return res.deletedCount === 1;
}

/**
 * Fetch approved VVNs from Backend API
 * These are VVNs that can have VVEs created for them
 */
export async function fetchApprovedVvns(authHeader?: string): Promise<VvnDto[]> {
    try {
        const url = `${env.backendApiUrl}/vessel-visits`;
        const headers: Record<string, string> = {};

        if (authHeader) {
            headers['Authorization'] = authHeader;
        }

        const response = await axios.get<VvnDto[]>(url, {
            params: { status: 'Approved' },
            headers
        });

        // Filter out VVNs that already have a VVE
        const existingVveVvnIds = await VesselVisitExecutionModel.distinct('vvnId');
        const available = response.data.filter(vvn => !existingVveVvnIds.includes(vvn.id));

        return available;
    } catch (err: any) {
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
export async function fetchVvnById(vvnId: number, authHeader?: string): Promise<VvnDto | null> {
    try {
        const url = `${env.backendApiUrl}/vessel-visits/${vvnId}`;
        const headers: Record<string, string> = {};

        if (authHeader) {
            headers['Authorization'] = authHeader;
        }

        const response = await axios.get<VvnDto>(url, { headers });
        return response.data;
    } catch (err: any) {
        if (err.response?.status === 404) {
            return null;
        }
        logger.error({ err, vvnId }, 'Failed to fetch VVN from Backend');
        throw createError(502, 'Failed to communicate with Backend API');
    }
}
