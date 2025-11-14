import { IVesselTypeRepository, VesselType } from '@/modules/vessel-type';

export class GetVesselTypeByIdUseCase {
  constructor(private repository: IVesselTypeRepository) {}

  async execute(id: number): Promise<VesselType> {
    if (!id || id <= 0) {
      throw new Error("Valid Vessel Type ID is required");
    }

    return await this.repository.findById(id);
  }
}

