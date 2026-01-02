/**
 * VVE Status enum
 */
export enum VveStatus {
    InProgress = 'InProgress',
    Completed = 'Completed',
    Cancelled = 'Cancelled',
}

/**
 * Vessel Visit Execution entity
 * Records actual vessel arrivals at the port
 */
export interface VesselVisitExecution {
    id: string;
    vvnId: number;
    vesselIdentifier: string;
    actualArrivalTime: string;
    status: VveStatus;
    createdByUserId: string;
    createdByName: string;
    createdAt: string;
    notes?: string;
}

/**
 * Data for creating a new VVE
 */
export interface CreateVveData {
    vvnId: number;
    vesselIdentifier: string;
    actualArrivalTime: string;
    notes?: string;
}

/**
 * Data for updating a VVE
 */
export interface UpdateVveData {
    status?: VveStatus;
    notes?: string;
    actualArrivalTime?: string;
}

/**
 * VVN data (from Backend API) used for VVE creation
 */
export interface AvailableVvn {
    id: number;
    imoNumber: string;
    estimatedArrival: string;
    estimatedDeparture: string;
    status: string;
    operationalStatus?: string;
    assignedDockId?: number;
}
