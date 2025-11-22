import { describe, it, expect } from 'vitest';
import { refreshTokenSchema, userIdSchema } from './authValidation';

describe('Auth Validation', () => {
    describe('refreshTokenSchema', () => {
        it('should validate correct refresh token', () => {
            const data = { refreshToken: 'valid-token' };
            const result = refreshTokenSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if refresh token is missing', () => {
            const data = {};
            const result = refreshTokenSchema.safeParse(data);
            expect(result.success).toBe(false);
        });

        it('should fail if refresh token is empty', () => {
            const data = { refreshToken: '' };
            const result = refreshTokenSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });

    describe('userIdSchema', () => {
        it('should validate correct user id', () => {
            const data = { userId: 'user-123' };
            const result = userIdSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if user id is missing', () => {
            const data = {};
            const result = userIdSchema.safeParse(data);
            expect(result.success).toBe(false);
        });

        it('should fail if user id is empty', () => {
            const data = { userId: '' };
            const result = userIdSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });
});
