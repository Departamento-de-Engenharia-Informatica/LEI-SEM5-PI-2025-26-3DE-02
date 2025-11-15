import { IVesselVisitRepository, RejectVesselVisitData } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class RejectVesselVisitUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(id: number, data: RejectVesselVisitData, officerId: number): Promise<VesselVisit> {
    return await this.repository.reject(id, data, officerId);
  }
}

