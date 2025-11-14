import { IVesselTypeRepository, VesselType } from '@/modules/vessel-type';

export class GetAllVesselTypesUseCase {
  constructor(private repository: IVesselTypeRepository) {}

  async execute(): Promise<VesselType[]> {
    return await this.repository.findAll();
  }
}

