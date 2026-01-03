import axios from 'axios';
import createError from 'http-errors';
import {
    VesselVisitExecutionModel,
    getNextVveId,
    VveStatus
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
    // Cached VVN data for metrics
    estimatedArrival?: string;
    estimatedDeparture?: string;
    assignedDockId?: number;
};

/**
 * Request payload for updating a VVE
 * US 4.1.8: Support for updating actual berth time and dock
 */
export type UpdateVveRequest = {
    status?: string;
    notes?: string;
    actualArrivalTime?: string;
    berthingTime?: string;
    unberthingTime?: string;
    actualDepartureTime?: string;
    actualUsedDockId?: number;  // US 4.1.8: Actual dock used
    // For audit trail
    userId?: string;
    userName?: string;
};

/**
 * Query parameters for VVE listing
 */
export type VveQuery = {
    status?: string;
    vvnId?: number;
    vesselIdentifier?: string;
    fromDate?: string;
    toDate?: string;
};

/**
 * Execution metrics calculated in real-time
 */
export type VveMetrics = {
    turnaroundTimeMinutes: number | null;
    arrivalDelayMinutes: number | null;
    departureDelayMinutes: number | null;
    waitingForBerthingMinutes: number | null;
    berthOccupancyMinutes: number | null;
};

/**
 * VVE with calculated metrics
 */
export type VveWithMetrics = {
    id: string;
    vvnId: number;
    vesselIdentifier: string;
    actualArrivalTime: string;
    berthingTime: string | null;
    unberthingTime: string | null;
    actualDepartureTime: string | null;
    estimatedArrival: string | null;
    estimatedDeparture: string | null;
    assignedDockId: number | null;
    status: string;
    createdByUserId: string;
    createdByName: string;
    createdAt: string;
    notes: string;
    metrics: VveMetrics;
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
        actualDepartureTime: null,
        // Cache VVN data for metrics
        estimatedArrival: payload.estimatedArrival ? new Date(payload.estimatedArrival) : null,
        estimatedDeparture: payload.estimatedDeparture ? new Date(payload.estimatedDeparture) : null,
        assignedDockId: payload.assignedDockId ?? null,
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
 * Calculate metrics for a VVE
 */
function calculateMetrics(vve: any): VveMetrics {
    const metrics: VveMetrics = {
        turnaroundTimeMinutes: null,
        arrivalDelayMinutes: null,
        departureDelayMinutes: null,
        waitingForBerthingMinutes: null,
        berthOccupancyMinutes: null
    };

    const actualArrival = vve.actualArrivalTime ? new Date(vve.actualArrivalTime).getTime() : null;
    const berthingTime = vve.berthingTime ? new Date(vve.berthingTime).getTime() : null;
    const unberthingTime = vve.unberthingTime ? new Date(vve.unberthingTime).getTime() : null;
    const actualDeparture = vve.actualDepartureTime ? new Date(vve.actualDepartureTime).getTime() : null;
    const estimatedArrival = vve.estimatedArrival ? new Date(vve.estimatedArrival).getTime() : null;
    const estimatedDeparture = vve.estimatedDeparture ? new Date(vve.estimatedDeparture).getTime() : null;

    // Total turnaround time (arrival to departure)
    if (actualArrival && actualDeparture) {
        metrics.turnaroundTimeMinutes = Math.round((actualDeparture - actualArrival) / 60000);
    }

    // Arrival delay (positive = late, negative = early)
    if (actualArrival && estimatedArrival) {
        metrics.arrivalDelayMinutes = Math.round((actualArrival - estimatedArrival) / 60000);
    }

    // Departure delay (positive = late, negative = early)
    if (actualDeparture && estimatedDeparture) {
        metrics.departureDelayMinutes = Math.round((actualDeparture - estimatedDeparture) / 60000);
    }

    // Waiting time for berthing (arrival to berthing)
    if (actualArrival && berthingTime) {
        metrics.waitingForBerthingMinutes = Math.round((berthingTime - actualArrival) / 60000);
    }

    // Berth occupancy time (berthing to unberthing)
    if (berthingTime && unberthingTime) {
        metrics.berthOccupancyMinutes = Math.round((unberthingTime - berthingTime) / 60000);
    }

    return metrics;
}

/**
 * Enrich VVE with calculated metrics
 */
function enrichWithMetrics(vve: any): VveWithMetrics {
    return {
        ...vve,
        metrics: calculateMetrics(vve)
    };
}

/**
 * Query VVEs with optional filters
 */
export async function queryVesselVisitExecutions(query: VveQuery): Promise<VveWithMetrics[]> {
    const filter: Record<string, unknown> = {};

    if (query.status) {
        filter.status = query.status;
    }

    if (query.vvnId) {
        filter.vvnId = query.vvnId;
    }

    if (query.vesselIdentifier) {
        // Case-insensitive partial match on vessel identifier (IMO)
        filter.vesselIdentifier = { $regex: query.vesselIdentifier, $options: 'i' };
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

    const results = await VesselVisitExecutionModel.find(filter).sort({ actualArrivalTime: -1 }).lean();
    return results.map(enrichWithMetrics);
}

/**
 * Update a VVE
 * US 4.1.8: Support for updating berthing time and actual dock with audit logging
 */
export async function updateVesselVisitExecution(
    id: string,
    payload: UpdateVveRequest
): Promise<VveWithMetrics | null> {
    const vve = await VesselVisitExecutionModel.findOne({ id });
    if (!vve) return null;

    const updateLog: any[] = [];
    const timestamp = new Date();
    const userId = payload.userId || 'system';
    const userName = payload.userName || 'System';

    // Helper to log changes
    const logChange = (field: string, oldValue: any, newValue: any, note: string = '') => {
        if (oldValue !== newValue) {
            updateLog.push({
                timestamp,
                userId,
                userName,
                field,
                oldValue,
                newValue,
                note
            });
        }
    };

    if (payload.status !== undefined && payload.status !== vve.status) {
        logChange('status', vve.status, payload.status);
        vve.status = payload.status as any;
    }

    if (payload.notes !== undefined && payload.notes !== vve.notes) {
        logChange('notes', vve.notes, payload.notes);
        vve.notes = payload.notes;
    }

    if (payload.actualArrivalTime !== undefined) {
        const newArrival = new Date(payload.actualArrivalTime);
        if (vve.actualArrivalTime.getTime() !== newArrival.getTime()) {
            logChange('actualArrivalTime', vve.actualArrivalTime, newArrival);
            vve.actualArrivalTime = newArrival;
        }
    }

    // US 4.1.8: Update berthing time
    if (payload.berthingTime !== undefined) {
        const newBerthing = new Date(payload.berthingTime);
        const oldBerthing = (vve as any).berthingTime;
        if (!oldBerthing || oldBerthing.getTime() !== newBerthing.getTime()) {
            logChange('berthingTime', oldBerthing, newBerthing, 'Berthing time updated');
            (vve as any).berthingTime = newBerthing;
        }
    }

    if (payload.unberthingTime !== undefined) {
        const newUnberthing = new Date(payload.unberthingTime);
        const oldUnberthing = (vve as any).unberthingTime;
        if (!oldUnberthing || oldUnberthing.getTime() !== newUnberthing.getTime()) {
            logChange('unberthingTime', oldUnberthing, newUnberthing);
            (vve as any).unberthingTime = newUnberthing;
        }
    }

    if (payload.actualDepartureTime !== undefined) {
        const newDeparture = new Date(payload.actualDepartureTime);
        const oldDeparture = (vve as any).actualDepartureTime;
        if (!oldDeparture || oldDeparture.getTime() !== newDeparture.getTime()) {
            logChange('actualDepartureTime', oldDeparture, newDeparture);
            (vve as any).actualDepartureTime = newDeparture;
        }
    }

    // US 4.1.8: Update actual dock used and check for discrepancy
    if (payload.actualUsedDockId !== undefined) {
        const oldDock = (vve as any).actualUsedDockId;
        if (oldDock !== payload.actualUsedDockId) {
            logChange('actualUsedDockId', oldDock, payload.actualUsedDockId, 'Actual dock assignment updated');
            (vve as any).actualUsedDockId = payload.actualUsedDockId;

            // Check for discrepancy with planned dock
            const plannedDock = (vve as any).assignedDockId;
            if (plannedDock && plannedDock !== payload.actualUsedDockId) {
                const discrepancyNote = `⚠️ DOCK DISCREPANCY: Vessel was assigned to Dock ${plannedDock} but actually used Dock ${payload.actualUsedDockId}. Logged at ${timestamp.toISOString()} by ${userName}.`;
                (vve as any).dockDiscrepancyNote = discrepancyNote;
                logChange('dockDiscrepancyNote', '', discrepancyNote, 'Automatic warning for dock discrepancy');
                logger.warn({
                    vveId: id,
                    plannedDock,
                    actualDock: payload.actualUsedDockId
                }, 'Dock discrepancy detected');
            } else if (plannedDock === payload.actualUsedDockId && (vve as any).dockDiscrepancyNote) {
                // Clear discrepancy note if docks now match
                (vve as any).dockDiscrepancyNote = '';
            }
        }
    }

    // Append update log entries
    if (updateLog.length > 0) {
        if (!(vve as any).updateLog) {
            (vve as any).updateLog = [];
        }
        (vve as any).updateLog.push(...updateLog);
    }

    await vve.save();
    logger.info({ vveId: id, updatesCount: updateLog.length }, 'Updated VVE');
    return enrichWithMetrics(vve.toObject());
}


/**
 * Get a VVE by ID with metrics
 */
export async function getVesselVisitExecutionWithMetrics(id: string): Promise<VveWithMetrics | null> {
    const vve = await VesselVisitExecutionModel.findOne({ id }).lean();
    if (!vve) return null;
    return enrichWithMetrics(vve);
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
