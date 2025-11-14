import { VesselType } from '@/modules/vessel-type';

export interface IVesselTypeRepository {
  findAll(): Promise<VesselType[]>;
  findById(id: number): Promise<VesselType>;
  create(vesselType: VesselType): Promise<VesselType>;
  update(vesselType: VesselType): Promise<VesselType>;
  delete(id: number): Promise<void>;
}

