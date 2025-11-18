import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Qualification } from '@/domain/qualification/entities/Qualification';
import { QualificationsPage } from './QualificationsPage';

const mockUseQualificationList = vi.fn();

vi.mock('@/modules/qualification', async () => {
  const actual = await vi.importActual<typeof import('@/modules/qualification')>('@/modules/qualification');
  return {
    ...actual,
    useQualificationList: () => mockUseQualificationList(),
    QualificationFormDialog: ({ open, qualification, onOpenChange }: any) => (
      <div
        data-testid="qualification-form-dialog"
        data-open={open}
        data-selected={qualification?.id ?? 'new'}
      >
        <button onClick={() => onOpenChange(false)}>close dialog</button>
      </div>
    ),
    QualificationTable: ({ qualifications, onRowClick }: any) => (
      <div>
        {qualifications.length === 0 && <p>No qualifications found</p>}
        {qualifications.map((qualification: Qualification) => (
          <button key={qualification.id} onClick={() => onRowClick(qualification)}>
            {qualification.name}
          </button>
        ))}
      </div>
    ),
  };
});

function baseListState() {
  return {
    qualifications: [] as Qualification[],
    allQualifications: [] as Qualification[],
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

describe('QualificationsPage (system-level tests)', () => {
  beforeEach(() => {
    mockUseQualificationList.mockImplementation(() => createListState());
  });

  it('shows a loading spinner while fetching data', () => {
    mockUseQualificationList.mockReturnValue(createListState({ isLoading: true }));

    render(<QualificationsPage />);

    expect(screen.getByText('Loading qualifications...')).toBeInTheDocument();
  });

  it('renders an error state when the hook reports a failure', () => {
    const error = new Error('Unexpected');
    mockUseQualificationList.mockReturnValue(createListState({ isError: true, error }));

    render(<QualificationsPage />);

    expect(screen.getByText('An error occurred while fetching data.')).toBeInTheDocument();
    expect(screen.getByText('Unexpected')).toBeInTheDocument();
  });

  it('opens the dialog to create or edit a qualification', async () => {
    const user = userEvent.setup();
    const qualifications: Qualification[] = [
      {
        id: 'qual-1',
        name: 'Signal Officer',
        code: 'SIG-01',
        description: 'Controls signaling equipment',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    mockUseQualificationList.mockReturnValue(createListState({ qualifications }));

    render(<QualificationsPage />);

    await user.click(screen.getByText('Register Qualification'));
    expect(screen.getByTestId('qualification-form-dialog')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('qualification-form-dialog')).toHaveAttribute('data-selected', 'new');

    await user.click(screen.getByText('Signal Officer'));
    expect(screen.getByTestId('qualification-form-dialog')).toHaveAttribute('data-selected', 'qual-1');
  });

  it('propagates search input changes', async () => {
    const user = userEvent.setup();
    const setSearchQuery = vi.fn();
    mockUseQualificationList.mockReturnValue(createListState({ setSearchQuery }));

    render(<QualificationsPage />);

    const searchInput = screen.getByPlaceholderText('Search by code or name...');
    await user.type(searchInput, 'Signal');

    expect(setSearchQuery).toHaveBeenCalled();
  });
});
