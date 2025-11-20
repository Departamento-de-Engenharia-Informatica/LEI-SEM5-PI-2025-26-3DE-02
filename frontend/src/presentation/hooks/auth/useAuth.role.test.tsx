/**
 * Tests for useAuth hook - Role management functionality
 * User Story 3.2.2: Automatic role loading after authentication
 * 
 * Testes para gestão de roles no hook useAuth
 * Critérios de Aceitação:
 * - Role é carregado automaticamente após autenticação
 * - Role persiste em localStorage
 * - Role é incluído no estado do utilizador
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { useAuth } from './useAuth';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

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
   * Testa que role é armazenado após callback de autenticação
   * Critério de Aceitação: Após login IAM, role deve ser carregado e armazenado
   */
  it('should store user role in localStorage after authentication callback', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-123',
        email: 'user@example.com',
        name: 'Test User',
        role: 'LogisticsOperator' as const,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    // Verify role is stored in localStorage
    const storedUser = localStorage.getItem('auth_user');
    expect(storedUser).not.toBeNull();
    const user = JSON.parse(storedUser!);
    expect(user.role).toBe('LogisticsOperator');
    expect(user.email).toBe('user@example.com');
  });

  /**
   * Testa que diferentes roles são corretamente armazenados
   * Critério de Aceitação: Sistema deve suportar todos os roles válidos
   */
  it.each([
    ['Administrator', 'Administrator' as const],
    ['PortAuthorityOfficer', 'PortAuthorityOfficer' as const],
    ['ShippingAgent', 'ShippingAgent' as const],
    ['LogisticsOperator', 'LogisticsOperator' as const],
    ['NoPermission', 'NoPermission' as const],
  ])('should store and restore %s role correctly', async (roleName, role) => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: `user-${roleName}`,
        email: `${roleName.toLowerCase()}@example.com`,
        name: `Test ${roleName}`,
        role,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.user).not.toBeNull();
    });

    expect(result.current.user?.role).toBe(role);
    
    // Verify stored in localStorage
    const storedUser = localStorage.getItem('auth_user');
    const parsed = JSON.parse(storedUser!);
    expect(parsed.role).toBe(role);
  });

  /**
   * Testa que role é restaurado do localStorage ao inicializar
   * Critério de Aceitação: Role deve persistir entre sessões
   */
  it('should restore user role from localStorage on initialization', async () => {
    // Pre-populate localStorage
    const tokenData = {
      accessToken: 'stored-access-token',
      refreshToken: 'stored-refresh-token',
      accessTokenExpiresAt: Date.now() + 1800000,
      refreshTokenExpiresAt: Date.now() + 2592000000,
    };
    
    const userData = {
      id: 'user-stored',
      email: 'stored@example.com',
      name: 'Stored User',
      role: 'Administrator',
      isActive: true,
    };

    localStorage.setItem('auth_tokens', JSON.stringify(tokenData));
    localStorage.setItem('auth_user', JSON.stringify(userData));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).not.toBeNull();
    expect(result.current.user?.role).toBe('Administrator');
    expect(result.current.user?.email).toBe('stored@example.com');
  });

  /**
   * Testa que role é limpo ao fazer logout
   * Critério de Aceitação: Logout deve remover todos os dados de autenticação incluindo role
   */
  it('should clear user role from localStorage on logout', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Setup authenticated state with role
    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-logout',
        email: 'logout@example.com',
        name: 'Logout Test',
        role: 'ShippingAgent' as const,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    // Verify role is stored
    expect(localStorage.getItem('auth_user')).not.toBeNull();

    // Logout
    await result.current.logout();

    // Wait for logout to complete and state to update
    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(false);
    });

    // Verify role is cleared
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(localStorage.getItem('auth_tokens')).toBeNull();
    expect(result.current.user).toBeNull();
  });

  /**
   * Testa que utilizador com NoPermission ainda é autenticado (mas sem acesso)
   * Critério de Aceitação: NoPermission é um role válido para autenticação, mas bloqueia acesso
   */
  it('should authenticate user with NoPermission role but keep role information', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-noperm',
        email: 'noperm@example.com',
        name: 'No Permission User',
        role: 'NoPermission' as const,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    // User is authenticated but has NoPermission role
    expect(result.current.user?.role).toBe('NoPermission');
    expect(result.current.isAuthenticated).toBe(true);
    
    // Role information is preserved for UI to show appropriate message
    const storedUser = localStorage.getItem('auth_user');
    const parsed = JSON.parse(storedUser!);
    expect(parsed.role).toBe('NoPermission');
  });

  /**
   * Testa que isActive é armazenado junto com role
   * Critério de Aceitação: Estado de ativo/inativo deve ser verificado junto com role
   */
  it('should store and check isActive status along with role', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-active',
        email: 'active@example.com',
        name: 'Active User',
        role: 'Administrator' as const,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.user).not.toBeNull();
    });

    expect(result.current.user?.isActive).toBe(true);
    expect(result.current.user?.role).toBe('Administrator');

    const storedUser = localStorage.getItem('auth_user');
    const parsed = JSON.parse(storedUser!);
    expect(parsed.isActive).toBe(true);
    expect(parsed.role).toBe('Administrator');
  });

  /**
   * Testa que utilizador inativo com role válido ainda tem dados preservados
   * Critério de Aceitação: Dados do utilizador incluindo role devem estar disponíveis para mensagens de erro
   */
  it('should preserve inactive user data including role for error messages', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-inactive',
        email: 'inactive@example.com',
        name: 'Inactive User',
        role: 'LogisticsOperator' as const,
        isActive: false,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.user).not.toBeNull();
    });

    // User data including role is available even if inactive
    expect(result.current.user?.role).toBe('LogisticsOperator');
    expect(result.current.user?.isActive).toBe(false);
    
    // This allows ProtectedRoute to show appropriate message
    const storedUser = localStorage.getItem('auth_user');
    const parsed = JSON.parse(storedUser!);
    expect(parsed.role).toBe('LogisticsOperator');
    expect(parsed.isActive).toBe(false);
  });

  /**
   * Testa que role não contém dados sensíveis (sem password)
   * Critério de Aceitação: Apenas informações necessárias devem ser armazenadas
   */
  it('should only store necessary user information without sensitive data', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-secure',
        email: 'secure@example.com',
        name: 'Secure User',
        role: 'Administrator' as const,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.user).not.toBeNull();
    });

    const storedUser = localStorage.getItem('auth_user');
    expect(storedUser).not.toContain('password');
    expect(storedUser).not.toContain('secret');
    
    const parsed = JSON.parse(storedUser!);
    expect(parsed).not.toHaveProperty('password');
    expect(parsed).toHaveProperty('role');
    expect(parsed).toHaveProperty('email');
    expect(parsed).toHaveProperty('isActive');
  });

  /**
   * Testa que role é preservado após navegação
   * Critério de Aceitação: Role deve estar disponível em todas as páginas após autenticação
   */
  it('should preserve role after navigation', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const authResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresIn: 1800,
      refreshTokenExpiresIn: 2592000,
      user: {
        id: 'user-nav',
        email: 'nav@example.com',
        name: 'Nav User',
        role: 'PortAuthorityOfficer' as const,
        isActive: true,
      },
    };

    result.current.handleGoogleCallback(authResponse);

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
    
    // After navigation, role should still be available
    expect(result.current.user?.role).toBe('PortAuthorityOfficer');
    
    // And in localStorage
    const storedUser = localStorage.getItem('auth_user');
    const parsed = JSON.parse(storedUser!);
    expect(parsed.role).toBe('PortAuthorityOfficer');
  });
});

