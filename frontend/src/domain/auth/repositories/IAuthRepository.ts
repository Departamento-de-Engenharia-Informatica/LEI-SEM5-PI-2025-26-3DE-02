import { AuthResponse, RefreshTokenRequest } from '@/domain/auth/entities/User';

export interface IAuthRepository {
  loginWithGoogle(): void;
  refreshToken(request: RefreshTokenRequest): Promise<AuthResponse>;
  logout(request: RefreshTokenRequest): Promise<void>;
  revokeAllTokens(userId: string): Promise<void>;
}
