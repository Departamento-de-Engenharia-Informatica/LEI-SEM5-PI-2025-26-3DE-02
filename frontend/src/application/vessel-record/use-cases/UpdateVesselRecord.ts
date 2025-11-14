import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export class UpdateVesselRecordUseCase {
  constructor(private repository: IVesselRecordRepository) {}

  async execute(vesselRecord: VesselRecord): Promise<VesselRecord> {
    if (!vesselRecord.imoNumber) {
      throw new Error("Vessel Record IMO Number is required for update");
    }
    return await this.repository.update(vesselRecord);
  }
}

