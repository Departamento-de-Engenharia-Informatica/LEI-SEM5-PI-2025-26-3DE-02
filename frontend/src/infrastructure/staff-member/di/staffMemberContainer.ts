import {
  StaffMemberApiRepository,
  GetStaffMemberByIdUseCase,
  GetAllStaffMembersUseCase,
  CreateStaffMemberUseCase,
  UpdateStaffMemberUseCase,
  DeactivateStaffMemberUseCase,
  ActivateStaffMemberUseCase
} from '@/modules/staff-member';

// Singleton instances
const staffMemberRepository = new StaffMemberApiRepository();

// Use case factories
export const staffMemberContainer = {
  getAllStaffMembersUseCase: () => new GetAllStaffMembersUseCase(staffMemberRepository),
  createStaffMemberUseCase: () => new CreateStaffMemberUseCase(staffMemberRepository),
  updateStaffMemberUseCase: () => new UpdateStaffMemberUseCase(staffMemberRepository),
  getStaffMemberByIdUseCase: () => new GetStaffMemberByIdUseCase(staffMemberRepository),
  deactivateStaffMemberUseCase: () => new DeactivateStaffMemberUseCase(staffMemberRepository),
  activateStaffMemberUseCase: () => new ActivateStaffMemberUseCase(staffMemberRepository),
};

