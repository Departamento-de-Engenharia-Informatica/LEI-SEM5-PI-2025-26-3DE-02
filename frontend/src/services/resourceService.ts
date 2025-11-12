import api from '@/services/api';

export type ResourceKind =
  | 'Crane_Fixed'
  | 'Crane_Mobile'
  | 'Truck'
  | 'Other';

export type ResourceStatus = 'Active' | 'Inactive' | 'UnderMaintenance';

export interface Resource {
  id: number;
  code: string;
  description: string;
  kind: ResourceKind;
  operationalCapacity: string;
  assignedArea?: string;
  status: ResourceStatus;
  setupTimeMinutes: number;
  requiredQualificationCodes: string[];
}

export interface CreateResourceDto {
  code: string;
  description: string;
  kind: ResourceKind;
  assignedArea?: string;
  setupTimeMinutes: number;
  requiredQualificationCodes?: string[];
  containersPerHour?: number;
  containersPerTrip?: number;
  averageSpeedKmPerHour?: number;
  capacityDescription?: string;
}

export interface UpdateResourceDto {
  description: string;
  kind: ResourceKind;
  assignedArea?: string;
  setupTimeMinutes: number;
  requiredQualificationCodes?: string[];
  containersPerHour?: number;
  containersPerTrip?: number;
  averageSpeedKmPerHour?: number;
  capacityDescription?: string;
}

export const resourceService = {
  getAll: async (): Promise<Resource[]> => {
    const response = await api.get('/resources');
    return response.data;
  },
  create: async (dto: CreateResourceDto): Promise<Resource> => {
    const response = await api.post('/resources', dto);
    return response.data;
  },
  update: async (data: UpdateResourceDto & { id: number }): Promise<Resource> => {
    const { id, ...dto } = data;
    const response = await api.put(`/resources/${id}`, dto);
    return response.data;
  },
  changeStatus: async (id: number, status: ResourceStatus): Promise<Resource> => {
    const response = await api.patch(`/resources/${id}/status`, { status });
    return response.data;
  },
};