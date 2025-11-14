/**
 * Qualification Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  Qualification,
  QualificationMetadata,
  QualificationIdentifiers,
} from '@/domain/qualification/entities/Qualification';
export type { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
export {
  qualificationValidationSchema,
  qualificationDefaultValues,
} from '@/domain/qualification/validation/qualificationValidation';
export type { QualificationValidationData } from '@/domain/qualification/validation/qualificationValidation';

// Application Layer
export { GetAllQualificationsUseCase } from '@/application/qualification/use-cases/GetAllQualifications';
export { GetQualificationByIdUseCase } from '@/application/qualification/use-cases/GetQualificationById';
export { CreateQualificationUseCase } from '@/application/qualification/use-cases/CreateQualification';
export { UpdateQualificationUseCase } from '@/application/qualification/use-cases/UpdateQualification';

// Infrastructure Layer
export { QualificationApiRepository } from '@/infrastructure/qualification/api/QualificationApiRepository';
export { qualificationContainer } from '@/infrastructure/qualification/di/qualificationContainer';

// Presentation Layer - Hooks
export { useQualificationList } from '@/presentation/hooks/qualification/useQualificationList';
export { useQualificationForm } from '@/presentation/hooks/qualification/useQualificationForm';

// Presentation Layer - Components
export { QualificationListHeader } from '@/presentation/components/qualification/QualificationListHeader';
export { QualificationTable } from '@/presentation/components/qualification/QualificationTable';
export { QualificationFormDialog } from '@/presentation/components/qualification/QualificationFormDialog';
export { QualificationFormFields } from '@/presentation/components/qualification/QualificationFormFields';
export { QualificationLoadingState } from '@/presentation/components/qualification/QualificationLoadingState';
export { QualificationErrorState } from '@/presentation/components/qualification/QualificationErrorState';

// Presentation Layer - Pages
export { QualificationsPage } from '@/presentation/pages/qualification/QualificationsPage';

// Default export for the page
export { default } from '@/presentation/pages/qualification/QualificationsPage';

