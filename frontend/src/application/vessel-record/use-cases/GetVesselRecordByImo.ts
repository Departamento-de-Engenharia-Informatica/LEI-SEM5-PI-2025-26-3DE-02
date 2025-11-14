import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export class GetVesselRecordByImoUseCase {
  constructor(private repository: IVesselRecordRepository) {}

  async execute(imoNumber: string): Promise<VesselRecord> {
    if (!imoNumber || imoNumber.trim() === '') {
      throw new Error("Valid Vessel Record IMO Number is required");
    }

    return await this.repository.findByImo(imoNumber);
  }
}

