import api from "@/infrastructure/api";
import { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';
import { AuthResponse, RefreshTokenRequest } from '@/domain/auth/entities/User';

export class AuthApiRepository implements IAuthRepository {
  private readonly basePath = "/auth";

  loginWithGoogle(): void {
    // Redirect to backend Google OAuth endpoint
    const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    window.location.href = `${backendUrl}/auth/login/google`;
  }

  async refreshToken(request: RefreshTokenRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>(`${this.basePath}/refresh`, request);
    return response.data;
  }

  async logout(request: RefreshTokenRequest): Promise<void> {
    try {
      await api.post(`${this.basePath}/logout`, request);
    } catch (error) {
      // Ignore errors during logout
      console.error('Error during logout:', error);
    }
  }

  async revokeAllTokens(userId: string): Promise<void> {
    await api.post(`${this.basePath}/revoke-all?userId=${userId}`);
  }
}
