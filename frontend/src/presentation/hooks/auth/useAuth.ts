/**
 * Presentation Layer - Custom Hook for Authentication
 * Manages authentication state and operations
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { authContainer } from '@/infrastructure/auth/di/authContainer';
import { User, AuthResponse, TokenData } from '@/domain/auth/entities/User';

const STORAGE_TOKEN_KEY = 'auth_tokens';
const STORAGE_USER_KEY = 'auth_user';
const STORAGE_POLICY_KEY = 'privacy_policy_status';

// Token management utilities
export const getTokenData = (): TokenData | null => {
    try {
        const tokenStr = localStorage.getItem(STORAGE_TOKEN_KEY);
        if (!tokenStr) return null;
        return JSON.parse(tokenStr) as TokenData;
    } catch {
        return null;
    }
};

export const saveTokenData = (tokenData: TokenData) => {
    localStorage.setItem(STORAGE_TOKEN_KEY, JSON.stringify(tokenData));
};

export const clearAuthData = () => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_POLICY_KEY);
};

export function useAuth() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    // Initialize from localStorage
    useEffect(() => {
        try {
            const tokenData = getTokenData();
            const userJson = localStorage.getItem(STORAGE_USER_KEY);

            if (tokenData && userJson) {
                const userData = JSON.parse(userJson);

                // Check if refresh token is still valid
                if (Date.now() < tokenData.refreshTokenExpiresAt) {
                    setUser(userData);
                    setIsAuthenticated(true);
                } else {
                    // Refresh token expired, clear everything
                    clearAuthData();
                }
            }
        } catch (err) {
            console.error('Error loading auth data:', err);
            clearAuthData();
        } finally {
            setIsLoading(false);
        }
    }, []);

    const loginWithGoogle = useCallback(() => {
        authContainer.loginWithGoogleUseCase().execute();
    }, []);
    
    const handleGoogleCallback = useCallback((authResponse: AuthResponse) => {
        try {
            console.log('useAuth: Saving auth data...', { user: authResponse.user });

            // Calculate expiration timestamps
            const now = Date.now();
            const tokenData: TokenData = {
                accessToken: authResponse.accessToken,
                refreshToken: authResponse.refreshToken,
                accessTokenExpiresAt: now + authResponse.accessTokenExpiresIn * 1000,
                refreshTokenExpiresAt: now + authResponse.refreshTokenExpiresIn * 1000
            };

            saveTokenData(tokenData);
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(authResponse.user));
            if (authResponse.privacyPolicy) {
                localStorage.setItem(STORAGE_POLICY_KEY, JSON.stringify(authResponse.privacyPolicy));
            } else {
                localStorage.removeItem(STORAGE_POLICY_KEY);
            }

            setUser(authResponse.user);
            setIsAuthenticated(true);

            console.log('useAuth: Auth state updated, navigating to /');
            navigate('/', { replace: true });
        } catch (err) {
            console.error('useAuth: Error saving auth data:', err);
        }
    }, [navigate]);
    
    const logout = useCallback(async () => {
        try {
            const tokenData = getTokenData();
            if (tokenData) {
                // Call logout use case to revoke refresh token
                await authContainer.logoutUseCase().execute({
                    refreshToken: tokenData.refreshToken
                });
            }
        } catch (err) {
            console.error('Error during logout:', err);
        } finally {
            clearAuthData();
            setUser(null);
            setIsAuthenticated(false);
            navigate('/login');
        }
    }, [navigate]);

    return {
        isAuthenticated,
        user,
        isLoading,
        loginWithGoogle,
        handleGoogleCallback,
        logout,
    };
}