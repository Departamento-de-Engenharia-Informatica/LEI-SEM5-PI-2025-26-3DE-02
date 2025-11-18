import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StorageArea } from '@/domain/storage-area/entities/StorageArea';
import { StorageAreasPage } from './StorageAreasPage';

const mockUseStorageAreaList = vi.fn();

vi.mock('@/modules/storage-area', async () => {
  const actual = await vi.importActual<typeof import('@/modules/storage-area')>('@/modules/storage-area');
  return {
    ...actual,
    useStorageAreaList: () => mockUseStorageAreaList(),
    StorageAreaFormDialog: ({ open, storageArea, onOpenChange }: any) => (
      <div
        data-testid="storage-area-form-dialog"
        data-open={open}
        data-selected={storageArea?.id ?? 'new'}
      >
        <button onClick={() => onOpenChange(false)}>close dialog</button>
      </div>
    ),
    StorageAreaTable: ({ storageAreas, onRowClick }: any) => (
      <div>
        {storageAreas.length === 0 && <p>No storage areas found</p>}
        {storageAreas.map((area: StorageArea) => (
          <button key={area.id} onClick={() => onRowClick(area)}>
            {area.location}
          </button>
        ))}
      </div>
    ),
  };
});

function baseListState() {
  return {
    storageAreas: [] as StorageArea[],
    allStorageAreas: [] as StorageArea[],
    isLoading: false,
    isError: false,
    error: null,
    searchQuery: '',
    setSearchQuery: vi.fn(),
    refetch: vi.fn(),
  };
}

function createListState(overrides: Partial<ReturnType<typeof baseListState>> = {}) {
  return {
    ...baseListState(),
    ...overrides,
  };
}

describe('StorageAreasPage (system-level tests)', () => {
  beforeEach(() => {
    mockUseStorageAreaList.mockImplementation(() => createListState());
  });

  it('shows a loading spinner while fetching data', () => {
    mockUseStorageAreaList.mockReturnValue(createListState({ isLoading: true }));

    render(<StorageAreasPage />);

    expect(screen.getByText('Loading storage areas...')).toBeInTheDocument();
  });

  it('renders an error state when the hook reports a failure', () => {
    const error = new Error('Oops');
    mockUseStorageAreaList.mockReturnValue(createListState({ isError: true, error }));

    render(<StorageAreasPage />);

    expect(screen.getByText('An error occurred while fetching data.')).toBeInTheDocument();
    expect(screen.getByText('Oops')).toBeInTheDocument();
  });

  it('opens the dialog to create or edit a storage area', async () => {
    const user = userEvent.setup();
    const areas: StorageArea[] = [
      {
        id: 'storage-1',
        type: 'Yard',
        location: 'South Gate',
        maxCapacityTEU: 1000,
        currentOccupancyTEU: 200,
        servesAllDocks: true,
        associatedDocks: [1, 2],
        distanceToDock: { 1: 200, 2: 400 },
      },
    ];

    mockUseStorageAreaList.mockReturnValue(createListState({ storageAreas: areas }));

    render(<StorageAreasPage />);

    await user.click(screen.getByText('Register Storage Area'));
    expect(screen.getByTestId('storage-area-form-dialog')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('storage-area-form-dialog')).toHaveAttribute('data-selected', 'new');

    await user.click(screen.getByText('South Gate'));
    expect(screen.getByTestId('storage-area-form-dialog')).toHaveAttribute('data-selected', 'storage-1');
  });

  it('propagates search input changes', async () => {
    const user = userEvent.setup();
    const setSearchQuery = vi.fn();
    mockUseStorageAreaList.mockReturnValue(createListState({ setSearchQuery }));

    render(<StorageAreasPage />);

    const searchInput = screen.getByPlaceholderText('Search by type or location...');
    await user.type(searchInput, 'Yard');

    expect(setSearchQuery).toHaveBeenCalled();
  });
});
