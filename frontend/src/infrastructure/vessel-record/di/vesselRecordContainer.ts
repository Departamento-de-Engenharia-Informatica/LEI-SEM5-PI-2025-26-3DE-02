import {
  VesselRecordApiRepository,
  GetVesselRecordByImoUseCase,
  GetAllVesselRecordsUseCase,
  CreateVesselRecordUseCase,
  UpdateVesselRecordUseCase
} from '@/modules/vessel-record';

// Singleton instances
const vesselRecordRepository = new VesselRecordApiRepository();

// Use case factories
export const vesselRecordContainer = {
  getAllVesselRecordsUseCase: () => new GetAllVesselRecordsUseCase(vesselRecordRepository),
  createVesselRecordUseCase: () => new CreateVesselRecordUseCase(vesselRecordRepository),
  updateVesselRecordUseCase: () => new UpdateVesselRecordUseCase(vesselRecordRepository),
  getVesselRecordByImoUseCase: () => new GetVesselRecordByImoUseCase(vesselRecordRepository),
};

