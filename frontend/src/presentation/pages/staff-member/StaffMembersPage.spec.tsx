import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StaffMember } from '@/modules/staff-member';
import { StaffMembersPage } from './StaffMembersPage';

const mockUseStaffMemberList = vi.fn();

vi.mock('@/modules/staff-member', async () => {
  const actual = await vi.importActual<typeof import('@/modules/staff-member')>('@/modules/staff-member');
  return {
    ...actual,
    useStaffMemberList: () => mockUseStaffMemberList(),
    StaffMemberFormDialog: ({ open, staffMember, onOpenChange }: any) => (
      <div
        data-testid="staff-member-form-dialog"
        data-open={open}
        data-selected={staffMember?.id ?? 'new'}
      >
        <button onClick={() => onOpenChange(false)}>close dialog</button>
      </div>
    ),
  };
});

vi.mock('@/presentation/hooks/useToggleStatusMutation', () => ({
  useToggleStatus: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

function createListState(overrides: Partial<ReturnType<typeof baseListState>> = {}) {
  return {
    ...baseListState(),
    ...overrides,
  };
}

function baseListState() {
  return {
    staffMembers: [] as StaffMember[],
    allStaffMembers: [] as StaffMember[],
    isLoading: false,
    isError: false,
    error: null,
    searchQuery: '',
    setSearchQuery: vi.fn(),
    refetch: vi.fn(),
  };
}

describe('StaffMembersPage (system-level tests)', () => {
  beforeEach(() => {
    mockUseStaffMemberList.mockImplementation(() => createListState());
  });

  it('shows a loading state while data is being fetched', () => {
    mockUseStaffMemberList.mockReturnValue(createListState({ isLoading: true }));

    render(<StaffMembersPage />);

    expect(screen.getByText('Loading staff members...')).toBeInTheDocument();
  });

  it('renders an error state when the hook reports a failure', () => {
    const error = new Error('Network down');
    mockUseStaffMemberList.mockReturnValue(createListState({ isError: true, error }));

    render(<StaffMembersPage />);

    expect(screen.getByText('An error occurred while fetching data.')).toBeInTheDocument();
    expect(screen.getByText('Network down')).toBeInTheDocument();
  });

  it('renders the table with data and toggles the form dialog for create/edit flows', async () => {
    const user = userEvent.setup();
    const members: StaffMember[] = [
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
      },
    ];

    mockUseStaffMemberList.mockReturnValue(
      createListState({
        staffMembers: members,
        searchQuery: '',
      }),
    );

    render(<StaffMembersPage />);

    expect(await screen.findByText('Alice')).toBeInTheDocument();

    await user.click(screen.getByText('Register Staff Member'));
    expect(screen.getByTestId('staff-member-form-dialog')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('staff-member-form-dialog')).toHaveAttribute('data-selected', 'new');

    await user.click(screen.getByText('Alice'));
    expect(screen.getByTestId('staff-member-form-dialog')).toHaveAttribute('data-selected', 'staff-1');
  });

  it('forwards search input changes to the hook state manager', async () => {
    const user = userEvent.setup();
    const setSearchQuery = vi.fn();
    mockUseStaffMemberList.mockReturnValue(
      createListState({
        setSearchQuery,
        searchQuery: '',
      }),
    );

    render(<StaffMembersPage />);

    const searchInput = screen.getByPlaceholderText('Search by id, name, status and qualifications...');
    await user.type(searchInput, 'Alice');

    expect(setSearchQuery).toHaveBeenCalled();
  });
});
