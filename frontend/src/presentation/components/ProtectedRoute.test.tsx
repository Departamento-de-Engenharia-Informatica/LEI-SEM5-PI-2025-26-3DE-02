/**
 * Tests for ProtectedRoute component - Role-based authorization
 * User Story 3.2.2: Automatic role loading after authentication
 * 
 * Testes para o componente ProtectedRoute que gere autorização baseada em roles
 * Critérios de Aceitação:
 * - Após login IAM, SPA carrega role do utilizador automaticamente
 * - Renderiza opções de menu respetivas ao role
 * - Se utilizador não tem role ou está inativo, acesso é negado com mensagem apropriada
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

// Mock react-router-dom Navigate component
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Navigate: ({ to }: { to: string }) => {
      mockNavigate(to);
      return <div data-testid="navigate-mock">Redirecting to {to}</div>;
    },
  };
});

// Mock useAuth hook
const mockUseAuth: any = {
  isAuthenticated: true,
  user: {
    id: 'user-123',
    email: 'user@example.com',
    name: 'Test User',
    role: 'LogisticsOperator' as const,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  isLoading: false,
  loginWithGoogle: vi.fn(),
  handleGoogleCallback: vi.fn(),
  logout: vi.fn(),
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth,
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
    mockUseAuth.isAuthenticated = true;
    mockUseAuth.isLoading = false;
    mockUseAuth.user = {
      id: 'user-123',
      email: 'user@example.com',
      name: 'Test User',
      role: 'LogisticsOperator' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  });

  const TestComponent = () => <div data-testid="protected-content">Protected Content</div>;

  /**
   * Testa que utilizador autenticado com role válido pode aceder ao conteúdo protegido
   * Critério de Aceitação: Após autenticação, utilizador com role atribuído acede às suas funcionalidades
   */
  it('should render protected content for authenticated user with valid role', () => {
    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  /**
   * Testa que utilizador com role NoPermission tem acesso negado com mensagem apropriada
   * Critério de Aceitação: Se utilizador não tem role atribuído, acesso deve ser negado com mensagem apropriada
   */
  it('should deny access for user with NoPermission role and show appropriate message', () => {
    mockUseAuth.user = {
      id: 'user-noperm',
      email: 'noperm@example.com',
      name: 'No Permission User',
      role: 'NoPermission' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    // Should NOT render protected content
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();

    // Should show access denied message
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/No role has been assigned/i)).toBeInTheDocument();
    expect(screen.getByText(/contact an administrator/i)).toBeInTheDocument();
  });

  /**
   * Testa que utilizador inativo tem acesso negado com mensagem apropriada
   * Critério de Aceitação: Se utilizador está inativo, acesso deve ser negado com mensagem apropriada
   */
  it('should deny access for inactive user and show appropriate message', () => {
    mockUseAuth.user = {
      id: 'user-inactive',
      email: 'inactive@example.com',
      name: 'Inactive User',
      role: 'Administrator' as const,
      isActive: false,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    // Should NOT render protected content
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();

    // Should show inactive account message
    expect(screen.getByText('Account Inactive')).toBeInTheDocument();
    expect(screen.getByText(/deactivated/i)).toBeInTheDocument();
    expect(screen.getByText(/contact an administrator/i)).toBeInTheDocument();
  });

  /**
   * Testa que utilizador não autenticado é redirecionado para login
   * Critério de Aceitação: Apenas utilizadores autenticados podem aceder
   */
  it('should redirect to login for unauthenticated user', () => {
    mockUseAuth.isAuthenticated = false;
    mockUseAuth.user = null;

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(mockNavigate).toHaveBeenCalledWith('/login');
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
  });

  /**
   * Testa que durante carregamento, mostra loading spinner
   * Critério de Aceitação: UI deve indicar estado de carregamento durante verificação de autenticação
   */
  it('should show loading spinner while authentication is being checked', () => {
    mockUseAuth.isLoading = true;

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    // Should show loading state, not protected content
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    // LoadingSpinner should be rendered
  });

  /**
   * Testa que diferentes roles podem aceder ao conteúdo protegido
   * Critério de Aceitação: Sistema deve reconhecer diferentes roles válidos
   */
  it.each([
    ['Administrator', 'Administrator' as const],
    ['PortAuthorityOfficer', 'PortAuthorityOfficer' as const],
    ['ShippingAgent', 'ShippingAgent' as const],
    ['LogisticsOperator', 'LogisticsOperator' as const],
  ])('should allow access for user with %s role', (roleName, role) => {
    mockUseAuth.user = {
      id: `user-${roleName}`,
      email: `${roleName.toLowerCase()}@example.com`,
      name: `Test ${roleName}`,
      role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  /**
   * Testa role-based routing - utilizador sem role permitido é redirecionado
   * Critério de Aceitação: Utilizador só pode aceder funcionalidades do seu role
   */
  it('should redirect to forbidden when user role is not in allowed roles', () => {
    mockUseAuth.user = {
      id: 'user-123',
      email: 'logistics@example.com',
      name: 'Logistics Operator',
      role: 'LogisticsOperator' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(mockNavigate).toHaveBeenCalledWith('/forbidden');
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
  });

  /**
   * Testa que utilizador com role permitido pode aceder à rota específica
   * Critério de Aceitação: Utilizador com role apropriado acede às suas funcionalidades
   */
  it('should allow access when user role is in allowed roles', () => {
    mockUseAuth.user = {
      id: 'user-admin',
      email: 'admin@example.com',
      name: 'Administrator',
      role: 'Administrator' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute allowedRoles={['Administrator', 'PortAuthorityOfficer']}>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  /**
   * Testa que mensagem de NoPermission inclui botão para voltar ao login
   * Critério de Aceitação: Mensagens de erro devem fornecer ação clara ao utilizador
   */
  it('should provide back to login button for NoPermission users', () => {
    mockUseAuth.user = {
      id: 'user-noperm',
      email: 'noperm@example.com',
      name: 'No Permission User',
      role: 'NoPermission' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    const backButton = screen.getByRole('button', { name: /back to login/i });
    expect(backButton).toBeInTheDocument();
  });

  /**
   * Testa que mensagem de inactive inclui botão para voltar ao login
   * Critério de Aceitação: Mensagens de erro devem fornecer ação clara ao utilizador
   */
  it('should provide back to login button for inactive users', () => {
    mockUseAuth.user = {
      id: 'user-inactive',
      email: 'inactive@example.com',
      name: 'Inactive User',
      role: 'Administrator' as const,
      isActive: false,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    const backButton = screen.getByRole('button', { name: /back to login/i });
    expect(backButton).toBeInTheDocument();
  });

  /**
   * Testa que role é verificado em tempo real (não apenas no mount)
   * Critério de Aceitação: Sistema deve reagir a mudanças no estado do utilizador
   */
  it('should respect role changes during component lifecycle', () => {
    const { rerender } = render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    // Initially has valid role
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();

    // Change to NoPermission
    mockUseAuth.user = {
      ...mockUseAuth.user!,
      role: 'NoPermission' as const,
    };

    rerender(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    // Should now show access denied
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });

  /**
   * Testa que utilizador com role válido mas inativo é bloqueado
   * Critério de Aceitação: Inativo tem precedência sobre role válido
   */
  it('should deny access for valid role but inactive user', () => {
    mockUseAuth.user = {
      id: 'user-admin-inactive',
      email: 'admin@example.com',
      name: 'Administrator',
      role: 'Administrator' as const,
      isActive: false,
      createdAt: new Date().toISOString(),
    };

    render(
      <BrowserRouter>
        <ProtectedRoute allowedRoles={['Administrator']}>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByText('Account Inactive')).toBeInTheDocument();
  });
});

