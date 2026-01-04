/**
 * Operation Plan Status enum
 */
export enum OperationPlanStatus {
    Draft = 'Draft',
    Approved = 'Approved',
    InProgress = 'InProgress',
    Completed = 'Completed',
    Cancelled = 'Cancelled',
}

/**
 * Assigned Resource entity - resource assigned to an operation task
 */
export interface AssignedResource {
    id: string;
    operationTaskId: string;
    resourceId: string;
    resourceType: string;
    startWindow: string;
    endWindow: string;
    metadata?: string;
}

/**
 * Operation Task entity - a single task within an operation plan
 */
export interface OperationTask {
    id: string;
    operationPlanId: string;
    vvnId: string;
    vesselExternalId: string;
    sequenceNo: number;
    operationType: string;
    location: string;
    startWindow: string;
    endWindow: string;
    remarks?: string;
    resources: AssignedResource[];
}

/**
 * Operation Plan entity - main entity for scheduling plans
 */
export interface OperationPlan {
    id: string;
    vvnId: string;
    targetDate: string;
    algorithm: string;
    status: OperationPlanStatus | string;
    createdAt: string;
    createdByUserId: string;
    createdByName: string;
    lastModifiedAt?: string;
    lastModifiedByUserId?: string;
    lastModifiedByEmail?: string;
    notes?: string;
    tasks: OperationTask[];
    changeLog?: ChangeLogEntry[];
}

/**
 * Change log entry for tracking modifications
 */
export interface ChangeLogEntry {
    id: string;
    changedAt: string;
    changedByUserId: string;
    changedByEmail: string;
    reason: string;
    changes: string;
}

/**
 * Resource conflict returned when update would cause conflicts
 */
export interface ResourceConflict {
    resourceId: string;
    resourceType: string;
    conflictingPlanId: string;
    conflictingTaskId: string;
    overlapStart: string;
    overlapEnd: string;
    message: string;
}

/**
 * Data for updating an operation plan
 */
export interface UpdateOperationPlanData {
    notes?: string;
    status?: OperationPlanStatus;
    changeReason: string;
    updatedByUserId?: string;
    updatedByEmail?: string;
}

/**
 * Data for updating an operation task
 */
export interface UpdateOperationTaskData {
    startWindow?: string;
    endWindow?: string;
    location?: string;
    operationType?: string;
    remarks?: string;
    resources?: CreateResourceData[];
    changeReason: string;
    updatedByUserId?: string;
    updatedByEmail?: string;
}

/**
 * Data for creating/updating a resource assignment
 */
export interface CreateResourceData {
    resourceId: string;
    resourceType: string;
    startWindow: string;
    endWindow: string;
    metadata?: string;
}


/**
 * Query parameters for filtering/sorting operation plans
 */
export interface OperationPlanQueryParams {
    targetDate?: string;
    startDate?: string;
    endDate?: string;
    vvnId?: string;
    vesselId?: string;
    status?: string;
    sortBy?: 'targetDate' | 'createdAt' | 'status' | 'algorithm';
    sortOrder?: 'asc' | 'desc';
}

/**
 * Helper to get earliest task start time from a plan
 */
export function getPlanStartTime(plan: OperationPlan): Date | null {
    if (!plan.tasks || plan.tasks.length === 0) return null;
    const times = plan.tasks.map((t) => new Date(t.startWindow).getTime());
    return new Date(Math.min(...times));
}

/**
 * Helper to get latest task end time from a plan
 */
export function getPlanEndTime(plan: OperationPlan): Date | null {
    if (!plan.tasks || plan.tasks.length === 0) return null;
    const times = plan.tasks.map((t) => new Date(t.endWindow).getTime());
    return new Date(Math.max(...times));
}

/**
 * Helper to get unique vessel identifiers from a plan
 */
export function getPlanVessels(plan: OperationPlan): string[] {
    const vessels = new Set(plan.tasks.map((t) => t.vesselExternalId).filter(Boolean));
    return Array.from(vessels);
}

/**
 * Helper to get unique dock locations from a plan
 */
export function getPlanDocks(plan: OperationPlan): string[] {
    const docks = new Set(plan.tasks.map((t) => t.location).filter(Boolean));
    return Array.from(docks);
}

// =====================================================================
// US 4.1.5 - Missing Plans Types
// =====================================================================

/**
 * VVN without an associated Operation Plan
 */
export interface VvnWithoutPlan {
    id: number;
    imoNumber: string;
    estimatedArrival: string;
    estimatedDeparture: string;
    status: string;
    operationalStatus?: string;
    assignedDockId?: number;
    hasOperationPlan: false;
}

/**
 * Response from the missing plans endpoint
 */
export interface MissingPlansResponse {
    date: string;
    totalVvns: number;
    vvnsWithPlan: number;
    vvnsWithoutPlan: number;
    missingPlans: VvnWithoutPlan[];
}

/**
 * Request for regenerating operation plans
 */
export interface RegenerateOperationPlansRequest {
    targetDate: string;
    algorithm: string;
    confirmOverwrite: boolean;
}

/**
 * Response after checking if regeneration requires confirmation
 */
export interface RegenerationCheckResponse {
    requiresConfirmation: true;
    targetDate: string;
    existingPlanCount: number;
    message: string;
}

/**
 * Response after successful regeneration
 */
export interface RegenerationSuccessResponse {
    success: true;
    regeneratedAt: string;
    regeneratedByUserId: string;
    regeneratedByName: string;
    algorithm: string;
    overwrittenPlanCount: number;
    newPlanCount: number;
    plans: OperationPlan[];
    warning?: string; // Warning message if no plans were generated
}

/**
 * Scheduling algorithm options
 */
export type SchedulingAlgorithm = 'auto' | 'heuristic' | 'genetic' | 'optimal';

