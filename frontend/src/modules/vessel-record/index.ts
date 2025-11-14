/**
 * Vessel Record Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  VesselRecord,
  VesselRecordDimensions,
  VesselRecordOwnership,
} from '@/domain/vessel-record/entities/VesselRecord';
export type { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
export {
  vesselRecordValidationSchema,
  vesselRecordDefaultValues,
} from '@/domain/vessel-record/validation/vesselRecordValidation';
export type { VesselRecordValidationData } from '@/domain/vessel-record/validation/vesselRecordValidation';

// Application Layer
export { GetAllVesselRecordsUseCase } from '@/application/vessel-record/use-cases/GetAllVesselRecords';
export { GetVesselRecordByImoUseCase } from '@/application/vessel-record/use-cases/GetVesselRecordByImo';
export { CreateVesselRecordUseCase } from '@/application/vessel-record/use-cases/CreateVesselRecord';
export { UpdateVesselRecordUseCase } from '@/application/vessel-record/use-cases/UpdateVesselRecord';

// Infrastructure Layer
export { VesselRecordApiRepository } from '@/infrastructure/vessel-record/api/VesselRecordApiRepository';
export { vesselRecordContainer } from '@/infrastructure/vessel-record/di/vesselRecordContainer';

// Presentation Layer - Hooks
export { useVesselRecordList } from '@/presentation/hooks/vessel-record/useVesselRecordList';
export { useVesselRecordForm } from '@/presentation/hooks/vessel-record/useVesselRecordForm';

// Presentation Layer - Components
export { VesselRecordListHeader } from '@/presentation/components/vessel-record/VesselRecordListHeader';
export { VesselRecordTable } from '@/presentation/components/vessel-record/VesselRecordTable';
export { VesselRecordFormDialog } from '@/presentation/components/vessel-record/VesselRecordFormDialog';
export { VesselRecordFormFields } from '@/presentation/components/vessel-record/VesselRecordFormFields';
export { VesselRecordLoadingState } from '@/presentation/components/vessel-record/VesselRecordLoadingState';
export { VesselRecordErrorState } from '@/presentation/components/vessel-record/VesselRecordErrorState';

// Presentation Layer - Pages
export { VesselRecordsPage } from '@/presentation/pages/vessel-record/VesselRecordsPage';

// Default export for the page
export { default } from '@/presentation/pages/vessel-record/VesselRecordsPage';

