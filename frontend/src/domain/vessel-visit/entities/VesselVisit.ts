export enum VesselVisitStatus {
  InProgress = 'InProgress',
  Submitted = 'Submitted',
  Approved = 'Approved',
  Rejected = 'Rejected',
}

export enum OperationalStatus {
  Waiting = 'Waiting',
  Loading = 'Loading',
  Unloading = 'Unloading',
  Completed = 'Completed',
}

export enum ManifestType {
  Loading = 'Loading',
  Unloading = 'Unloading',
}

export enum DecisionType {
  Approved = 'Approved',
  Rejected = 'Rejected',
}

export enum CargoType {
  General = 'General',
  Reefer = 'Reefer',
  Hazmat = 'Hazmat',
  Oversized = 'Oversized',
  Electronics = 'Electronics',
  Other = 'Other'
}

export interface CrewMember {
  name: string;
  citizenID: string;
  nationality: string;
}

export interface Container {
  containerId: string;
  cargoDescription: string;
  cargoType: CargoType;
  bay: number;
  row: number;
  tier: number;
}

export interface CargoManifest {
  id: number;
  manifestType: ManifestType;
  containers: Container[];
}

export interface VesselVisitDecision {
  id: number;
  decisionType: DecisionType;
  officerId: number;
  assignedDockId?: number;
  rejectionReason?: string;
  decisionTimestamp: string;
}

export interface VesselVisit {
  id: number;
  imoNumber: string;
  estimatedArrival: string;
  estimatedDeparture: string;
  status: VesselVisitStatus;
  operationalStatus?: OperationalStatus;
  assignedDockId?: number;
  rejectionReason?: string;
  crewMembers: CrewMember[];
  cargoManifests: CargoManifest[];
  decisionLog: VesselVisitDecision[];
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}