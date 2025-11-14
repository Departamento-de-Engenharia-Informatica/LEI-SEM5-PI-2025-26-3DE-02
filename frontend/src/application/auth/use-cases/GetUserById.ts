import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';
import { UserManagement } from '@/domain/auth/entities/UserManagement';

export class GetUserByIdUseCase {
  constructor(private readonly repository: IUserManagementRepository) {}

  async execute(id: string): Promise<UserManagement> {
    return await this.repository.getUserById(id);
  }
}
