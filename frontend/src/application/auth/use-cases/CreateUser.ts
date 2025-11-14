import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';
import { UserManagement, CreateUserRequest } from '@/domain/auth/entities/UserManagement';

export class CreateUserUseCase {
  constructor(private readonly repository: IUserManagementRepository) {}

  async execute(request: CreateUserRequest): Promise<UserManagement> {
    return await this.repository.createUser(request);
  }
}
