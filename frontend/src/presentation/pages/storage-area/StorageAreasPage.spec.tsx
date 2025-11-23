import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StorageAreasPage } from './StorageAreasPage';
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

// Mock Dock Container to avoid complex dependency setup
vi.mock('@/infrastructure/dock/di/dockContainer', () => ({
  dockContainer: {
    getAllDocksUseCase: () => ({
      execute: vi.fn().mockResolvedValue([
        { id: 1, name: 'Dock 1' },
        { id: 2, name: 'Dock 2' }
      ])
    })
  }
}));

describe('StorageAreasPage (System Tests)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and displays storage areas', async () => {
    mockedApi.get.mockResolvedValueOnce({
      data: [
        {
          id: 'storage-1',
          type: 'Yard',
          location: 'South Gate',
          maxCapacityTEU: 1000,
          currentOccupancyTEU: 200,
          servesAllDocks: true,
          associatedDocks: [1, 2],
          distanceToDock: { 1: 200, 2: 400 },
        }
      ]
    });

    render(<StorageAreasPage />, { wrapper: createQueryWrapper() });

    expect(screen.getByText('Loading storage areas...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('South Gate')).toBeInTheDocument();
    });
    expect(screen.getByText('Yard')).toBeInTheDocument();
  });

  it('handles error state', async () => {
    mockedApi.get.mockRejectedValueOnce(new Error('Network Error'));

    render(<StorageAreasPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByText('An error occurred while fetching data.')).toBeInTheDocument();
    });
  });

  it('opens the create dialog', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({ data: [] });

    render(<StorageAreasPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('No storage areas found')).toBeInTheDocument());

    const registerButton = screen.getByRole('button', { name: /Register Storage Area/i });
    await user.click(registerButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create Storage Area')).toBeInTheDocument();
  });

  it('creates a new storage area', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({ data: [] });
    mockedApi.post.mockResolvedValue({ data: {} });

    render(<StorageAreasPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('No storage areas found')).toBeInTheDocument());

    // Open dialog
    await user.click(screen.getByRole('button', { name: /Register Storage Area/i }));

    // Fill form
    // Type (Select)
    // Select trigger usually has the label or value.
    // The label is "Type".
    // But Radix UI Select is tricky to test with userEvent sometimes.
    // We can try clicking the trigger and then the option.
    // Or we can assume default is empty and we select one.
    // Let's try to find the trigger by label.
    // The label is "Type".
    // But the trigger might not be directly associated with label in a way getByLabelText works for Select.
    // Let's try getByRole('combobox').
    // If there are multiple, we need to be specific.
    // There is only one select in this form? Yes.
    
    // Wait, `FormSelectField` uses `Select` from `ui/select`.
    // Let's try clicking the trigger.
    // The trigger usually has the placeholder or current value.
    // Placeholder? `FormSelectField` doesn't seem to have placeholder prop passed in `StorageAreaBasicFields`.
    // It has `options`.
    // Let's try to find the trigger by role 'combobox'.
    
    const typeTrigger = screen.getByRole('combobox', { name: /Type/i });
    await user.click(typeTrigger);
    const yardOption = await screen.findByRole('option', { name: /Yard/i });
    await user.click(yardOption);
    
    // Verify selection
    await waitFor(() => expect(typeTrigger).toHaveTextContent(/Yard/i));

    await user.type(screen.getByRole('textbox', { name: /Location/i }), 'North Gate');
    await user.type(screen.getByRole('spinbutton', { name: /Max Capacity/i }), '1000');
    await user.type(screen.getByRole('spinbutton', { name: /Current Occupancy/i }), '0');

    // Serves all docks is true by default.
    // We keep it true to avoid dock selection complexity.
    // await user.click(screen.getByRole('switch', { name: /Serves All Docks/i }));

    // Submit
    await user.click(screen.getByRole('button', { name: /Register Storage Area/i }));

    // Verify API call
    await waitFor(() => {
      expect(mockedApi.post).toHaveBeenCalledWith(
        expect.stringContaining('/storage-areas'),
        expect.objectContaining({
          type: 'Yard',
          location: 'North Gate',
          maxCapacityTEU: 1000,
          currentOccupancyTEU: 0,
          servesAllDocks: true
        })
      );
    });
  });

  it('updates an existing storage area', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValue({
      data: [
        {
          id: 'storage-1',
          type: 'Yard',
          location: 'South Gate',
          maxCapacityTEU: 1000,
          currentOccupancyTEU: 200,
          servesAllDocks: true,
          associatedDocks: [1, 2],
          distanceToDock: { 1: 200, 2: 400 },
        }
      ]
    });
    mockedApi.put.mockResolvedValue({ data: {} });

    render(<StorageAreasPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => expect(screen.getByText('South Gate')).toBeInTheDocument());

    // Open edit dialog
    await user.click(screen.getByText('South Gate').closest('tr')!);

    // Edit form
    const locationInput = screen.getByRole('textbox', { name: /Location/i });
    await user.clear(locationInput);
    await user.type(locationInput, 'South Gate Updated');

    // Submit
    await user.click(screen.getByRole('button', { name: /Save/i }));

    // Verify API call
    await waitFor(() => {
      expect(mockedApi.put).toHaveBeenCalledWith(
        expect.stringContaining('/storage-areas/storage-1'),
        expect.objectContaining({
          location: 'South Gate Updated'
        })
      );
    });
  });

  it('opens the edit dialog when clicking a row', async () => {
    const user = userEvent.setup();
    mockedApi.get.mockResolvedValueOnce({
      data: [
        {
          id: 'storage-1',
          type: 'Yard',
          location: 'South Gate',
          maxCapacityTEU: 1000,
          currentOccupancyTEU: 200,
          servesAllDocks: true,
          associatedDocks: [1, 2],
          distanceToDock: { 1: 200, 2: 400 },
        }
      ]
    });

    render(<StorageAreasPage />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByText('South Gate')).toBeInTheDocument();
    });

    const row = screen.getByText('South Gate').closest('tr');
    await user.click(row!);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Edit Storage Area')).toBeInTheDocument();
  });
});

