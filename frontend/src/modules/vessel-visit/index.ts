/**
 * Vessel Visit Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  VesselVisit,
  CrewMember,
  Container,
  CargoManifest,
  VesselVisitDecision,
} from '@/domain/vessel-visit/entities/VesselVisit';
export { VesselVisitStatus, ManifestType, DecisionType, CargoType } from '@/domain/vessel-visit/entities/VesselVisit';
export type { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
export type {
  CreateVesselVisitData,
  UpdateVesselVisitData,
  ApproveVesselVisitData,
  RejectVesselVisitData,
} from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
export {
  vesselVisitValidationSchema,
  vesselVisitDefaultValues,
  crewMemberSchema,
  containerSchema,
  cargoManifestSchema,
  approveVesselVisitSchema,
  rejectVesselVisitSchema,
} from '@/domain/vessel-visit/validation/vesselVisitValidation';
export type { VesselVisitValidationData } from '@/domain/vessel-visit/validation/vesselVisitValidation';

// Application Layer
export { GetAllVesselVisitsUseCase } from '@/application/vessel-visit/use-cases/GetAllVesselVisits';
export { GetVesselVisitByIdUseCase } from '@/application/vessel-visit/use-cases/GetVesselVisitById';
export { CreateVesselVisitUseCase } from '@/application/vessel-visit/use-cases/CreateVesselVisit';
export { UpdateVesselVisitUseCase } from '@/application/vessel-visit/use-cases/UpdateVesselVisit';
export { SubmitVesselVisitUseCase } from '@/application/vessel-visit/use-cases/SubmitVesselVisit';
export { ApproveVesselVisitUseCase } from '@/application/vessel-visit/use-cases/ApproveVesselVisit';
export { RejectVesselVisitUseCase } from '@/application/vessel-visit/use-cases/RejectVesselVisit';

// Infrastructure Layer
export { VesselVisitApiRepository } from '@/infrastructure/vessel-visit/api/VesselVisitApiRepository';
export { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';

// Presentation Layer - Hooks
export { useVesselVisitList } from '@/presentation/hooks/vessel-visit/useVesselVisitList';
export { useVesselVisitForm } from '@/presentation/hooks/vessel-visit/useVesselVisitForm';

// Presentation Layer - Components
export { VesselVisitListHeader } from '@/presentation/components/vessel-visit/VesselVisitListHeader';
export { VesselVisitTable } from '@/presentation/components/vessel-visit/VesselVisitTable';
export { VesselVisitFormDialog } from '@/presentation/components/vessel-visit/VesselVisitFormDialog';
export { VesselVisitFormFields } from '@/presentation/components/vessel-visit/VesselVisitFormFields';
export { VesselVisitLoadingState } from '@/presentation/components/vessel-visit/VesselVisitLoadingState';
export { VesselVisitErrorState } from '@/presentation/components/vessel-visit/VesselVisitErrorState';
export { CrewMemberFields } from '@/presentation/components/vessel-visit/CrewMemberFields';
export { CargoManifestFields } from '@/presentation/components/vessel-visit/CargoManifestFields';
export { ManageCrewMembersDialog } from '@/presentation/components/vessel-visit/ManageCrewMembersDialog';
export { ManageCargoManifestsDialog } from '@/presentation/components/vessel-visit/ManageCargoManifestsDialog';
export { VesselVisitDecisionDialog } from '@/presentation/components/vessel-visit/VesselVisitDecisionDialog';

// Presentation Layer - Pages
export { VesselVisitsPage } from '@/presentation/pages/vessel-visit/VesselVisitsPage';

// Default export for the page
export { default } from '@/presentation/pages/vessel-visit/VesselVisitsPage';

