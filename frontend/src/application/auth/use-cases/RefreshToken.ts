import { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';
import { AuthResponse, RefreshTokenRequest } from '@/domain/auth/entities/User';

export class RefreshTokenUseCase {
  constructor(private repository: IAuthRepository) {}

  async execute(request: RefreshTokenRequest): Promise<AuthResponse> {
    return await this.repository.refreshToken(request);
  }
}
