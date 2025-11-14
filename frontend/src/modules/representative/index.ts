/**
 * Representative Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  Representative,
  RepresentativeContactInfo,
  RepresentativeOrganizationInfo,
} from '@/domain/representative/entities/Representative';
export type { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';
export {
  representativeValidationSchema,
  representativeDefaultValues,
} from '@/domain/representative/validation/representativeValidation';
export type { RepresentativeValidationData } from '@/domain/representative/validation/representativeValidation';

// Application Layer
export { GetAllRepresentativesUseCase } from '@/application/representative/use-cases/GetAllRepresentatives';
export { GetRepresentativeByIdUseCase } from '@/application/representative/use-cases/GetRepresentativeById';
export { CreateRepresentativeUseCase } from '@/application/representative/use-cases/CreateRepresentative';
export { UpdateRepresentativeUseCase } from '@/application/representative/use-cases/UpdateRepresentative';
export { DeactivateRepresentativeUseCase } from '@/application/representative/use-cases/DeactivateRepresentative';
export { ActivateRepresentativeUseCase } from '@/application/representative/use-cases/ActivateRepresentative';

// Infrastructure Layer
export { RepresentativeApiRepository } from '@/infrastructure/representative/api/RepresentativeApiRepository';
export { representativeContainer } from '@/infrastructure/representative/di/representativeContainer';

// Presentation Layer - Hooks
export { useRepresentativeList } from '@/presentation/hooks/representative/useRepresentativeList';
export { useRepresentativeForm } from '@/presentation/hooks/representative/useRepresentativeForm';

// Presentation Layer - Components
export { RepresentativeListHeader } from '@/presentation/components/representative/RepresentativeListHeader';
export { RepresentativeTable } from '@/presentation/components/representative/RepresentativeTable';
export { RepresentativeFormDialog } from '@/presentation/components/representative/RepresentativeFormDialog';
export { RepresentativeFormFields } from '@/presentation/components/representative/RepresentativeFormFields';
export { RepresentativeLoadingState } from '@/presentation/components/representative/RepresentativeLoadingState';
export { RepresentativeErrorState } from '@/presentation/components/representative/RepresentativeErrorState';
export { ManageRepresentativesDialog } from '@/presentation/components/representative/ManageRepresentativesDialog';

// Presentation Layer - Pages
export { RepresentativesPage } from '@/presentation/pages/representative/RepresentativesPage';

// Default export for the page
export { default } from '@/presentation/pages/representative/RepresentativesPage';

