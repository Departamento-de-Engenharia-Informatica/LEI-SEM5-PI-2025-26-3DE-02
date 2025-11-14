import api from "@/infrastructure/api";
import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export class VesselRecordApiRepository implements IVesselRecordRepository {
  private readonly basePath = "/vessel-record";

  async findAll(): Promise<VesselRecord[]> {
    const response = await api.get(this.basePath);
    return response.data;
  }

  async findByImo(imoNumber: string): Promise<VesselRecord> {
    const response = await api.get(`${this.basePath}/${imoNumber}`);
    return response.data;
  }

  async create(vesselRecord: VesselRecord): Promise<VesselRecord> {
    const response = await api.post(this.basePath, vesselRecord);
    return response.data;
  }

  async update(vesselRecord: VesselRecord): Promise<VesselRecord> {
    if (!vesselRecord.imoNumber) throw new Error("Vessel Record IMO Number is required for update");
    const response = await api.put(`${this.basePath}/${vesselRecord.imoNumber}`, vesselRecord);
    return response.data;
  }

  async delete(imoNumber: string): Promise<void> {
    await api.delete(`${this.basePath}/${imoNumber}`);
  }
}

