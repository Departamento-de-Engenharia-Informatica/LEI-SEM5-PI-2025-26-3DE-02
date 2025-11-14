import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';
import { UserManagement } from '@/domain/auth/entities/UserManagement';

export class GetAllUsersUseCase {
  constructor(private readonly repository: IUserManagementRepository) {}

  async execute(): Promise<UserManagement[]> {
    return await this.repository.getAllUsers();
  }
}
