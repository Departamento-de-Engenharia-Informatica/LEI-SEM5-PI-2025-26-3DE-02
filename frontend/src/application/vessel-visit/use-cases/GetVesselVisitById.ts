import { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class GetVesselVisitByIdUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(id: number): Promise<VesselVisit> {
    return await this.repository.getById(id);
  }
}

