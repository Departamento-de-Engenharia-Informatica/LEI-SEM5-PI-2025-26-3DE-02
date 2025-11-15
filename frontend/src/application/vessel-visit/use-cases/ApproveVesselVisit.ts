import { IVesselVisitRepository, ApproveVesselVisitData } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class ApproveVesselVisitUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(id: number, data: ApproveVesselVisitData, officerId: number): Promise<VesselVisit> {
    return await this.repository.approve(id, data, officerId);
  }
}

