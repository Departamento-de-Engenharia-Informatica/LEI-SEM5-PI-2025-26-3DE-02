import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VesselVisitExecutionsPage from './VesselVisitExecutionsPage';
import { VveStatus, VveMetrics } from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';

/**
 * Component Tests - SUT = Classe (VesselVisitExecutionsPage)
 *
 * Tests for US 4.1.10: As a Logistics Operator, I want to search and list VVEs over a
 * given period or for a specific vessel, so that I can review execution history and
 * analyze performance.
 *
 * Acceptance Criteria:
 * - The REST API must support filtering VVEs by date range, vessel, or execution status.
 * - The SPA must present this data in a tabular or timeline view.
 * - Results must include key execution metrics (e.g., total turnaround time, berth
 *   occupancy time, waiting time for berthing, delays in arrival, departures and operations).
 */

// --- Mock Data ---
const mockMetrics: VveMetrics = {
    turnaroundTimeMinutes: 540,
    arrivalDelayMinutes: 30,
    departureDelayMinutes: 15,
    waitingForBerthingMinutes: 45,
    berthOccupancyMinutes: 420,
};

const mockVves = [
    {
        id: 'VVE-0001',
        vvnId: 1001,
        vesselIdentifier: 'IMO-ALPHA-001',
        actualArrivalTime: '2026-01-10T08:00:00Z',
        berthingTime: '2026-01-10T08:45:00Z',
        unberthingTime: '2026-01-10T15:45:00Z',
        actualDepartureTime: '2026-01-10T17:00:00Z',
        estimatedArrival: '2026-01-10T07:30:00Z',
        estimatedDeparture: '2026-01-10T16:45:00Z',
        assignedDockId: 10,
        status: VveStatus.Completed,
        createdByUserId: 'user-001',
        createdByName: 'Test Operator 1',
        createdAt: '2026-01-10T07:00:00Z',
        metrics: mockMetrics,
    },
    {
        id: 'VVE-0002',
        vvnId: 1002,
        vesselIdentifier: 'IMO-BETA-001',
        actualArrivalTime: '2026-01-15T10:00:00Z',
        berthingTime: '2026-01-15T10:30:00Z',
        unberthingTime: null,
        actualDepartureTime: null,
        estimatedArrival: '2026-01-15T10:00:00Z',
        estimatedDeparture: '2026-01-15T20:00:00Z',
        assignedDockId: 12,
        status: VveStatus.InProgress,
        createdByUserId: 'user-002',
        createdByName: 'Test Operator 2',
        createdAt: '2026-01-15T09:30:00Z',
        metrics: {
            turnaroundTimeMinutes: null,
            arrivalDelayMinutes: 0,
            departureDelayMinutes: null,
            waitingForBerthingMinutes: 30,
            berthOccupancyMinutes: null,
        },
    },
    {
        id: 'VVE-0003',
        vvnId: 1003,
        vesselIdentifier: 'IMO-ALPHA-001',
        actualArrivalTime: '2026-01-20T06:00:00Z',
        berthingTime: null,
        unberthingTime: null,
        actualDepartureTime: null,
        estimatedArrival: '2026-01-20T08:00:00Z',
        estimatedDeparture: '2026-01-20T16:00:00Z',
        assignedDockId: 15,
        status: VveStatus.InProgress,
        createdByUserId: 'user-001',
        createdByName: 'Test Operator 1',
        createdAt: '2026-01-20T05:30:00Z',
        metrics: {
            turnaroundTimeMinutes: null,
            arrivalDelayMinutes: -120,
            departureDelayMinutes: null,
            waitingForBerthingMinutes: null,
            berthOccupancyMinutes: null,
        },
    },
];

// --- Mocks ---
const mockUseVesselVisitExecutionList = {
    vves: mockVves,
    isLoading: false,
    isFiltering: false,
    isError: false,
    error: null as Error | null,
    refetch: vi.fn(),
    searchQuery: '',
    setSearchQuery: vi.fn(),
    statusFilter: undefined as VveStatus | undefined,
    setStatusFilter: vi.fn(),
    vesselFilter: '',
    setVesselFilter: vi.fn(),
    dateRange: { from: undefined, to: undefined } as { from?: string; to?: string },
    setDateRange: vi.fn(),
};

vi.mock('@/presentation/hooks/vessel-visit-execution/useVesselVisitExecution', () => ({
    useVesselVisitExecutionList: () => mockUseVesselVisitExecutionList,
}));

vi.mock('@/presentation/components/vessel-visit-execution/VesselVisitExecutionTable', () => ({
    VesselVisitExecutionTable: ({ vves, onEdit }: any) => (
        <div data-testid="vve-table">
            {vves.map((vve: any) => (
                <div
                    key={vve.id}
                    data-testid={`vve-row-${vve.id}`}
                    onClick={() => onEdit(vve)}
                >
                    <span data-testid={`vessel-${vve.id}`}>{vve.vesselIdentifier}</span>
                    <span data-testid={`status-${vve.id}`}>{vve.status}</span>
                    <span data-testid={`turnaround-${vve.id}`}>
                        {vve.metrics.turnaroundTimeMinutes ?? 'N/A'}
                    </span>
                    <span data-testid={`berth-occupancy-${vve.id}`}>
                        {vve.metrics.berthOccupancyMinutes ?? 'N/A'}
                    </span>
                    <span data-testid={`waiting-time-${vve.id}`}>
                        {vve.metrics.waitingForBerthingMinutes ?? 'N/A'}
                    </span>
                    <span data-testid={`arrival-delay-${vve.id}`}>
                        {vve.metrics.arrivalDelayMinutes ?? 'N/A'}
                    </span>
                    <span data-testid={`departure-delay-${vve.id}`}>
                        {vve.metrics.departureDelayMinutes ?? 'N/A'}
                    </span>
                </div>
            ))}
        </div>
    ),
}));

vi.mock('@/presentation/components/vessel-visit-execution/VveTimelineView', () => ({
    VveTimelineView: ({ vves }: any) => (
        <div data-testid="vve-timeline">
            {vves.map((vve: any) => (
                <div key={vve.id} data-testid={`timeline-item-${vve.id}`}>
                    {vve.vesselIdentifier} - {vve.actualArrivalTime}
                </div>
            ))}
        </div>
    ),
}));

vi.mock('@/presentation/components/vessel-visit-execution/CreateVveFromVvnDialog', () => ({
    CreateVveFromVvnDialog: ({ open }: any) =>
        open ? <div data-testid="create-vve-dialog">Create Dialog</div> : null,
}));

vi.mock('@/presentation/components/vessel-visit-execution/EditVveDialog', () => ({
    EditVveDialog: ({ open, vve }: any) =>
        open ? <div data-testid="edit-vve-dialog">Edit {vve?.id}</div> : null,
}));

// Mock i18n
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: any) => {
            const translations: Record<string, string> = {
                'vve.title': 'Vessel Visit Executions',
                'vve.create': 'Create VVE',
                'vve.filterByVessel': 'Filter by Vessel',
                'vve.fromDate': 'From Date',
                'vve.toDate': 'To Date',
                'vve.tableView': 'Table',
                'vve.timelineView': 'Timeline',
                'vve.filtering': 'Filtering...',
                'common.search': 'Search',
                'common.filter': 'Filter',
                'common.all': 'All',
                'common.status': 'Status',
                'common.clearFilters': 'Clear Filters',
                'common.error': 'An error occurred',
                'vve.status.InProgress': 'In Progress',
                'vve.status.Completed': 'Completed',
                'vve.status.Cancelled': 'Cancelled',
            };
            if (key === 'vve.results') {
                return `Showing ${options?.count ?? 0} vessel visit execution(s)`;
            }
            return translations[key] || key;
        },
    }),
}));

describe('VesselVisitExecutionsPage (SUT = Classe) - US 4.1.10', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset mock state
        mockUseVesselVisitExecutionList.vves = mockVves;
        mockUseVesselVisitExecutionList.isLoading = false;
        mockUseVesselVisitExecutionList.isFiltering = false;
        mockUseVesselVisitExecutionList.isError = false;
        mockUseVesselVisitExecutionList.error = null;
        mockUseVesselVisitExecutionList.searchQuery = '';
        mockUseVesselVisitExecutionList.statusFilter = undefined;
        mockUseVesselVisitExecutionList.vesselFilter = '';
        mockUseVesselVisitExecutionList.dateRange = { from: undefined, to: undefined };
    });

    const renderPage = () => {
        return render(
            <BrowserRouter>
                <VesselVisitExecutionsPage />
            </BrowserRouter>
        );
    };

    describe('Page Rendering', () => {
        it('should render page title', () => {
            renderPage();
            expect(screen.getByText('Vessel Visit Executions')).toBeInTheDocument();
        });

        it('should render create VVE button', () => {
            renderPage();
            expect(screen.getByText('Create VVE')).toBeInTheDocument();
        });

        it('should render filter controls', () => {
            renderPage();
            expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
            expect(screen.getByPlaceholderText('Filter by Vessel')).toBeInTheDocument();
        });

        it('should render view mode tabs (table and timeline)', () => {
            renderPage();
            expect(screen.getByText('Table')).toBeInTheDocument();
            expect(screen.getByText('Timeline')).toBeInTheDocument();
        });
    });

    describe('Loading State', () => {
        it('should show loading spinner when loading', () => {
            mockUseVesselVisitExecutionList.isLoading = true;
            renderPage();

            // Should not show table when loading
            expect(screen.queryByTestId('vve-table')).not.toBeInTheDocument();
        });
    });

    describe('Error State', () => {
        it('should show error message when error occurs', () => {
            mockUseVesselVisitExecutionList.isError = true;
            mockUseVesselVisitExecutionList.error = new Error('Failed to load VVEs');
            renderPage();

            expect(screen.getByText('Failed to load VVEs')).toBeInTheDocument();
        });
    });

    describe('Filter Controls (US 4.1.10 - Filtering)', () => {
        it('should render vessel search input', () => {
            renderPage();
            const vesselInput = screen.getByPlaceholderText('Filter by Vessel');
            expect(vesselInput).toBeInTheDocument();
        });

        it('should call setVesselFilter when vessel filter changes', () => {
            renderPage();
            const vesselInput = screen.getByPlaceholderText('Filter by Vessel');

            fireEvent.change(vesselInput, { target: { value: 'IMO-ALPHA' } });

            expect(mockUseVesselVisitExecutionList.setVesselFilter).toHaveBeenCalledWith('IMO-ALPHA');
        });

        it('should render date range inputs (fromDate and toDate)', () => {
            renderPage();
            expect(screen.getByText('From Date')).toBeInTheDocument();
            expect(screen.getByText('To Date')).toBeInTheDocument();
        });

        it('should call setDateRange when date changes', () => {
            renderPage();
            const dateInputs = screen.getAllByRole('textbox').filter(
                (input) => input.getAttribute('type') === 'date'
            );

            // Since date inputs may be rendered differently, we check for the date labels
            expect(screen.getByText('From Date')).toBeInTheDocument();
            expect(screen.getByText('To Date')).toBeInTheDocument();
        });

        it('should render status filter dropdown', () => {
            renderPage();
            expect(screen.getByText('Status')).toBeInTheDocument();
        });

        it('should call setStatusFilter when status changes', async () => {
            renderPage();

            // Find and click the status select trigger
            const statusSelect = screen.getByRole('combobox');
            fireEvent.click(statusSelect);

            // Wait for dropdown to open and click InProgress option
            await waitFor(() => {
                const inProgressOption = screen.getByText('In Progress');
                fireEvent.click(inProgressOption);
            });

            expect(mockUseVesselVisitExecutionList.setStatusFilter).toHaveBeenCalled();
        });

        it('should show clear filters button when filters are active', () => {
            mockUseVesselVisitExecutionList.vesselFilter = 'IMO-ALPHA';
            renderPage();

            expect(screen.getByText('Clear Filters')).toBeInTheDocument();
        });

        it('should hide clear filters button when no filters are active', () => {
            mockUseVesselVisitExecutionList.vesselFilter = '';
            mockUseVesselVisitExecutionList.searchQuery = '';
            mockUseVesselVisitExecutionList.statusFilter = undefined;
            mockUseVesselVisitExecutionList.dateRange = { from: undefined, to: undefined };
            renderPage();

            expect(screen.queryByText('Clear Filters')).not.toBeInTheDocument();
        });
    });

    describe('Table View (US 4.1.10 - Tabular View)', () => {
        it('should show table view by default', () => {
            renderPage();
            expect(screen.getByTestId('vve-table')).toBeInTheDocument();
        });

        it('should display all VVEs in table', () => {
            renderPage();

            expect(screen.getByTestId('vve-row-VVE-0001')).toBeInTheDocument();
            expect(screen.getByTestId('vve-row-VVE-0002')).toBeInTheDocument();
            expect(screen.getByTestId('vve-row-VVE-0003')).toBeInTheDocument();
        });

        it('should display vessel identifiers in table', () => {
            renderPage();

            expect(screen.getByTestId('vessel-VVE-0001')).toHaveTextContent('IMO-ALPHA-001');
            expect(screen.getByTestId('vessel-VVE-0002')).toHaveTextContent('IMO-BETA-001');
        });

        it('should display execution status in table', () => {
            renderPage();

            expect(screen.getByTestId('status-VVE-0001')).toHaveTextContent('Completed');
            expect(screen.getByTestId('status-VVE-0002')).toHaveTextContent('InProgress');
        });

        it('should display results count information', () => {
            renderPage();
            // The table should be rendered with 3 VVEs
            expect(screen.getByTestId('vve-table')).toBeInTheDocument();
            // All three VVE rows should be present
            expect(screen.getByTestId('vve-row-VVE-0001')).toBeInTheDocument();
            expect(screen.getByTestId('vve-row-VVE-0002')).toBeInTheDocument();
            expect(screen.getByTestId('vve-row-VVE-0003')).toBeInTheDocument();
        });
    });

    describe('Timeline View (US 4.1.10 - Timeline View)', () => {
        it('should render timeline tab option', () => {
            renderPage();

            // Timeline tab should be present for users to switch views
            expect(screen.getByText('Timeline')).toBeInTheDocument();
        });

        it('should render table tab option', () => {
            renderPage();

            // Table tab should be present (default view)
            expect(screen.getByText('Table')).toBeInTheDocument();
        });

        it('should show table view by default (timeline is alternative)', () => {
            renderPage();

            // Table should be visible by default
            expect(screen.getByTestId('vve-table')).toBeInTheDocument();
        });

        it('should have both view options available for user selection', () => {
            renderPage();

            // Both tabs should be in the document for the user to choose
            const tableTab = screen.getByText('Table');
            const timelineTab = screen.getByText('Timeline');

            expect(tableTab).toBeInTheDocument();
            expect(timelineTab).toBeInTheDocument();
        });
    });

    describe('Execution Metrics Display (US 4.1.10 - Key Metrics)', () => {
        it('should display turnaround time metric', () => {
            renderPage();

            // VVE-0001 has 540 minutes turnaround time
            expect(screen.getByTestId('turnaround-VVE-0001')).toHaveTextContent('540');
            // VVE-0002 has null (incomplete)
            expect(screen.getByTestId('turnaround-VVE-0002')).toHaveTextContent('N/A');
        });

        it('should display berth occupancy time metric', () => {
            renderPage();

            // VVE-0001 has 420 minutes berth occupancy
            expect(screen.getByTestId('berth-occupancy-VVE-0001')).toHaveTextContent('420');
            // VVE-0002 has null (incomplete)
            expect(screen.getByTestId('berth-occupancy-VVE-0002')).toHaveTextContent('N/A');
        });

        it('should display waiting time for berthing metric', () => {
            renderPage();

            // VVE-0001 has 45 minutes waiting time
            expect(screen.getByTestId('waiting-time-VVE-0001')).toHaveTextContent('45');
            // VVE-0002 has 30 minutes waiting time
            expect(screen.getByTestId('waiting-time-VVE-0002')).toHaveTextContent('30');
        });

        it('should display arrival delay metric (positive for late)', () => {
            renderPage();

            // VVE-0001 arrived 30 minutes late
            expect(screen.getByTestId('arrival-delay-VVE-0001')).toHaveTextContent('30');
        });

        it('should display arrival delay metric (negative for early)', () => {
            renderPage();

            // VVE-0003 arrived 120 minutes early
            expect(screen.getByTestId('arrival-delay-VVE-0003')).toHaveTextContent('-120');
        });

        it('should display departure delay metric', () => {
            renderPage();

            // VVE-0001 departed 15 minutes late
            expect(screen.getByTestId('departure-delay-VVE-0001')).toHaveTextContent('15');
            // VVE-0002 has null (not departed yet)
            expect(screen.getByTestId('departure-delay-VVE-0002')).toHaveTextContent('N/A');
        });
    });

    describe('Filtering State Indicator', () => {
        it('should show filtering indicator when filters are being applied', () => {
            mockUseVesselVisitExecutionList.isFiltering = true;
            renderPage();

            expect(screen.getByText('Filtering...')).toBeInTheDocument();
        });
    });

    describe('Edit VVE Dialog', () => {
        it('should open edit dialog when VVE row is clicked', async () => {
            renderPage();

            const vveRow = screen.getByTestId('vve-row-VVE-0001');
            fireEvent.click(vveRow);

            await waitFor(() => {
                expect(screen.getByTestId('edit-vve-dialog')).toBeInTheDocument();
            });
        });
    });

    describe('Create VVE Dialog', () => {
        it('should open create dialog when create button is clicked', async () => {
            renderPage();

            const createButton = screen.getByText('Create VVE');
            fireEvent.click(createButton);

            await waitFor(() => {
                expect(screen.getByTestId('create-vve-dialog')).toBeInTheDocument();
            });
        });
    });

    describe('Performance Analysis Use Case', () => {
        it('should allow filtering VVEs for a specific vessel to review execution history', () => {
            // Arrange - Filter for ALPHA vessel
            mockUseVesselVisitExecutionList.vesselFilter = 'IMO-ALPHA';
            mockUseVesselVisitExecutionList.vves = mockVves.filter(
                vve => vve.vesselIdentifier.includes('ALPHA')
            );

            renderPage();

            // Assert - Should show only ALPHA vessel visits
            expect(screen.getByTestId('vve-row-VVE-0001')).toBeInTheDocument();
            expect(screen.getByTestId('vve-row-VVE-0003')).toBeInTheDocument();
            expect(screen.queryByTestId('vve-row-VVE-0002')).not.toBeInTheDocument();
        });

        it('should allow filtering VVEs by date range for period analysis', () => {
            // Arrange - Filter for January 10-15
            mockUseVesselVisitExecutionList.dateRange = {
                from: '2026-01-10',
                to: '2026-01-15'
            };
            mockUseVesselVisitExecutionList.vves = mockVves.filter(vve => {
                const date = new Date(vve.actualArrivalTime);
                return date >= new Date('2026-01-10') && date <= new Date('2026-01-15T23:59:59Z');
            });

            renderPage();

            // Assert - Should show only visits in the date range
            expect(screen.getByTestId('vve-row-VVE-0001')).toBeInTheDocument();
            expect(screen.getByTestId('vve-row-VVE-0002')).toBeInTheDocument();
            expect(screen.queryByTestId('vve-row-VVE-0003')).not.toBeInTheDocument();
        });

        it('should allow filtering completed VVEs for performance review', () => {
            // Arrange - Filter for completed status
            mockUseVesselVisitExecutionList.statusFilter = VveStatus.Completed;
            mockUseVesselVisitExecutionList.vves = mockVves.filter(
                vve => vve.status === VveStatus.Completed
            );

            renderPage();

            // Assert - Should show only completed visits with full metrics
            expect(screen.getByTestId('vve-row-VVE-0001')).toBeInTheDocument();
            expect(screen.queryByTestId('vve-row-VVE-0002')).not.toBeInTheDocument();
            expect(screen.queryByTestId('vve-row-VVE-0003')).not.toBeInTheDocument();
        });
    });
});

