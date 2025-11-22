import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AuthApiRepository } from './AuthApiRepository';
import api from '@/infrastructure/api';
import { getApiBaseUrl } from '@/config/environment';

// Mock api
vi.mock('@/infrastructure/api', () => ({
    default: {
        post: vi.fn(),
    },
}));

// Mock config
vi.mock('@/config/environment', () => ({
    getApiBaseUrl: vi.fn(() => 'http://localhost:3000'),
}));

describe('AuthApiRepository', () => {
    let repository: AuthApiRepository;
    const originalLocation = window.location;

    beforeEach(() => {
        repository = new AuthApiRepository();
        vi.clearAllMocks();

        // Mock window.location
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: { href: '' },
        });
    });

    afterEach(() => {
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        });
    });

    describe('loginWithGoogle', () => {
        it('should redirect to correct URL', () => {
            repository.loginWithGoogle();
            expect(window.location.href).toBe('http://localhost:3000/auth/login/google');
        });
    });

    describe('refreshToken', () => {
        it('should call api.post with correct URL and data', async () => {
            const request = { refreshToken: 'test-token' };
            const response = { data: { accessToken: 'new-token' } };
            // @ts-ignore
            api.post.mockResolvedValue(response);

            const result = await repository.refreshToken(request);
            expect(api.post).toHaveBeenCalledWith('/auth/refresh', request);
            expect(result).toEqual(response.data);
        });
    });

    describe('logout', () => {
        it('should call api.post with correct URL and data', async () => {
            const request = { refreshToken: 'test-token' };
            // @ts-ignore
            api.post.mockResolvedValue({});

            await repository.logout(request);
            expect(api.post).toHaveBeenCalledWith('/auth/logout', request);
        });

        it('should handle errors gracefully', async () => {
            const request = { refreshToken: 'test-token' };
            // @ts-ignore
            api.post.mockRejectedValue(new Error('Network error'));
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            await repository.logout(request);
            expect(api.post).toHaveBeenCalledWith('/auth/logout', request);
            expect(consoleSpy).toHaveBeenCalled();
        });
    });

    describe('revokeAllTokens', () => {
        it('should call api.post with correct URL', async () => {
            const userId = 'user-123';
            // @ts-ignore
            api.post.mockResolvedValue({});

            await repository.revokeAllTokens(userId);
            expect(api.post).toHaveBeenCalledWith(`/auth/revoke-all?userId=${userId}`);
        });
    });
});
