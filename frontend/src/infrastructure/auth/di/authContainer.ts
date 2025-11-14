import {
  AuthApiRepository,
  LoginWithGoogleUseCase,
  RefreshTokenUseCase,
  LogoutUseCase,
  RevokeAllTokensUseCase
} from '@/modules/auth';

// Singleton instances
const authRepository = new AuthApiRepository();

// Use case factories
export const authContainer = {
  loginWithGoogleUseCase: () => new LoginWithGoogleUseCase(authRepository),
  refreshTokenUseCase: () => new RefreshTokenUseCase(authRepository),
  logoutUseCase: () => new LogoutUseCase(authRepository),
  revokeAllTokensUseCase: () => new RevokeAllTokensUseCase(authRepository),
};
