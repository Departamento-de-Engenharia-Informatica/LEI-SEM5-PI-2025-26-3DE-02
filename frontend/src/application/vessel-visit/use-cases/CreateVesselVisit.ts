import { IVesselVisitRepository, CreateVesselVisitData } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class CreateVesselVisitUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(data: CreateVesselVisitData): Promise<VesselVisit> {
    return await this.repository.create(data);
  }
}

