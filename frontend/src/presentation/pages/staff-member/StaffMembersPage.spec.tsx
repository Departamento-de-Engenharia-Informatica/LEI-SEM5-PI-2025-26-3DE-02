import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StaffMembersPage } from './StaffMembersPage';
import { createQueryWrapper } from '@/test/test-utils';

// Mock API
vi.mock('@/infrastructure/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));
import api from '@/infrastructure/api';

const mockedApi = api as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
};

describe('StaffMembersPage (System Tests)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and displays staff members', async () => {
    mockedApi.get.mockResolvedValueOnce({
      data: [
        {
          id: 'staff-1',
          shortName: 'Alice',
          email: 'alice@example.com',
          phone: '+100000000',
          qualifications: ['Signal'],
          daysOfWeek: [1, 3, 5],
          startHour: '08:00',
          endHour: '16:00',
          status: 'AVAILABLE',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]
    });

    render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    expect(screen.getByText('Loading staff members...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Alice')).toBeInTheDocument();
    });
    expect(screen.getByText('alice@example.com')).toBeInTheDocument();
  });

  it('handles error state', async () => {
    mockedApi.get.mockRejectedValueOnce(new Error('Network Error'));

    render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByText('An error occurred while fetching data.')).toBeInTheDocument();
    });
  });

  it('opens the create dialog', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({ data: [] });

    render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('No staff members found')).toBeInTheDocument());

    const registerButton = screen.getByRole('button', { name: /Register Staff Member/i });
    await user.click(registerButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create Staff Member')).toBeInTheDocument();
  });

  it('opens the edit dialog when clicking a row', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValueOnce({
      data: [
        {
          id: 'staff-1',
          shortName: 'Alice',
          email: 'alice@example.com',
          phone: '+100000000',
          qualifications: ['Signal'],
          daysOfWeek: [1, 3, 5],
          startHour: '08:00',
          endHour: '16:00',
          status: 'AVAILABLE',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]
    });

    render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Alice')).toBeInTheDocument();
    });

    const row = screen.getByText('Alice').closest('tr');
    await user.click(row!);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Edit Staff Member')).toBeInTheDocument();
  });
});

