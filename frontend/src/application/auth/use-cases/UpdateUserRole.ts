import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';
import { UserManagement, UpdateUserRoleRequest } from '@/domain/auth/entities/UserManagement';

export class UpdateUserRoleUseCase {
  constructor(private readonly repository: IUserManagementRepository) {}

  async execute(id: string, request: UpdateUserRoleRequest): Promise<UserManagement> {
    return await this.repository.updateUserRole(id, request);
  }
}
