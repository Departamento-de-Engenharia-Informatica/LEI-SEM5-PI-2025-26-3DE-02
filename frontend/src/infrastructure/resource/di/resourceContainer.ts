import {
  ResourceApiRepository,
  GetResourceByIdUseCase,
  GetAllResourcesUseCase,
  CreateResourceUseCase,
  UpdateResourceUseCase,
  ChangeResourceStatusUseCase
} from '@/modules/resource';

// Singleton instances
const resourceRepository = new ResourceApiRepository();

// Use case factories
export const resourceContainer = {
  getAllResourcesUseCase: () => new GetAllResourcesUseCase(resourceRepository),
  createResourceUseCase: () => new CreateResourceUseCase(resourceRepository),
  updateResourceUseCase: () => new UpdateResourceUseCase(resourceRepository),
  getResourceByIdUseCase: () => new GetResourceByIdUseCase(resourceRepository),
  changeResourceStatusUseCase: () => new ChangeResourceStatusUseCase(resourceRepository),
};

