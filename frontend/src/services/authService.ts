import api from "@/infrastructure/api";
import { AuthResponse, RefreshTokenRequest } from '@/domain/auth/entities/User'

export const authService = {
  /**
   * Refresh the access token using the refresh token
   */
  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/refresh', {
      refreshToken
    } as RefreshTokenRequest)
    return response.data
  },

  /**
   * Logout and revoke the refresh token
   */
  async logout(refreshToken: string): Promise<void> {
    try {
      await api.post('/auth/logout', {
        refreshToken
      } as RefreshTokenRequest)
    } catch (error) {
      // Ignore errors during logout
      console.error('Error during logout:', error)
    }
  },

  /**
   * Revoke all tokens for the current user
   */
  async revokeAllTokens(userId: string): Promise<void> {
    await api.post(`/auth/revoke-all?userId=${userId}`)
  }
}

export default authService
