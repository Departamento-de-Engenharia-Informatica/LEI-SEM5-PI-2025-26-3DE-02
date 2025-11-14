/**
 * Staff Member Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  StaffMember,
  StaffMemberAvailability,
  StaffMemberContact,
} from '@/domain/staff-member/entities/StaffMember';
export type { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
export {
  staffMemberValidationSchema,
  staffMemberDefaultValues,
} from '@/domain/staff-member/validation/staffMemberValidation';
export type { StaffMemberValidationData } from '@/domain/staff-member/validation/staffMemberValidation';

// Application Layer
export { GetAllStaffMembersUseCase } from '@/application/staff-member/use-cases/GetAllStaffMembers';
export { GetStaffMemberByIdUseCase } from '@/application/staff-member/use-cases/GetStaffMemberById';
export { CreateStaffMemberUseCase } from '@/application/staff-member/use-cases/CreateStaffMember';
export { UpdateStaffMemberUseCase } from '@/application/staff-member/use-cases/UpdateStaffMember';
export { DeactivateStaffMemberUseCase } from '@/application/staff-member/use-cases/DeactivateStaffMember';
export { ActivateStaffMemberUseCase } from '@/application/staff-member/use-cases/ActivateStaffMember';

// Infrastructure Layer
export { StaffMemberApiRepository } from '@/infrastructure/staff-member/api/StaffMemberApiRepository';
export { staffMemberContainer } from '@/infrastructure/staff-member/di/staffMemberContainer';

// Presentation Layer - Hooks
export { useStaffMemberList } from '@/presentation/hooks/staff-member/useStaffMemberList';
export { useStaffMemberForm } from '@/presentation/hooks/staff-member/useStaffMemberForm';

// Presentation Layer - Components
export { StaffMemberListHeader } from '@/presentation/components/staff-member/StaffMemberListHeader';
export { StaffMemberTable } from '@/presentation/components/staff-member/StaffMemberTable';
export { StaffMemberFormDialog } from '@/presentation/components/staff-member/StaffMemberFormDialog';
export { StaffMemberFormFields } from '@/presentation/components/staff-member/StaffMemberFormFields';
export { StaffMemberLoadingState } from '@/presentation/components/staff-member/StaffMemberLoadingState';
export { StaffMemberErrorState } from '@/presentation/components/staff-member/StaffMemberErrorState';

// Presentation Layer - Pages
export { StaffMembersPage } from '@/presentation/pages/staff-member/StaffMembersPage';

// Default export for the page
export { default } from '@/presentation/pages/staff-member/StaffMembersPage';

