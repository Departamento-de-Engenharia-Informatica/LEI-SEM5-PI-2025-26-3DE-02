import { VesselVisit, VesselVisitStatus, ManifestType, CargoType } from '../entities/VesselVisit';

export interface CreateCrewMemberData {
  name: string;
  citizenID: string;
  nationality: string;
}

export interface CreateContainerData {
  containerID: string;
  cargoDescription: string;
  cargoType: CargoType;
  bay: number;
  row: number;
  tier: number;
}

export interface CreateCargoManifestData {
  manifestType: ManifestType;
  containers: CreateContainerData[];
}

export interface CreateVesselVisitData {
  imoNumber: string;
  estimatedArrival: string;
  estimatedDeparture: string;
  crewMembers?: CreateCrewMemberData[];
  cargoManifests?: CreateCargoManifestData[];
}

export interface UpdateVesselVisitData {
  estimatedArrival?: string;
  estimatedDeparture?: string;
}

export interface ApproveVesselVisitData {
  dockId: number;
  officerId: number;
}

export interface RejectVesselVisitData {
  rejectionReason: string;
  officerId: number;
}

export interface IVesselVisitRepository {
  getAll(): Promise<VesselVisit[]>;
  getById(id: number): Promise<VesselVisit>;
  getByImoNumber(imoNumber: string): Promise<VesselVisit[]>;
  getByStatus(status: VesselVisitStatus): Promise<VesselVisit[]>;
  getByTime(from: string, to: string): Promise<VesselVisit[]>;
  create(data: CreateVesselVisitData): Promise<VesselVisit>;
  update(id: number, data: UpdateVesselVisitData): Promise<VesselVisit>;
  submit(id: number): Promise<VesselVisit>;
  approve(id: number, data: ApproveVesselVisitData): Promise<VesselVisit>;
  reject(id: number, data: RejectVesselVisitData): Promise<VesselVisit>;
  addCrewMembers(id: number, crewMembers: CreateCrewMemberData[]): Promise<VesselVisit>;
  addCargoManifest(id: number, manifest: CreateCargoManifestData): Promise<VesselVisit>;
  removeCargoManifest(id: number, manifestType: ManifestType): Promise<VesselVisit>;
  getDecisionLog(id: number): Promise<VesselVisit['decisionLog']>;
}

