import { OperationPlan, OperationPlanQueryParams, UpdateOperationPlanData, UpdateOperationTaskData, ResourceConflict } from '../entities/OperationPlan';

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
}
