export type ResourceKind = 'Crane_Fixed' | 'Crane_Mobile' | 'Truck' | 'Other';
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

export interface ResourceCapacity {
  containersPerHour?: number;
  containersPerTrip?: number;
  averageSpeedKmPerHour?: number;
  capacityDescription?: string;
}

export interface ResourceRequirements {
  setupTimeMinutes: number;
  requiredQualificationCodes: string[];
}

