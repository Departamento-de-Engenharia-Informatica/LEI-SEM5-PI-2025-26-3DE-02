/**
 * VVE Status enum
 */
export enum VveStatus {
    InProgress = 'InProgress',
    Completed = 'Completed',
    Cancelled = 'Cancelled',
}

/**
 * Execution metrics calculated in real-time
 */
export interface VveMetrics {
    turnaroundTimeMinutes: number | null;
    arrivalDelayMinutes: number | null;
    departureDelayMinutes: number | null;
    waitingForBerthingMinutes: number | null;
    berthOccupancyMinutes: number | null;
}

/**
 * Update Log Entry for auditability (US 4.1.8)
 */
export interface UpdateLogEntry {
    timestamp: string;
    userId: string;
    userName: string;
    field: string;
    oldValue: any;
    newValue: any;
    note?: string;
}

/**
 * Vessel Visit Execution entity
 * Records actual vessel arrivals at the port
 */
export interface VesselVisitExecution {
    id: string;
    vvnId: number;
    vesselIdentifier: string;
    // Time tracking
    actualArrivalTime: string;
    berthingTime: string | null;
    unberthingTime: string | null;
    actualDepartureTime: string | null;
    // Cached VVN data for metrics
    estimatedArrival: string | null;
    estimatedDeparture: string | null;
    assignedDockId: number | null;
    // US 4.1.8: Actual execution data (optional for backward compatibility)
    actualUsedDockId?: number | null;
    dockDiscrepancyNote?: string;
    updateLog?: UpdateLogEntry[];
    status: VveStatus;
    createdByUserId: string;
    createdByName: string;
    createdAt: string;
    notes?: string;
    // Calculated metrics
    metrics: VveMetrics;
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
 * US 4.1.8: Support for updating actual dock used
 */
export interface UpdateVveData {
    status?: VveStatus;
    notes?: string;
    actualArrivalTime?: string;
    berthingTime?: string;
    unberthingTime?: string;
    actualDepartureTime?: string;
    actualUsedDockId?: number;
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
