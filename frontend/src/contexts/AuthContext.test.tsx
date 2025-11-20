/**
 * Tests for AuthContext - Authentication Context Provider
 * User Story 3.2.1: Authentication using external IAM provider
 * 
 * Testes para o contexto de autenticação que provê estado global
 * Critérios de Aceitação:
 * - Estado de autenticação disponível globalmente
 * - Gestão de sessão de utilizador
 * - Integração com hooks de autenticação
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';

// Mock the useAuth hook from presentation layer
const mockUseAuthHook = vi.fn();
vi.mock('@/presentation/hooks/auth/useAuth', () => ({
  useAuth: () => mockUseAuthHook(),
}));

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  /**
   * Testa que o AuthProvider fornece o contexto de autenticação
   * Critério de Aceitação: Estado de autenticação disponível na aplicação
   */
  it('should provide authentication context to children', () => {
    const mockAuthState = {
      isAuthenticated: true,
      user: {
        id: 'user-123',
        email: 'user@example.com',
        name: 'Test User',
        role: 'LogisticsOperator',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      isLoading: false,
      loginWithGoogle: vi.fn(),
      handleGoogleCallback: vi.fn(),
      logout: vi.fn(),
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const TestComponent = () => {
      const auth = useAuth();
      return (
        <div>
          <div data-testid="authenticated">{auth.isAuthenticated.toString()}</div>
          <div data-testid="user-email">{auth.user?.email}</div>
        </div>
      );
    };

    render(
      <BrowserRouter>
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com');
  });

  /**
   * Testa que o contexto fornece estado de não autenticado
   * Critério de Aceitação: Utilizadores não autenticados identificados corretamente
   */
  it('should provide unauthenticated state when user is not logged in', () => {
    const mockAuthState = {
      isAuthenticated: false,
      user: null,
      isLoading: false,
      loginWithGoogle: vi.fn(),
      handleGoogleCallback: vi.fn(),
      logout: vi.fn(),
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const TestComponent = () => {
      const auth = useAuth();
      return (
        <div>
          <div data-testid="authenticated">{auth.isAuthenticated.toString()}</div>
          <div data-testid="user-status">{auth.user ? 'has-user' : 'no-user'}</div>
        </div>
      );
    };

    render(
      <BrowserRouter>
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('user-status')).toHaveTextContent('no-user');
  });

  /**
   * Testa que o contexto fornece as funções de autenticação
   * Critério de Aceitação: Componentes devem poder iniciar login e logout
   */
  it('should provide authentication functions', () => {
    const mockLoginWithGoogle = vi.fn();
    const mockLogout = vi.fn();
    const mockHandleGoogleCallback = vi.fn();

    const mockAuthState = {
      isAuthenticated: false,
      user: null,
      isLoading: false,
      loginWithGoogle: mockLoginWithGoogle,
      handleGoogleCallback: mockHandleGoogleCallback,
      logout: mockLogout,
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const TestComponent = () => {
      const auth = useAuth();
      return (
        <div>
          <button onClick={auth.loginWithGoogle}>Login</button>
          <button onClick={auth.logout}>Logout</button>
        </div>
      );
    };

    const { getByText } = render(
      <BrowserRouter>
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      </BrowserRouter>
    );

    // Verify buttons are rendered
    expect(getByText('Login')).toBeInTheDocument();
    expect(getByText('Logout')).toBeInTheDocument();
  });

  /**
   * Testa que o contexto fornece estado de carregamento
   * Critério de Aceitação: Interface deve mostrar feedback durante autenticação
   */
  it('should provide loading state during authentication', () => {
    const mockAuthState = {
      isAuthenticated: false,
      user: null,
      isLoading: true,
      loginWithGoogle: vi.fn(),
      handleGoogleCallback: vi.fn(),
      logout: vi.fn(),
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const TestComponent = () => {
      const auth = useAuth();
      return (
        <div>
          <div data-testid="loading">{auth.isLoading.toString()}</div>
        </div>
      );
    };

    render(
      <BrowserRouter>
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('loading')).toHaveTextContent('true');
  });

  /**
   * Testa que o hook useAuth lança erro fora do Provider
   * Critério de Aceitação: Contexto deve ser usado corretamente
   */
  it('should throw error when useAuth is used outside AuthProvider', () => {
    // Suppress console.error for this test
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const TestComponent = () => {
      useAuth(); // This will throw
      return <div>Should not render</div>;
    };

    // This should throw an error because we're not inside AuthProvider
    expect(() => {
      render(
        <BrowserRouter>
          <TestComponent />
        </BrowserRouter>
      );
    }).toThrow('useAuth must be used within AuthProvider');

    consoleErrorSpy.mockRestore();
  });

  /**
   * Testa que o contexto mantém informações do utilizador autenticado
   * Critério de Aceitação: Dados do utilizador disponíveis após autenticação
   */
  it('should maintain user information after authentication', () => {
    const mockUser = {
      id: 'user-456',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'Administrator',
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      lastLoginAt: '2024-01-15T10:30:00Z',
    };

    const mockAuthState = {
      isAuthenticated: true,
      user: mockUser,
      isLoading: false,
      loginWithGoogle: vi.fn(),
      handleGoogleCallback: vi.fn(),
      logout: vi.fn(),
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const TestComponent = () => {
      const auth = useAuth();
      return (
        <div>
          <div data-testid="user-id">{auth.user?.id}</div>
          <div data-testid="user-email">{auth.user?.email}</div>
          <div data-testid="user-name">{auth.user?.name}</div>
          <div data-testid="user-role">{auth.user?.role}</div>
          <div data-testid="user-active">{auth.user?.isActive.toString()}</div>
        </div>
      );
    };

    render(
      <BrowserRouter>
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('user-id')).toHaveTextContent('user-456');
    expect(screen.getByTestId('user-email')).toHaveTextContent('admin@example.com');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Admin User');
    expect(screen.getByTestId('user-role')).toHaveTextContent('Administrator');
    expect(screen.getByTestId('user-active')).toHaveTextContent('true');
  });

  /**
   * Testa que múltiplos componentes podem aceder ao mesmo contexto
   * Critério de Aceitação: Estado global de autenticação partilhado
   */
  it('should allow multiple components to access authentication state', () => {
    const mockAuthState = {
      isAuthenticated: true,
      user: {
        id: 'user-789',
        email: 'shared@example.com',
        name: 'Shared User',
        role: 'LogisticsOperator',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      isLoading: false,
      loginWithGoogle: vi.fn(),
      handleGoogleCallback: vi.fn(),
      logout: vi.fn(),
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const Component1 = () => {
      const auth = useAuth();
      return <div data-testid="component1-email">{auth.user?.email}</div>;
    };

    const Component2 = () => {
      const auth = useAuth();
      return <div data-testid="component2-email">{auth.user?.email}</div>;
    };

    render(
      <BrowserRouter>
        <AuthProvider>
          <Component1 />
          <Component2 />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('component1-email')).toHaveTextContent('shared@example.com');
    expect(screen.getByTestId('component2-email')).toHaveTextContent('shared@example.com');
  });

  /**
   * Testa que o contexto não expõe passwords ou credenciais sensíveis
   * Critério de Aceitação: Sistema não deve gerir passwords
   */
  it('should not expose passwords or sensitive credentials', () => {
    const mockAuthState = {
      isAuthenticated: true,
      user: {
        id: 'user-security',
        email: 'security@example.com',
        name: 'Security User',
        role: 'Administrator',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      isLoading: false,
      loginWithGoogle: vi.fn(),
      handleGoogleCallback: vi.fn(),
      logout: vi.fn(),
    };

    mockUseAuthHook.mockReturnValue(mockAuthState);

    const TestComponent = () => {
      const auth = useAuth();
      const authKeys = Object.keys(auth);
      return (
        <div>
          <div data-testid="has-password">{authKeys.includes('password').toString()}</div>
          <div data-testid="has-credentials">{authKeys.includes('credentials').toString()}</div>
          <div data-testid="user-keys">{auth.user ? Object.keys(auth.user).join(',') : ''}</div>
        </div>
      );
    };

    render(
      <BrowserRouter>
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('has-password')).toHaveTextContent('false');
    expect(screen.getByTestId('has-credentials')).toHaveTextContent('false');
    
    const userKeys = screen.getByTestId('user-keys').textContent || '';
    expect(userKeys).not.toContain('password');
    expect(userKeys).not.toContain('credentials');
  });
});

