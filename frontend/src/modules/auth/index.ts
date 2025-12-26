/**
 * Auth Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  User,
  Role,
  AuthResponse,
  TokenData,
  RefreshTokenRequest,
} from '@/domain/auth/entities/User';
export type { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';
export {
  refreshTokenSchema,
  userIdSchema,
} from '@/domain/auth/validation/authValidation';
export type {
  RefreshTokenValidationData,
  UserIdValidationData,
} from '@/domain/auth/validation/authValidation';

// Application Layer
export { LoginWithGoogleUseCase } from '@/application/auth/use-cases/LoginWithGoogle';
export { RefreshTokenUseCase } from '@/application/auth/use-cases/RefreshToken';
export { LogoutUseCase } from '@/application/auth/use-cases/Logout';
export { RevokeAllTokensUseCase } from '@/application/auth/use-cases/RevokeAllTokens';

// Infrastructure Layer
export { AuthApiRepository } from '@/infrastructure/auth/api/AuthApiRepository';
export { authContainer } from '@/infrastructure/auth/di/authContainer';

// Presentation Layer - Hooks
export { useAuth } from '@/contexts/AuthContext';
export { getTokenData, saveTokenData, clearAuthData } from '@/presentation/hooks/auth/useAuth';

// Presentation Layer - Pages
export { default as LoginPage } from '@/presentation/pages/auth/LoginPage';
export { default as GoogleCallbackPage } from '@/presentation/pages/auth/GoogleCallbackPage';
export { default as UserManagementPage } from '@/presentation/pages/auth/UserManagementPage';
export { default as ActivationPage } from '@/presentation/pages/auth/ActivationPage';
