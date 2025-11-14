/**
 * Organization Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  Organization,
  OrganizationAddress,
  OrganizationIdentifiers,
} from '@/domain/organization/entities/Organization';
export type { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
export {
  organizationValidationSchema,
  organizationDefaultValues,
} from '@/domain/organization/validation/organizationValidation';
export type { OrganizationValidationData } from '@/domain/organization/validation/organizationValidation';

// Application Layer
export { GetAllOrganizationsUseCase } from '@/application/organization/use-cases/GetAllOrganizations';
export { GetOrganizationByIdUseCase } from '@/application/organization/use-cases/GetOrganizationById';
export { CreateOrganizationUseCase } from '@/application/organization/use-cases/CreateOrganization';
export { UpdateOrganizationUseCase } from '@/application/organization/use-cases/UpdateOrganization';
export { AddRepresentativeToOrganizationUseCase } from '@/application/organization/use-cases/AddRepresentativeToOrganization';
export { RemoveRepresentativeFromOrganizationUseCase } from '@/application/organization/use-cases/RemoveRepresentativeFromOrganization';

// Infrastructure Layer
export { OrganizationApiRepository } from '@/infrastructure/organization/api/OrganizationApiRepository';
export { organizationContainer } from '@/infrastructure/organization/di/organizationContainer';

// Presentation Layer - Hooks
export { useOrganizationList } from '@/presentation/hooks/organization/useOrganizationList';
export { useOrganizationForm } from '@/presentation/hooks/organization/useOrganizationForm';

// Presentation Layer - Components
export { OrganizationListHeader } from '@/presentation/components/organization/OrganizationListHeader';
export { OrganizationTable } from '@/presentation/components/organization/OrganizationTable';
export { OrganizationFormDialog } from '@/presentation/components/organization/OrganizationFormDialog';
export { OrganizationFormFields } from '@/presentation/components/organization/OrganizationFormFields';
export { OrganizationLoadingState } from '@/presentation/components/organization/OrganizationLoadingState';
export { OrganizationErrorState } from '@/presentation/components/organization/OrganizationErrorState';

// Presentation Layer - Pages
export { OrganizationsPage } from '@/presentation/pages/organization/OrganizationsPage';

// Default export for the page
export { default } from '@/presentation/pages/organization/OrganizationsPage';

