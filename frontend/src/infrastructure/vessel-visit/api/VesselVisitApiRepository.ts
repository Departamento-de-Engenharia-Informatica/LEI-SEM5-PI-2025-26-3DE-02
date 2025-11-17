import api from '@/infrastructure/api';
import {
  IVesselVisitRepository,
  CreateVesselVisitData,
  UpdateVesselVisitData,
  ApproveVesselVisitData,
  RejectVesselVisitData,
  CreateCrewMemberData,
  CreateCargoManifestData,
} from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit, VesselVisitStatus, ManifestType } from '@/domain/vessel-visit/entities/VesselVisit';

export class VesselVisitApiRepository implements IVesselVisitRepository {
  private readonly basePath = '/vessel-visits';

  async getAll(): Promise<VesselVisit[]> {
    const response = await api.get<VesselVisit[]>(this.basePath);
    return response.data;
  }

  async getById(id: number): Promise<VesselVisit> {
    const response = await api.get<VesselVisit>(`${this.basePath}/${id}`);
    return response.data;
  }

  async getByImoNumber(imoNumber: string): Promise<VesselVisit[]> {
    const response = await api.get<VesselVisit[]>(this.basePath, {
      params: { imoNumber },
    });
    return response.data;
  }

  async getByStatus(status: VesselVisitStatus): Promise<VesselVisit[]> {
    const response = await api.get<VesselVisit[]>(this.basePath, {
      params: { status },
    });
    return response.data;
  }

  async getByTime(from: string, to: string): Promise<VesselVisit[]> {
    const response = await api.get<VesselVisit[]>(this.basePath, {
      params: { from, to },
    });
    return response.data;
  }

  async create(data: CreateVesselVisitData): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(this.basePath, data);
    return response.data;
  }

  async update(id: number, data: UpdateVesselVisitData): Promise<VesselVisit> {
    const response = await api.patch<VesselVisit>(
      `${this.basePath}/${id}`,
      data
    );
    return response.data;
  }

  async submit(id: number): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/submit`
    );
    return response.data;
  }

  async approve(id: number, data: ApproveVesselVisitData): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/approve`,
      data
    );
    return response.data;
  }

  async reject(id: number, data: RejectVesselVisitData): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/reject`,
      data
    );
    return response.data;
  }

  async addCrewMembers(id: number, crewMembers: CreateCrewMemberData[]): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/crew-members`,
      crewMembers
    );
    return response.data;
  }

  async addCargoManifest(id: number, manifest: CreateCargoManifestData): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/cargo-manifests`,
      manifest
    );
    return response.data;
  }

  async removeCargoManifest(id: number, manifestType: ManifestType): Promise<VesselVisit> {
    const response = await api.delete<VesselVisit>(
      `${this.basePath}/${id}/cargo-manifests/${manifestType}`
    );
    return response.data;
  }

  async getDecisionLog(id: number): Promise<VesselVisit['decisionLog']> {
    const response = await api.get<VesselVisit['decisionLog']>(
      `${this.basePath}/${id}/decision-log`
    );
    return response.data;
  }
}

