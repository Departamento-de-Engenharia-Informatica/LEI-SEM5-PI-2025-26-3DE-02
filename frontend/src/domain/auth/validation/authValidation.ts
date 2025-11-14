import { z } from 'zod';

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const userIdSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
});

export type RefreshTokenValidationData = z.infer<typeof refreshTokenSchema>;
export type UserIdValidationData = z.infer<typeof userIdSchema>;
