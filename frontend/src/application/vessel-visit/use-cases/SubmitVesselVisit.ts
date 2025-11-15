import { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class SubmitVesselVisitUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(id: number, representativeId: number): Promise<VesselVisit> {
    return await this.repository.submit(id, representativeId);
  }
}

