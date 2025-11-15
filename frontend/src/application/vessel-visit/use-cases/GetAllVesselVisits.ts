import { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class GetAllVesselVisitsUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(): Promise<VesselVisit[]> {
    return await this.repository.getAll();
  }
}