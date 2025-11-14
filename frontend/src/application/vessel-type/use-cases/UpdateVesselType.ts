import { IVesselTypeRepository, VesselType } from '@/modules/vessel-type';

export class UpdateVesselTypeUseCase {
  constructor(private repository: IVesselTypeRepository) {}

  async execute(vesselType: VesselType): Promise<VesselType> {
    if (!vesselType.id) {
      throw new Error("Vessel Type ID is required for update");
    }
    return await this.repository.update(vesselType);
  }
}

