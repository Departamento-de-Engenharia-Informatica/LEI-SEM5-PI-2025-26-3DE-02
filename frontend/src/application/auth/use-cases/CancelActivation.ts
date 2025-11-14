import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';

export class CancelActivation {
  constructor(private readonly userManagementRepository: IUserManagementRepository) {}

  async execute(userId: string): Promise<void> {
    await this.userManagementRepository.cancelActivation(userId);
  }
}
