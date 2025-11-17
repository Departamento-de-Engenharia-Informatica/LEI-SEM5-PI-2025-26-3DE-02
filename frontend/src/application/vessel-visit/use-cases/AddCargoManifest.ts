import { IVesselVisitRepository, CreateCargoManifestData } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class AddCargoManifestUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(vesselVisitId: number, manifest: CreateCargoManifestData): Promise<VesselVisit> {
    return await this.repository.addCargoManifest(vesselVisitId, manifest);
  }
}
