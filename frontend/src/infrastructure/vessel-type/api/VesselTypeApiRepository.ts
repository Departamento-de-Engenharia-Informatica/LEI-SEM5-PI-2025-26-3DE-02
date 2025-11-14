import api from "@/infrastructure/api";
import { IVesselTypeRepository, VesselType } from '@/modules/vessel-type';

export class VesselTypeApiRepository implements IVesselTypeRepository {
  private readonly basePath = "/vessel-type";

  async findAll(): Promise<VesselType[]> {
    const response = await api.get(this.basePath);
    return response.data;
  }

  async findById(id: number): Promise<VesselType> {
    const response = await api.get(`${this.basePath}/${id}`);
    return response.data;
  }

  async create(vesselType: VesselType): Promise<VesselType> {
    const response = await api.post(this.basePath, vesselType);
    return response.data;
  }

  async update(vesselType: VesselType): Promise<VesselType> {
    if (!vesselType.id) throw new Error("Vessel Type ID is required for update");
    const response = await api.put(`${this.basePath}/${vesselType.id}`, vesselType);
    return response.data;
  }

  async delete(id: number): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }
}

