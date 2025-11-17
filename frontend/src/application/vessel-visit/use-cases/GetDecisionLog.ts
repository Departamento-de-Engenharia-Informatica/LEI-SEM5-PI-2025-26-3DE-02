import { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class GetDecisionLogUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(vesselVisitId: number): Promise<VesselVisit['decisionLog']> {
    return await this.repository.getDecisionLog(vesselVisitId);
  }
}
