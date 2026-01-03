import {
    VesselVisitExecution,
    CreateVveData,
    UpdateVveData,
    AvailableVvn,
    VveStatus,
} from '../entities/VesselVisitExecution';

/**
 * Query parameters for VVE listing
 */
export interface VveQueryParams {
    status?: VveStatus;
    vvnId?: number;
    vesselIdentifier?: string;
    fromDate?: string;
    toDate?: string;
}

/**
 * Repository interface for Vessel Visit Execution operations
 */
export interface IVesselVisitExecutionRepository {
    /**
     * Get all VVEs, optionally filtered
     */
    getAll(params?: VveQueryParams): Promise<VesselVisitExecution[]>;

    /**
     * Get a VVE by ID
     */
    getById(id: string): Promise<VesselVisitExecution>;

    /**
     * Create a new VVE
     */
    create(data: CreateVveData): Promise<VesselVisitExecution>;

    /**
     * Update an existing VVE
     */
    update(id: string, data: UpdateVveData): Promise<VesselVisitExecution>;

    /**
     * Delete a VVE
     */
    delete(id: string): Promise<void>;

    /**
     * Get approved VVNs available for VVE creation
     */
    getAvailableVvns(): Promise<AvailableVvn[]>;
}
