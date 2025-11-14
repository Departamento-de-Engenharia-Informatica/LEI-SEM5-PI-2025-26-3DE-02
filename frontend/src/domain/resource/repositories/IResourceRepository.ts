import { Resource, ResourceStatus } from '@/domain/resource/entities/Resource';

export interface CreateResourceData {
  code: string;
  description: string;
  kind: 'Crane_Fixed' | 'Crane_Mobile' | 'Truck' | 'Other';
  assignedArea?: string;
  setupTimeMinutes: number;
  requiredQualificationCodes?: string[];
  containersPerHour?: number;
  containersPerTrip?: number;
  averageSpeedKmPerHour?: number;
  capacityDescription?: string;
}

export interface UpdateResourceData {
  id: number;
  description: string;
  kind: 'Crane_Fixed' | 'Crane_Mobile' | 'Truck' | 'Other';
  assignedArea?: string;
  setupTimeMinutes: number;
  requiredQualificationCodes?: string[];
  containersPerHour?: number;
  containersPerTrip?: number;
  averageSpeedKmPerHour?: number;
  capacityDescription?: string;
}

export interface IResourceRepository {
  findAll(): Promise<Resource[]>;
  findById(id: number): Promise<Resource>;
  create(resource: CreateResourceData): Promise<Resource>;
  update(resource: UpdateResourceData): Promise<Resource>;
  delete(id: number): Promise<void>;
  changeStatus(id: number, status: ResourceStatus): Promise<Resource>;
}

