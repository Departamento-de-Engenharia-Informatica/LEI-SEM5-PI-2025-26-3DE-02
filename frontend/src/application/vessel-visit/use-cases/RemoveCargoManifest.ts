import { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit, ManifestType } from '@/domain/vessel-visit/entities/VesselVisit';

export class RemoveCargoManifestUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(vesselVisitId: number, manifestType: ManifestType): Promise<VesselVisit> {
    return await this.repository.removeCargoManifest(vesselVisitId, manifestType);
  }
}
