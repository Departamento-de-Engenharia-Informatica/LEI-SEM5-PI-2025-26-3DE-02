import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export class GetAllVesselRecordsUseCase {
  constructor(private repository: IVesselRecordRepository) {}

  async execute(): Promise<VesselRecord[]> {
    return await this.repository.findAll();
  }
}