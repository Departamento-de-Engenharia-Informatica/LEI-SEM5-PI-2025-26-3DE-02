import { getOemApiBaseUrl } from '@/config/environment';
import api, { getTokenData } from '@/infrastructure/api';

export type OperationPlanCreateRequest = {
  vvnId: string;
  targetDate: string; // ISO date YYYY-MM-DD
  algorithm: string;
  notes?: string;
  createdByName?: string;
  createdByUserId?: string;
  tasks: Array<OperationTaskCreateRequest>;
};

export type OperationTaskCreateRequest = {
  vvnId: string;
  vesselId: string;
  sequenceNo: number;
  operationType: string;
  location: string;
  startWindow: string; // ISO
  endWindow: string; // ISO
  remarks?: string;
  resources: Array<AssignedResourceCreateRequest>;
};

export type AssignedResourceCreateRequest = {
  resourceId: string;
  resourceType: string;
  startWindow: string;
  endWindow: string;
  metadata?: string;
};

// NOTE: Do not read the OEM base URL at module load time because
// `loadConfig()` runs asynchronously at app startup and may overwrite
// the runtime config. Compute the base URL inside the call instead.

export async function createOperationPlan(payload: OperationPlanCreateRequest) {
  const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
  const hasApiSuffix = baseUrl.endsWith('/api');
  const path = hasApiSuffix ? '/operationplans' : '/api/operationplans';
  const url = `${baseUrl}${path}`;
  const tokenData = getTokenData();
  console.debug('[OEM] POST', url, tokenData ? 'with token' : 'no token');

  try {
    // Use the shared `api` instance so token refresh logic is applied
    const response = await api.post(url, payload);
    return response.data;
  } catch (err: any) {
    console.error('[OEM] failed POST', url, err);
    console.error('[OEM] Response status:', err.response?.status);
    console.error('[OEM] Response data:', err.response?.data);
    console.error('[OEM] Request payload:', payload);
    throw err;
  }
}
