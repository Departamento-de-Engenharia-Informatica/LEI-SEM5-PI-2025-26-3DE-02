/**
 * Vessel Type Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  VesselType,
  VesselTypeDimensions,
  VesselTypeCargoConfiguration,
} from '@/domain/vessel-type/entities/VesselType';
export type { IVesselTypeRepository } from '@/domain/vessel-type/repositories/IVesselTypeRepository';
export {
  vesselTypeValidationSchema,
  vesselTypeDefaultValues,
} from '@/domain/vessel-type/validation/vesselTypeValidation';
export type { VesselTypeValidationData } from '@/domain/vessel-type/validation/vesselTypeValidation';

// Application Layer
export { GetAllVesselTypesUseCase } from '@/application/vessel-type/use-cases/GetAllVesselTypes';
export { GetVesselTypeByIdUseCase } from '@/application/vessel-type/use-cases/GetVesselTypeById';
export { CreateVesselTypeUseCase } from '@/application/vessel-type/use-cases/CreateVesselType';
export { UpdateVesselTypeUseCase } from '@/application/vessel-type/use-cases/UpdateVesselType';

// Infrastructure Layer
export { VesselTypeApiRepository } from '@/infrastructure/vessel-type/api/VesselTypeApiRepository';
export { vesselTypeContainer } from '@/infrastructure/vessel-type/di/vesselTypeContainer';

// Presentation Layer - Hooks
export { useVesselTypeList } from '@/presentation/hooks/vessel-type/useVesselTypeList';
export { useVesselTypeForm } from '@/presentation/hooks/vessel-type/useVesselTypeForm';

// Presentation Layer - Components
export { VesselTypeListHeader } from '@/presentation/components/vessel-type/VesselTypeListHeader';
export { VesselTypeTable } from '@/presentation/components/vessel-type/VesselTypeTable';
export { VesselTypeFormDialog } from '@/presentation/components/vessel-type/VesselTypeFormDialog';
export { VesselTypeFormFields } from '@/presentation/components/vessel-type/VesselTypeFormFields';
export { VesselTypeLoadingState } from '@/presentation/components/vessel-type/VesselTypeLoadingState';
export { VesselTypeErrorState } from '@/presentation/components/vessel-type/VesselTypeErrorState';

// Presentation Layer - Pages
export { VesselTypesPage } from '@/presentation/pages/vessel-type/VesselTypesPage';

// Default export for the page
export { default } from '@/presentation/pages/vessel-type/VesselTypesPage';
