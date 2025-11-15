import { VesselVisit, VesselVisitStatus } from '../entities/VesselVisit';

export interface CreateVesselVisitData {
  imoNumber: string;
  estimatedArrival: string;
  estimatedDeparture: string;
  shippingAgentRepresentativeId: number;
  crewMembers?: Array<{
    name: string;
    citizenId: string;
    nationality: string;
  }>;
  cargoManifests?: Array<{
    manifestType: string;
    containers: Array<{
      containerId: string;
      containerType: string;
      grossWeight: number;
      tareWeight: number;
      cargoDescription: string;
      isHazardous: boolean;
    }>;
  }>;
}

export interface UpdateVesselVisitData {
  estimatedArrival?: string;
  estimatedDeparture?: string;
  crewMembers?: Array<{
    name: string;
    citizenId: string;
    nationality: string;
  }>;
  cargoManifests?: Array<{
    manifestType: string;
    containers: Array<{
      containerId: string;
      containerType: string;
      grossWeight: number;
      tareWeight: number;
      cargoDescription: string;
      isHazardous: boolean;
    }>;
  }>;
}

export interface ApproveVesselVisitData {
  dockId: number;
}

export interface RejectVesselVisitData {
  rejectionReason: string;
}

export interface IVesselVisitRepository {
  getAll(): Promise<VesselVisit[]>;
  getById(id: number): Promise<VesselVisit>;
  getByImoNumber(imoNumber: string): Promise<VesselVisit[]>;
  getByStatus(status: VesselVisitStatus): Promise<VesselVisit[]>;
  getByRepresentative(representativeId: number): Promise<VesselVisit[]>;
  getByTime(from: string, to: string): Promise<VesselVisit[]>;
  create(data: CreateVesselVisitData): Promise<VesselVisit>;
  update(id: number, data: UpdateVesselVisitData, representativeId: number): Promise<VesselVisit>;
  submit(id: number, representativeId: number): Promise<VesselVisit>;
  approve(id: number, data: ApproveVesselVisitData, officerId: number): Promise<VesselVisit>;
  reject(id: number, data: RejectVesselVisitData, officerId: number): Promise<VesselVisit>;
}

