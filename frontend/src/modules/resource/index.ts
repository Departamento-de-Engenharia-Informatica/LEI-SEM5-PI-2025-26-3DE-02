/**
 * Resource Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  Resource,
  ResourceKind,
  ResourceStatus,
  ResourceCapacity,
  ResourceRequirements,
} from '@/domain/resource/entities/Resource';
export type { IResourceRepository } from '@/domain/resource/repositories/IResourceRepository';
export {
  resourceValidationSchema,
  resourceDefaultValues,
} from '@/domain/resource/validation/resourceValidation';
export type { ResourceValidationData } from '@/domain/resource/validation/resourceValidation';

// Application Layer
export { GetAllResourcesUseCase } from '@/application/resource/use-cases/GetAllResources';
export { GetResourceByIdUseCase } from '@/application/resource/use-cases/GetResourceById';
export { CreateResourceUseCase } from '@/application/resource/use-cases/CreateResource';
export { UpdateResourceUseCase } from '@/application/resource/use-cases/UpdateResource';
export { ChangeResourceStatusUseCase } from '@/application/resource/use-cases/ChangeResourceStatus';

// Infrastructure Layer
export { ResourceApiRepository } from '@/infrastructure/resource/api/ResourceApiRepository';
export { resourceContainer } from '@/infrastructure/resource/di/resourceContainer';

// Presentation Layer - Hooks
export { useResourceList } from '@/presentation/hooks/resource/useResourceList';
export { useResourceForm } from '@/presentation/hooks/resource/useResourceForm';

// Presentation Layer - Components
export { ResourceListHeader } from '@/presentation/components/resource/ResourceListHeader';
export { ResourceTable } from '@/presentation/components/resource/ResourceTable';
export { ResourceFormDialog } from '@/presentation/components/resource/ResourceFormDialog';
export { ResourceFormFields } from '@/presentation/components/resource/ResourceFormFields';
export { ResourceLoadingState } from '@/presentation/components/resource/ResourceLoadingState';
export { ResourceErrorState } from '@/presentation/components/resource/ResourceErrorState';

// Presentation Layer - Pages
export { ResourcesPage } from '@/presentation/pages/resource/ResourcesPage';

// Default export for the page
export { default } from '@/presentation/pages/resource/ResourcesPage';

