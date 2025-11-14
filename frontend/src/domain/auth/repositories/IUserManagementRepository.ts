import { UserManagement, UpdateUserRoleRequest, CreateUserRequest } from '../entities/UserManagement';

export interface IUserManagementRepository {
  getAllUsers(): Promise<UserManagement[]>;
  getUserById(id: string): Promise<UserManagement>;
  createUser(request: CreateUserRequest): Promise<UserManagement>;
  updateUserRole(id: string, request: UpdateUserRoleRequest): Promise<UserManagement>;
  deleteUser(id: string): Promise<void>;
  cancelActivation(id: string): Promise<void>;
}
