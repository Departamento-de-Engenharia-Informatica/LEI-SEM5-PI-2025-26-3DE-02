import { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';
import { RefreshTokenRequest } from '@/domain/auth/entities/User';

export class LogoutUseCase {
  constructor(private repository: IAuthRepository) {}

  async execute(request: RefreshTokenRequest): Promise<void> {
    await this.repository.logout(request);
  }
}
