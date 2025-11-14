import {
  VesselTypeApiRepository,
  GetVesselTypeByIdUseCase,
  GetAllVesselTypesUseCase,
  CreateVesselTypeUseCase,
  UpdateVesselTypeUseCase
} from '@/modules/vessel-type';

// Singleton instances
const vesselTypeRepository = new VesselTypeApiRepository();

// Use case factories
export const vesselTypeContainer = {
  getAllVesselTypesUseCase: () => new GetAllVesselTypesUseCase(vesselTypeRepository),
  createVesselTypeUseCase: () => new CreateVesselTypeUseCase(vesselTypeRepository),
  updateVesselTypeUseCase: () => new UpdateVesselTypeUseCase(vesselTypeRepository),
  getVesselTypeByIdUseCase: () => new GetVesselTypeByIdUseCase(vesselTypeRepository),
};

