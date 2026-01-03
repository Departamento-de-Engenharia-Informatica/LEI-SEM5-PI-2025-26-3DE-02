import {
    OperationPlan,
    OperationPlanQueryParams,
    UpdateOperationPlanData,
    UpdateOperationTaskData,
    ResourceConflict,
    MissingPlansResponse,
    RegenerateOperationPlansRequest,
    RegenerationCheckResponse,
    RegenerationSuccessResponse
} from '../entities/OperationPlan';

/**
 * Update result with potential conflicts
 */
export interface UpdateOperationPlanResult {
    plan: OperationPlan | null;
    conflicts: ResourceConflict[];
}

/**
 * Repository interface for Operation Plan operations
 */
export interface IOperationPlanRepository {
    /**
     * Get all operation plans with optional filtering
     */
    getOperationPlans(params?: OperationPlanQueryParams): Promise<OperationPlan[]>;

    /**
     * Get a single operation plan by ID
     */
    getOperationPlanById(id: string): Promise<OperationPlan>;

    /**
     * Update an operation plan (status, notes)
     * Returns conflicts if resource conflicts are detected
     */
    updateOperationPlan(id: string, data: UpdateOperationPlanData): Promise<UpdateOperationPlanResult>;

    /**
     * Update a single task within an operation plan
     * Returns conflicts if resource conflicts are detected
     */
    updateOperationTask(planId: string, taskId: string, data: UpdateOperationTaskData): Promise<UpdateOperationPlanResult>;

    // =====================================================================
    // US 4.1.5 - Missing Plans Methods
    // =====================================================================

    /**
     * Get VVNs without an associated Operation Plan for a specific date
     */
    getMissingPlans(date: string): Promise<MissingPlansResponse>;

    /**
     * Get the count of existing operation plans for a date
     */
    getPlanCount(date: string): Promise<{ date: string; count: number }>;

    /**
     * Check if regeneration is needed and get confirmation info
     * Returns info about plans that will be overwritten
     */
    checkRegeneration(targetDate: string, algorithm: string): Promise<RegenerationCheckResponse>;

    /**
     * Regenerate all operation plans for a specific date
     * This will overwrite existing plans
     */
    regenerateOperationPlans(request: RegenerateOperationPlansRequest): Promise<RegenerationSuccessResponse>;
}
