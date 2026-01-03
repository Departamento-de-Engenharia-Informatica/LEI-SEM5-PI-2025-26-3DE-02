import { v4 as uuid } from 'uuid';
import { IncidentModel, type IncidentDoc, type IncidentSeverity, type IncidentScope, type IncidentStatus } from '../models/Incident.js';
import { VesselVisitExecutionModel } from '../models/VesselVisitExecution.js';

async function validateIncidentDates(startTime: Date, endTime: Date | undefined, affectedVVEs: string[]): Promise<void> {
    if (endTime && startTime > endTime) {
        throw new Error("End time cannot be before start time");
    }

    if (!affectedVVEs || affectedVVEs.length === 0) return;

    const vves = await VesselVisitExecutionModel.find({ id: { $in: affectedVVEs } });
    if (vves.length === 0) return;

    let minArrival: Date | null = null;
    let maxDeparture: Date | null = null;

    for (const vve of vves) {
        if (vve.actualArrivalTime) {
            if (!minArrival || vve.actualArrivalTime < minArrival) {
                minArrival = vve.actualArrivalTime;
            }
        }
        if (vve.actualDepartureTime) {
            if (!maxDeparture || vve.actualDepartureTime > maxDeparture) {
                maxDeparture = vve.actualDepartureTime;
            }
        }
    }

    if (minArrival && startTime < minArrival) {
        throw new Error(`Incident start time (${startTime.toISOString()}) cannot be before the earliest VVE arrival (${minArrival.toISOString()})`);
    }

    if (maxDeparture && endTime && endTime > maxDeparture) {
        throw new Error(`Incident end time (${endTime.toISOString()}) cannot be after the latest VVE departure (${maxDeparture.toISOString()})`);
    }
}

export type CreateIncidentRequest = {
    incidentTypeId: string;
    title: string;
    description: string;
    severity: IncidentSeverity;
    startTime: string;
    createdByUserId: string;
    createdByName: string;
    affectedVVEs?: string[];
    scope?: IncidentScope;
};

export type UpdateIncidentRequest = {
    title?: string;
    description?: string;
    severity?: IncidentSeverity;
    affectedVVEs?: string[];
    scope?: IncidentScope;
    startTime?: string;
    endTime?: string; // If provided, marks as Resolved
    status?: IncidentStatus; // Can manually force status
};

export type IncidentQuery = {
    status?: IncidentStatus;
    severity?: IncidentSeverity;
    vesselId?: string; // Would require join/lookup logic if we had VVE details locally
    fromDate?: string;
    toDate?: string;
};

export async function createIncident(payload: CreateIncidentRequest): Promise<IncidentDoc> {
    const id = uuid();

    const start = new Date(payload.startTime);
    await validateIncidentDates(start, undefined, payload.affectedVVEs || []);

    const incident = await IncidentModel.create({
        id,
        incidentTypeId: payload.incidentTypeId,
        title: payload.title,
        description: payload.description,
        severity: payload.severity,
        status: 'Active',
        startTime: start,
        createdByUserId: payload.createdByUserId,
        createdByName: payload.createdByName,
        affectedVVEs: payload.affectedVVEs || [],
        scope: payload.scope || 'Specific',
        createdAt: new Date()
    });

    return incident.toObject();
}

export async function updateIncident(id: string, payload: UpdateIncidentRequest): Promise<IncidentDoc | null> {
    const incident = await IncidentModel.findOne({ id });
    if (!incident) return null;

    const currentAffectedVVEs = payload.affectedVVEs || incident.affectedVVEs || [];
    const newStart = payload.startTime ? new Date(payload.startTime as string) : new Date(incident.startTime);
    const newEnd = payload.endTime ? new Date(payload.endTime) : (incident.endTime ? new Date(incident.endTime) : undefined);

    if (payload.status === 'Active') {
        // Clearing end time if manually switched back to Active
    } else {
        await validateIncidentDates(newStart, newEnd, currentAffectedVVEs);
    }

    if (payload.title) incident.title = payload.title;
    if (payload.description) incident.description = payload.description;
    if (payload.severity) incident.severity = payload.severity;
    if (payload.affectedVVEs) incident.affectedVVEs = payload.affectedVVEs;
    if (payload.scope) incident.scope = payload.scope;
    if (payload.startTime) incident.startTime = new Date(payload.startTime);

    if (payload.endTime) {
        const end = new Date(payload.endTime);
        incident.endTime = end;
        incident.status = 'Resolved';

        // Calculate duration in minutes
        const start = new Date(incident.startTime);

        const durationMs = end.getTime() - start.getTime();
        incident.durationMinutes = Math.floor(durationMs / 60000);
    } else if (payload.status) {
        incident.status = payload.status;
        if (payload.status === 'Active') {
            incident.endTime = undefined;
            incident.durationMinutes = undefined;
        }
    }

    await incident.save();
    return incident.toObject();
}

export async function getIncident(id: string): Promise<any | null> {
    return IncidentModel.findOne({ id }).lean();
}

export async function queryIncidents(query: IncidentQuery): Promise<any[]> {
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.severity) filter.severity = query.severity;

    if (query.fromDate || query.toDate) {
        const dateFilter: Record<string, Date> = {};
        if (query.fromDate) dateFilter.$gte = new Date(query.fromDate);
        if (query.toDate) dateFilter.$lte = new Date(query.toDate);
        filter.startTime = dateFilter;
    }

    return IncidentModel.find(filter).sort({ startTime: -1 }).lean();
}

export async function deleteIncident(id: string): Promise<boolean> {
    const res = await IncidentModel.deleteOne({ id });
    return res.deletedCount === 1;
}
