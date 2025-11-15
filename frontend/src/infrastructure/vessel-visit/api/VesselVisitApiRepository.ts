import api from '@/infrastructure/api';
import {
  IVesselVisitRepository,
  CreateVesselVisitData,
  UpdateVesselVisitData,
  ApproveVesselVisitData,
  RejectVesselVisitData
} from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit, VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';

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

  async getByRepresentative(representativeId: number): Promise<VesselVisit[]> {
    const response = await api.get<VesselVisit[]>(this.basePath, {
      params: { representativeId },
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

  async update(id: number, data: UpdateVesselVisitData, representativeId: number): Promise<VesselVisit> {
    const response = await api.patch<VesselVisit>(
      `${this.basePath}/${id}`,
      data,
      { params: { representativeId } }
    );
    return response.data;
  }

  async submit(id: number, representativeId: number): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/submit`,
      null,
      { params: { representativeId } }
    );
    return response.data;
  }

  async approve(id: number, data: ApproveVesselVisitData, officerId: number): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/approve`,
      data,
      { params: { officerId } }
    );
    return response.data;
  }

  async reject(id: number, data: RejectVesselVisitData, officerId: number): Promise<VesselVisit> {
    const response = await api.post<VesselVisit>(
      `${this.basePath}/${id}/reject`,
      data,
      { params: { officerId } }
    );
    return response.data;
  }
}

