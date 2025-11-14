import {
  RepresentativeApiRepository,
  GetRepresentativeByIdUseCase,
  GetAllRepresentativesUseCase,
  CreateRepresentativeUseCase,
  UpdateRepresentativeUseCase,
  DeactivateRepresentativeUseCase,
  ActivateRepresentativeUseCase
} from '@/modules/representative';

// Singleton instances
const representativeRepository = new RepresentativeApiRepository();

// Use case factories
export const representativeContainer = {
  getAllRepresentativesUseCase: () => new GetAllRepresentativesUseCase(representativeRepository),
  createRepresentativeUseCase: () => new CreateRepresentativeUseCase(representativeRepository),
  updateRepresentativeUseCase: () => new UpdateRepresentativeUseCase(representativeRepository),
  getRepresentativeByIdUseCase: () => new GetRepresentativeByIdUseCase(representativeRepository),
  deactivateRepresentativeUseCase: () => new DeactivateRepresentativeUseCase(representativeRepository),
  activateRepresentativeUseCase: () => new ActivateRepresentativeUseCase(representativeRepository),
};

