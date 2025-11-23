import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QualificationsPage } from './QualificationsPage';
import { createQueryWrapper } from '@/test/test-utils';

// Mock API
vi.mock('@/infrastructure/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));
import api from '@/infrastructure/api';

const mockedApi = api as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

describe('QualificationsPage (System Tests)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and displays qualifications', async () => {
    mockedApi.get.mockResolvedValueOnce({
      data: [
        {
          id: { value: 'qual-1' },
          name: 'Signal Officer',
          code: 'SIG-01',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]
    });

    render(<QualificationsPage />, { wrapper: createQueryWrapper() });

    expect(screen.getByText('Loading qualifications...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Signal Officer')).toBeInTheDocument();
    });
    expect(screen.getByText('SIG-01')).toBeInTheDocument();
  });

  it('handles error state', async () => {
    mockedApi.get.mockRejectedValueOnce(new Error('Network Error'));

    render(<QualificationsPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByText('An error occurred while fetching data.')).toBeInTheDocument();
    });
  });

  it('opens the create dialog', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({ data: [] });

    render(<QualificationsPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('No qualifications found')).toBeInTheDocument());

    const registerButton = screen.getByRole('button', { name: /Register Qualification/i });
    await user.click(registerButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create Qualification')).toBeInTheDocument();
  });

  it('opens the edit dialog when clicking a row', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValueOnce({
      data: [
        {
          id: { value: 'qual-1' },
          name: 'Signal Officer',
          code: 'SIG-01',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]
    });

    render(<QualificationsPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Signal Officer')).toBeInTheDocument();
    });

    const row = screen.getByText('Signal Officer').closest('tr');
    await user.click(row!);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Edit Qualification')).toBeInTheDocument();
  });
});

