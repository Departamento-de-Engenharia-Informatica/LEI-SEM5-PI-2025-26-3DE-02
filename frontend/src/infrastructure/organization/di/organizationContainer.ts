import {
  OrganizationApiRepository,
  GetOrganizationByIdUseCase,
  GetAllOrganizationsUseCase,
  CreateOrganizationUseCase,
  UpdateOrganizationUseCase,
  AddRepresentativeToOrganizationUseCase,
  RemoveRepresentativeFromOrganizationUseCase
} from '@/modules/organization';

// Singleton instances
const organizationRepository = new OrganizationApiRepository();

// Use case factories
export const organizationContainer = {
  getAllOrganizationsUseCase: () => new GetAllOrganizationsUseCase(organizationRepository),
  createOrganizationUseCase: () => new CreateOrganizationUseCase(organizationRepository),
  updateOrganizationUseCase: () => new UpdateOrganizationUseCase(organizationRepository),
  getOrganizationByIdUseCase: () => new GetOrganizationByIdUseCase(organizationRepository),
  addRepresentativeToOrganizationUseCase: () => new AddRepresentativeToOrganizationUseCase(organizationRepository),
  removeRepresentativeFromOrganizationUseCase: () => new RemoveRepresentativeFromOrganizationUseCase(organizationRepository),
};

