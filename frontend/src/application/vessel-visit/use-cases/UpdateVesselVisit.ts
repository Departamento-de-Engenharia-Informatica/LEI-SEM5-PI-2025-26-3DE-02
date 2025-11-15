import { IVesselVisitRepository, UpdateVesselVisitData } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class UpdateVesselVisitUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(id: number, data: UpdateVesselVisitData, representativeId: number): Promise<VesselVisit> {
    return await this.repository.update(id, data, representativeId);
  }
}

