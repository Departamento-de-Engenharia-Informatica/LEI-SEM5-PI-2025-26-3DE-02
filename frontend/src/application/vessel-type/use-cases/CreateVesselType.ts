import { IVesselTypeRepository, VesselType } from '@/modules/vessel-type';

export class CreateVesselTypeUseCase {
  constructor(private repository: IVesselTypeRepository) {}

  async execute(vesselType: VesselType): Promise<VesselType> {
    return await this.repository.create(vesselType);
  }
}

