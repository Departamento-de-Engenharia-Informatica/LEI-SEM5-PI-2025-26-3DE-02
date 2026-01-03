import { getOemApiBaseUrl } from '@/config/environment';
import api from '@/infrastructure/api';
import {
    OperationPlan,
    OperationPlanQueryParams,
    UpdateOperationPlanData,
    UpdateOperationTaskData,
    ResourceConflict,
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
}
