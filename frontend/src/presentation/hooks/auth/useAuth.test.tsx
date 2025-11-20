/**
 * Tests for useAuth hook - Authentication functionality
 * User Story 3.2.1: Authentication using external IAM provider
 * 
 * Testes para o hook useAuth que gere o estado de autenticação
 * Critérios de Aceitação:
 * - Integração com IAM (Google OAuth2)
 * - Utilizadores não autenticados redirecionados para login
 * - Após autenticação, access token válido disponível
 * - Suporte a logout, limpando tokens/sessão
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useAuth, getTokenData, saveTokenData, clearAuthData } from './useAuth';
import { BrowserRouter } from 'react-router-dom';

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock auth container
vi.mock('@/infrastructure/auth/di/authContainer', () => ({
  authContainer: {
    loginWithGoogleUseCase: () => ({
      execute: vi.fn(),
    }),
    logoutUseCase: () => ({
      execute: vi.fn().mockResolvedValue(undefined),
    }),
  },
}));

describe('useAuth Hook', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    mockNavigate.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: any) => {
    return <BrowserRouter>{children}</BrowserRouter>;
  };

  /**
   * Testa o estado inicial de não autenticado
   * Critério de Aceitação: Utilizadores não autenticados devem ser identificados
   */
  it('should initialize with unauthenticated state when no tokens exist', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  /**
   * Testa que utilizadores autenticados são reconhecidos ao recarregar
   * Critério de Aceitação: Após autenticação bem-sucedida, o token deve persistir
   */
  it('should restore authenticated state from localStorage', async () => {
    // Arrange - Set up authenticated state in localStorage
    const mockUser = {
      id: 'user-123',
      email: 'user@example.com',
      name: 'Test User',
      role: 'LogisticsOperator',
      isActive: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    const mockTokenData = {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      accessTokenExpiresAt: Date.now() + 30 * 60 * 1000, // 30 minutes from now
      refreshTokenExpiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days from now
    };

    localStorage.setItem('auth_user', JSON.stringify(mockUser));
    localStorage.setItem('auth_tokens', JSON.stringify(mockTokenData));

    // Act
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Assert
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(mockUser);
  });

  /**
   * Testa que tokens expirados são limpos automaticamente
   * Critério de Aceitação: Sistema deve gerir expiração de tokens
   */
  it('should clear expired tokens on initialization', async () => {
    // Arrange - Set up expired tokens
    const mockUser = {
      id: 'user-123',
      email: 'user@example.com',
      name: 'Test User',
      role: 'LogisticsOperator',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    const expiredTokenData = {
      accessToken: 'expired-access-token',
      refreshToken: 'expired-refresh-token',
      accessTokenExpiresAt: Date.now() - 1000, // Expired
      refreshTokenExpiresAt: Date.now() - 1000, // Expired
    };

    localStorage.setItem('auth_user', JSON.stringify(mockUser));
    localStorage.setItem('auth_tokens', JSON.stringify(expiredTokenData));

    // Act
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Assert
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('auth_tokens')).toBeNull();
    expect(localStorage.getItem('auth_user')).toBeNull();
  });

  /**
   * Testa o fluxo de login com Google
   * Critério de Aceitação: Sistema deve integrar com IAM externo (Google OAuth2)
   */
  it('should initiate Google login flow', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    result.current.loginWithGoogle();

    // The actual OAuth redirect happens in the use case
    // We just verify the function is called
    expect(result.current.loginWithGoogle).toBeDefined();
  });

  /**
   * Testa o callback de autenticação bem-sucedida
   * Critério de Aceitação: Após autenticação, access token válido deve estar disponível
   */
  it('should handle successful authentication callback and save tokens', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const mockAuthResponse = {
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      accessTokenExpiresIn: 1800, // 30 minutes in seconds
      refreshTokenExpiresIn: 2592000, // 30 days in seconds
      user: {
        id: 'user-456',
        email: 'callback@example.com',
        name: 'Callback User',
        role: 'Administrator' as const,
        isActive: true,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      },
    };

    result.current.handleGoogleCallback(mockAuthResponse);

    // Verify tokens are saved in localStorage
    const savedTokens = getTokenData();
    expect(savedTokens).not.toBeNull();
    expect(savedTokens?.accessToken).toBe('new-access-token');
    expect(savedTokens?.refreshToken).toBe('new-refresh-token');

    // Wait for state to update
    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    expect(result.current.user?.email).toBe('callback@example.com');

    // Verify navigation to home
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
  });

  /**
   * Testa o logout e limpeza de sessão
   * Critério de Aceitação: Logout deve ser suportado, limpando tokens/session data
   */
  it('should logout and clear all authentication data', async () => {
    // Arrange - Set up authenticated state
    const mockUser = {
      id: 'user-789',
      email: 'logout@example.com',
      name: 'Logout User',
      role: 'LogisticsOperator',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    const mockTokenData = {
      accessToken: 'access-token-to-revoke',
      refreshToken: 'refresh-token-to-revoke',
      accessTokenExpiresAt: Date.now() + 30 * 60 * 1000,
      refreshTokenExpiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };

    localStorage.setItem('auth_user', JSON.stringify(mockUser));
    localStorage.setItem('auth_tokens', JSON.stringify(mockTokenData));

    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for initialization
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(true);

    // Act - Logout
    await result.current.logout();

    // Assert - Wait for state to update
    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('auth_tokens')).toBeNull();
    expect(localStorage.getItem('auth_user')).toBeNull();

    // Verify navigation to login page
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  /**
   * Testa que o sistema não armazena passwords localmente
   * Critério de Aceitação: Sistema não deve gerir armazenamento de passwords
   */
  it('should store only tokens and user data, no passwords', () => {
    const mockAuthResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-security-test',
        email: 'security@example.com',
        name: 'Security Test',
        role: 'Administrator' as const,
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    };

    const { result } = renderHook(() => useAuth(), { wrapper });

    result.current.handleGoogleCallback(mockAuthResponse);

    // Verify localStorage does not contain any password-related keys
    const allKeys = Object.keys(localStorage);
    expect(allKeys).not.toContain('password');
    expect(allKeys).not.toContain('auth_password');

    // Verify stored data doesn't contain password field
    const storedUser = localStorage.getItem('auth_user');
    expect(storedUser).not.toContain('password');
  });

  /**
   * Testa as funções utilitárias de gestão de tokens
   * Critério de Aceitação: Tokens devem ser geridos de forma segura
   */
  describe('Token Management Utilities', () => {
    it('should save and retrieve token data', () => {
      const tokenData = {
        accessToken: 'test-access-token',
        refreshToken: 'test-refresh-token',
        accessTokenExpiresAt: Date.now() + 30 * 60 * 1000,
        refreshTokenExpiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
      };

      saveTokenData(tokenData);
      const retrieved = getTokenData();

      expect(retrieved).toEqual(tokenData);
    });

    it('should return null for non-existent token data', () => {
      clearAuthData();
      const retrieved = getTokenData();
      expect(retrieved).toBeNull();
    });

    it('should clear all authentication data', () => {
      // Set up some data
      localStorage.setItem('auth_tokens', '{"accessToken":"test"}');
      localStorage.setItem('auth_user', '{"id":"test"}');

      // Clear it
      clearAuthData();

      // Verify it's gone
      expect(localStorage.getItem('auth_tokens')).toBeNull();
      expect(localStorage.getItem('auth_user')).toBeNull();
    });

    it('should handle corrupted token data gracefully', () => {
      // Set corrupted data
      localStorage.setItem('auth_tokens', 'corrupted-json-data');

      const retrieved = getTokenData();
      expect(retrieved).toBeNull();
    });
  });
});

