/**
 * User Management Module - Public API
 * Export all public interfaces and components for user role management
 */

// Domain Layer
export type {
  UserManagement,
  UpdateUserRoleRequest,
  CreateUserRequest,
  ActivationLinkRequest,
} from '@/domain/auth/entities/UserManagement';
export type { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';
export {
  userManagementValidationSchema,
  createUserValidationSchema,
  userManagementDefaultValues,
  createUserDefaultValues,
} from '@/domain/auth/validation/userManagementValidation';
export type { 
  UserManagementValidationData,
  CreateUserValidationData,
} from '@/domain/auth/validation/userManagementValidation';

// Application Layer
export { GetAllUsersUseCase } from '@/application/auth/use-cases/GetAllUsers';
export { GetUserByIdUseCase } from '@/application/auth/use-cases/GetUserById';
export { CreateUserUseCase } from '@/application/auth/use-cases/CreateUser';
export { UpdateUserRoleUseCase } from '@/application/auth/use-cases/UpdateUserRole';
export { DeleteUserUseCase } from '@/application/auth/use-cases/DeleteUser';

// Infrastructure Layer
export { UserManagementApiRepository } from '@/infrastructure/auth/api/UserManagementApiRepository';
export { userManagementContainer } from '@/infrastructure/auth/di/userManagementContainer';

// Presentation Layer - Hooks
export { useUserManagementList } from '@/presentation/hooks/auth/useUserManagementList';

// Presentation Layer - Components
export { UserManagementListHeader } from '@/presentation/components/auth/UserManagementListHeader';
export { UserManagementTable } from '@/presentation/components/auth/UserManagementTable';
export { UserManagementDialog } from '@/presentation/components/auth/UserManagementDialog';
export { UserManagementLoadingState } from '@/presentation/components/auth/UserManagementLoadingState';
export { UserManagementErrorState } from '@/presentation/components/auth/UserManagementErrorState';

// Presentation Layer - Pages
export { UserManagementPage } from '@/presentation/pages/auth/UserManagementPage';

// Default export for the page
export { default } from '@/presentation/pages/auth/UserManagementPage';
