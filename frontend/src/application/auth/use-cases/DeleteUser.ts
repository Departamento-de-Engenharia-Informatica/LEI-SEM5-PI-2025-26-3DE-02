import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';

export class DeleteUserUseCase {
  constructor(private readonly repository: IUserManagementRepository) {}

  async execute(id: string): Promise<void> {
    return await this.repository.deleteUser(id);
  }
}
