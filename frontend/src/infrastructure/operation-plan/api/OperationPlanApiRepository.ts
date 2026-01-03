import { getOemApiBaseUrl } from '@/config/environment';
import api from '@/infrastructure/api';
import {
    OperationPlan,
    OperationPlanQueryParams,
    UpdateOperationPlanData,
    UpdateOperationTaskData,
    ResourceConflict,
    MissingPlansResponse,
    RegenerateOperationPlansRequest,
    RegenerationCheckResponse,
    RegenerationSuccessResponse,
} from '@/domain/operation-plan/entities/OperationPlan';
import { IOperationPlanRepository, UpdateOperationPlanResult } from '@/domain/operation-plan/repositories/IOperationPlanRepository';

/**
 * Get the Operation Plan API base URL
 */
function getOperationPlanBaseUrl(): string {
    const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
    const hasApiSuffix = baseUrl.endsWith('/api');
    return hasApiSuffix
        ? `${baseUrl}/operationplans`
        : `${baseUrl}/api/operationplans`;
}

/**
 * API implementation of the Operation Plan repository
 */
export class OperationPlanApiRepository implements IOperationPlanRepository {
    /**
     * Get all operation plans with optional filtering
     */
    async getOperationPlans(params?: OperationPlanQueryParams): Promise<OperationPlan[]> {
        const url = getOperationPlanBaseUrl();
        console.debug('[OperationPlan] GET', url, params);

        try {
            const response = await api.get<OperationPlan[]>(url, { params });
            return response.data;
        } catch (err: any) {
            console.error('[OperationPlan] failed GET', url, err);
            throw err;
        }
    }

    /**
     * Get a single operation plan by ID
     */
    async getOperationPlanById(id: string): Promise<OperationPlan> {
        const url = `${getOperationPlanBaseUrl()}/${id}`;
        console.debug('[OperationPlan] GET', url);

        try {
            const response = await api.get<OperationPlan>(url);
            return response.data;
        } catch (err: any) {
            console.error('[OperationPlan] failed GET', url, err);
            throw err;
        }
    }

    /**
     * Update an operation plan (status, notes)
     */
    async updateOperationPlan(id: string, data: UpdateOperationPlanData): Promise<UpdateOperationPlanResult> {
        const url = `${getOperationPlanBaseUrl()}/${id}`;
        console.debug('[OperationPlan] PUT', url, data);

        try {
            const response = await api.put<OperationPlan>(url, data);
            return { plan: response.data, conflicts: [] };
        } catch (err: any) {
            // Check for conflict response (409)
            if (err.response?.status === 409 && err.response?.data?.conflicts) {
                return {
                    plan: null,
                    conflicts: err.response.data.conflicts as ResourceConflict[]
                };
            }
            console.error('[OperationPlan] failed PUT', url, err);
            throw err;
        }
    }

    /**
     * Update a single task within an operation plan
     */
    async updateOperationTask(planId: string, taskId: string, data: UpdateOperationTaskData): Promise<UpdateOperationPlanResult> {
        const url = `${getOperationPlanBaseUrl()}/${planId}/tasks/${taskId}`;
        console.debug('[OperationPlan] PUT task', url, data);

        try {
            const response = await api.put<OperationPlan>(url, data);
            return { plan: response.data, conflicts: [] };
        } catch (err: any) {
            // Check for conflict response (409)
            if (err.response?.status === 409 && err.response?.data?.conflicts) {
                return {
                    plan: null,
                    conflicts: err.response.data.conflicts as ResourceConflict[]
                };
            }
            console.error('[OperationPlan] failed PUT task', url, err);
            throw err;
        }
    }

    // =====================================================================
    // US 4.1.5 - Missing Plans Methods
    // =====================================================================

    /**
     * Get VVNs without an associated Operation Plan for a specific date
     */
    async getMissingPlans(date: string): Promise<MissingPlansResponse> {
        const url = `${getOperationPlanBaseUrl()}/missing-plans`;
        console.debug('[OperationPlan] GET missing-plans', url, { date });

        try {
            const response = await api.get<MissingPlansResponse>(url, { params: { date } });
            return response.data;
        } catch (err: any) {
            console.error('[OperationPlan] failed GET missing-plans', url, err);
            throw err;
        }
    }

    /**
     * Get the count of existing operation plans for a date
     */
    async getPlanCount(date: string): Promise<{ date: string; count: number }> {
        const url = `${getOperationPlanBaseUrl()}/plan-count`;
        console.debug('[OperationPlan] GET plan-count', url, { date });

        try {
            const response = await api.get<{ date: string; count: number }>(url, { params: { date } });
            return response.data;
        } catch (err: any) {
            console.error('[OperationPlan] failed GET plan-count', url, err);
            throw err;
        }
    }

    /**
     * Check if regeneration is needed and get confirmation info
     */
    async checkRegeneration(targetDate: string, algorithm: string): Promise<RegenerationCheckResponse> {
        const url = `${getOperationPlanBaseUrl()}/regenerate`;
        console.debug('[OperationPlan] POST checkRegeneration', url, { targetDate, algorithm });

        try {
            const response = await api.post<RegenerationCheckResponse>(url, {
                targetDate,
                algorithm,
                confirmOverwrite: false // Don't confirm yet, just check
            });
            return response.data;
        } catch (err: any) {
            console.error('[OperationPlan] failed POST checkRegeneration', url, err);
            throw err;
        }
    }

    /**
     * Regenerate all operation plans for a specific date
     */
    async regenerateOperationPlans(request: RegenerateOperationPlansRequest): Promise<RegenerationSuccessResponse> {
        const url = `${getOperationPlanBaseUrl()}/regenerate`;
        console.debug('[OperationPlan] POST regenerate', url, request);

        try {
            const response = await api.post<RegenerationSuccessResponse>(url, request);
            return response.data;
        } catch (err: any) {
            console.error('[OperationPlan] failed POST regenerate', url, err);
            throw err;
        }
    }
}
