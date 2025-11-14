/**
 * Storage Area Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  StorageArea,
  StorageAreaType,
} from '@/domain/storage-area/entities/StorageArea';
export type { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
export {
  storageAreaValidationSchema,
  storageAreaDefaultValues,
} from '@/domain/storage-area/validation/storageAreaValidation';
export type { StorageAreaValidationData } from '@/domain/storage-area/validation/storageAreaValidation';

// Application Layer
export { GetAllStorageAreasUseCase } from '@/application/storage-area/use-cases/GetAllStorageAreas';
export { GetStorageAreaByIdUseCase } from '@/application/storage-area/use-cases/GetStorageAreaById';
export { CreateStorageAreaUseCase } from '@/application/storage-area/use-cases/CreateStorageArea';
export { UpdateStorageAreaUseCase } from '@/application/storage-area/use-cases/UpdateStorageArea';

// Infrastructure Layer
export { StorageAreaApiRepository } from '@/infrastructure/storage-area/api/StorageAreaApiRepository';
export { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer';

// Presentation Layer - Hooks
export { useStorageAreaList } from '@/presentation/hooks/storage-area/useStorageAreaList';
export { useStorageAreaForm } from '@/presentation/hooks/storage-area/useStorageAreaForm';

// Presentation Layer - Components
export { StorageAreaListHeader } from '@/presentation/components/storage-area/StorageAreaListHeader';
export { StorageAreaTable } from '@/presentation/components/storage-area/StorageAreaTable';
export { StorageAreaFormDialog } from '@/presentation/components/storage-area/StorageAreaFormDialog';
export { StorageAreaFormFields } from '@/presentation/components/storage-area/StorageAreaFormFields';
export { StorageAreaLoadingState } from '@/presentation/components/storage-area/StorageAreaLoadingState';
export { StorageAreaErrorState } from '@/presentation/components/storage-area/StorageAreaErrorState';

// Presentation Layer - Pages
export { StorageAreasPage } from '@/presentation/pages/storage-area/StorageAreasPage';

// Default export for the page
export { default } from '@/presentation/pages/storage-area/StorageAreasPage';

