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

// Mock Qualification Container
vi.mock('@/modules/qualification', () => ({
  qualificationContainer: {
    getAllQualificationsUseCase: () => ({
      execute: vi.fn().mockResolvedValue([
        { code: 'Q1', name: 'Qual 1' },
        { code: 'Q2', name: 'Qual 2' }
      ])
    })
  }
}));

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

  it('creates a new staff member', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({ data: [] });
    mockedApi.post.mockResolvedValue({ data: {} });

    const { container } = render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('No staff members found')).toBeInTheDocument());

    // Open dialog
    await user.click(screen.getByRole('button', { name: /Register Staff Member/i }));

    // Fill form
    await user.type(screen.getByRole('textbox', { name: /ID/i }), '123');
    await user.type(screen.getByRole('textbox', { name: /Short Name/i }), 'Bob');
    await user.type(screen.getByRole('textbox', { name: /Email/i }), 'bob@example.com');
    await user.type(screen.getByRole('textbox', { name: /Phone/i }), '999999999');
    
    // Select days (Monday)
    await user.click(screen.getByLabelText('Monday'));

    // Time
    const startHourInput = document.querySelector('input[name="startHour"]');
    if (!startHourInput) throw new Error('Start Hour input not found');
    await user.type(startHourInput, '09:00');

    const endHourInput = document.querySelector('input[name="endHour"]');
    if (!endHourInput) throw new Error('End Hour input not found');
    await user.type(endHourInput, '17:00');

    // Submit
    await user.click(screen.getByRole('button', { name: /Register Staff Member/i }));

    // Verify API call
    await waitFor(() => {
      expect(mockedApi.post).toHaveBeenCalledWith(
        expect.stringContaining('/StaffMember'),
        expect.objectContaining({
          id: '123',
          shortName: 'Bob',
          email: 'bob@example.com',
          phone: '999999999',
          daysOfWeek: [1],
          startHour: '09:00',
          endHour: '17:00'
        })
      );
    });
  });

  it('updates an existing staff member', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({
      data: [
        {
          id: 'staff-1',
          shortName: 'Alice',
          email: 'alice@example.com',
          phone: '+100000000',
          qualifications: ['Q1'],
          daysOfWeek: [1],
          startHour: '08:00',
          endHour: '16:00',
          status: 'AVAILABLE',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]
    });
    mockedApi.put.mockResolvedValue({ data: {} });

    render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('Alice')).toBeInTheDocument());

    // Open edit dialog
    await user.click(screen.getByText('Alice').closest('tr')!);

    // Edit form
    const nameInput = screen.getByRole('textbox', { name: /Short Name/i });
    await user.clear(nameInput);
    await user.type(nameInput, 'Alice Updated');

    // Submit
    await user.click(screen.getByRole('button', { name: /Save/i }));

    // Verify API call
    await waitFor(() => {
      expect(mockedApi.put).toHaveBeenCalledWith(
        expect.stringContaining('/StaffMember/staff-1'),
        expect.objectContaining({
          shortName: 'Alice Updated'
        })
      );
    });
  });

  it('deactivates a staff member', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({
      data: [
        {
          id: 'staff-1',
          shortName: 'Alice',
          email: 'alice@example.com',
          phone: '+100000000',
          qualifications: [],
          daysOfWeek: [1],
          startHour: '08:00',
          endHour: '16:00',
          status: 'AVAILABLE',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]
    });
    mockedApi.patch.mockResolvedValue({ data: {} });

    render(<StaffMembersPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('Alice')).toBeInTheDocument());

    // Click Deactivate button directly
    const deactivateButton = screen.getByRole('button', { name: /Deactivate/i });
    await user.click(deactivateButton);
    
    // Verify API call
    await waitFor(() => {
      expect(mockedApi.patch).toHaveBeenCalledWith(
        expect.stringContaining('/StaffMember/staff-1/deactivate')
      );
    });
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

