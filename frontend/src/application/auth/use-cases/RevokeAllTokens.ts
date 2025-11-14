import { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';

export class RevokeAllTokensUseCase {
  constructor(private repository: IAuthRepository) {}

  async execute(userId: string): Promise<void> {
    await this.repository.revokeAllTokens(userId);
  }
}
