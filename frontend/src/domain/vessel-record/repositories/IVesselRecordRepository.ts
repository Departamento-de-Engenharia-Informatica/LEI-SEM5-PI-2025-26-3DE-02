import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export interface IVesselRecordRepository {
  findAll(): Promise<VesselRecord[]>;
  findByImo(imoNumber: string): Promise<VesselRecord>;
  create(vesselRecord: VesselRecord): Promise<VesselRecord>;
  update(vesselRecord: VesselRecord): Promise<VesselRecord>;
  delete(imoNumber: string): Promise<void>;
}

