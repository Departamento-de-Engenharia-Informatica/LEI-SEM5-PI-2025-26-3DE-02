import { getOemApiBaseUrl } from '@/config/environment';
import api, { getTokenData } from '@/infrastructure/api';
import {
    VesselVisitExecution,
    CreateVveData,
    UpdateVveData,
    AvailableVvn,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import type { VveQueryParams } from '@/domain/vessel-visit-execution/repositories/IVesselVisitExecutionRepository';

/**
 * Get the VVE API base URL
 */
function getVveBaseUrl(): string {
    const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
    const hasApiSuffix = baseUrl.endsWith('/api');
    return hasApiSuffix
        ? `${baseUrl}/vessel-visit-executions`
        : `${baseUrl}/api/vessel-visit-executions`;
}

/**
 * Create a new Vessel Visit Execution
 */
export async function createVesselVisitExecution(
    data: CreateVveData
): Promise<VesselVisitExecution> {
    const url = getVveBaseUrl();
    const tokenData = getTokenData();
    console.debug('[VVE] POST', url, tokenData ? 'with token' : 'no token');

    try {
        const response = await api.post<VesselVisitExecution>(url, data);
        return response.data;
    } catch (err: any) {
        console.error('[VVE] failed POST', url, err);
        console.error('[VVE] Response status:', err.response?.status);
        console.error('[VVE] Response data:', err.response?.data);
        throw err;
    }
}

/**
 * Get all Vessel Visit Executions with optional filters
 */
export async function getVesselVisitExecutions(
    params?: VveQueryParams
): Promise<VesselVisitExecution[]> {
    const url = getVveBaseUrl();
    console.debug('[VVE] GET', url, params);

    try {
        const response = await api.get<VesselVisitExecution[]>(url, { params });
        return response.data;
    } catch (err: any) {
        console.error('[VVE] failed GET', url, err);
        throw err;
    }
}

/**
 * Get a Vessel Visit Execution by ID
 */
export async function getVesselVisitExecutionById(
    id: string
): Promise<VesselVisitExecution> {
    const url = `${getVveBaseUrl()}/${id}`;
    console.debug('[VVE] GET', url);

    try {
        const response = await api.get<VesselVisitExecution>(url);
        return response.data;
    } catch (err: any) {
        console.error('[VVE] failed GET', url, err);
        throw err;
    }
}

/**
 * Update a Vessel Visit Execution
 */
export async function updateVesselVisitExecution(
    id: string,
    data: UpdateVveData
): Promise<VesselVisitExecution> {
    const url = `${getVveBaseUrl()}/${id}`;
    console.debug('[VVE] PUT', url, data);

    try {
        const response = await api.put<VesselVisitExecution>(url, data);
        return response.data;
    } catch (err: any) {
        console.error('[VVE] failed PUT', url, err);
        throw err;
    }
}

/**
 * Delete a Vessel Visit Execution
 */
export async function deleteVesselVisitExecution(id: string): Promise<void> {
    const url = `${getVveBaseUrl()}/${id}`;
    console.debug('[VVE] DELETE', url);

    try {
        await api.delete(url);
    } catch (err: any) {
        console.error('[VVE] failed DELETE', url, err);
        throw err;
    }
}

/**
 * Get approved VVNs available for VVE creation
 */
export async function getAvailableVvns(): Promise<AvailableVvn[]> {
    const url = `${getVveBaseUrl()}/available-vvns`;
    console.debug('[VVE] GET available VVNs', url);

    try {
        const response = await api.get<AvailableVvn[]>(url);
        return response.data;
    } catch (err: any) {
        console.error('[VVE] failed GET available VVNs', url, err);
        throw err;
    }
}
