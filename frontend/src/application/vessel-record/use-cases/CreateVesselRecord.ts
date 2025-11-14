import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export class CreateVesselRecordUseCase {
  constructor(private repository: IVesselRecordRepository) {}

  async execute(vesselRecord: VesselRecord): Promise<VesselRecord> {
    return await this.repository.create(vesselRecord);
  }
}

