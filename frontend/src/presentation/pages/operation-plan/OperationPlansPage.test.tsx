import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import OperationPlansPage from './OperationPlansPage';
import { OperationPlanStatus } from '@/domain/operation-plan/entities/OperationPlan';

/**
 * Component Tests - SUT = Classe (OperationPlansPage)
 * 
 * Tests for US4.1.3: Search and list Operation Plans for a given day or period
 * 
 * Acceptance Criteria:
 * - The SPA must provide a searchable and filterable table showing plan summaries
 * - Results must be sortable (e.g., by start time, vessel name, or expected delay)
 */

// --- Mocks ---
const mockUseOperationPlanList = {
    plans: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    startDate: undefined as string | undefined,
    setStartDate: vi.fn(),
    endDate: undefined as string | undefined,
    setEndDate: vi.fn(),
    vesselSearch: '',
    setVesselSearch: vi.fn(),
    statusFilter: undefined as OperationPlanStatus | undefined,
    setStatusFilter: vi.fn(),
    clearFilters: vi.fn(),
    sortBy: 'targetDate' as const,
    sortOrder: 'desc' as const,
    handleSort: vi.fn(),
};

vi.mock('@/presentation/hooks/operation-plan/useOperationPlanList', () => ({
    useOperationPlanList: () => mockUseOperationPlanList,
}));

vi.mock('@/presentation/components/operation-plan/OperationPlanTable', () => ({
    OperationPlanTable: ({ plans, onRowClick }: any) => (
        <div data-testid="operation-plan-table">
            {plans.map((p: any) => (
                <div
                    key={p.id}
                    data-testid={`plan-row-${p.id}`}
                    onClick={() => onRowClick(p)}
                >
                    <span>{p.vvnId}</span>
                    <span>{p.targetDate}</span>
                    <span>{p.status}</span>
                </div>
            ))}
        </div>
    ),
}));

vi.mock('@/presentation/components/operation-plan/OperationPlanDetailsDialog', () => ({
    OperationPlanDetailsDialog: ({ open, plan }: any) =>
        open ? (
            <div data-testid="operation-plan-details-dialog">
                Details for {plan?.id}
            </div>
        ) : null,
}));

vi.mock('@/presentation/components/operation-plan/MissingPlansTab', () => ({
    MissingPlansTab: () => <div data-testid="missing-plans-tab">Missing Plans</div>,
}));

// Mock i18n
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: any) => {
            if (options?.count !== undefined) {
                return `${key} (${options.count})`;
            }
            return key;
        },
    }),
}));

describe('OperationPlansPage (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset mock state
        mockUseOperationPlanList.plans = [];
        mockUseOperationPlanList.isLoading = false;
        mockUseOperationPlanList.isError = false;
        mockUseOperationPlanList.error = null;
        mockUseOperationPlanList.startDate = undefined;
        mockUseOperationPlanList.endDate = undefined;
        mockUseOperationPlanList.vesselSearch = '';
        mockUseOperationPlanList.statusFilter = undefined;
    });

    const renderPage = () => {
        return render(
            <BrowserRouter>
                <OperationPlansPage />
            </BrowserRouter>
        );
    };

    describe('Page Rendering', () => {
        it('should render page title and description', () => {
            renderPage();

            expect(screen.getByText('operationPlan.title')).toBeInTheDocument();
            expect(screen.getByText('operationPlan.description')).toBeInTheDocument();
        });

        it('should render tabs for existing and missing plans', () => {
            renderPage();

            expect(screen.getByRole('tab', { name: /existing/i })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: /missing/i })).toBeInTheDocument();
        });
    });

    describe('Loading State', () => {
        it('should show loading spinner when loading', () => {
            mockUseOperationPlanList.isLoading = true;
            renderPage();

            // Should not show table when loading
            expect(screen.queryByTestId('operation-plan-table')).not.toBeInTheDocument();
        });
    });

    describe('Error State', () => {
        it('should show error message when error occurs', () => {
            mockUseOperationPlanList.isError = true;
            mockUseOperationPlanList.error = new Error('Failed to fetch plans');
            renderPage();

            expect(screen.getByText('Failed to fetch plans')).toBeInTheDocument();
        });
    });

    describe('Filter Controls (US4.1.3)', () => {
        it('should render vessel search input', () => {
            renderPage();

            const input = screen.getByPlaceholderText('operationPlan.filters.vesselPlaceholder');
            expect(input).toBeInTheDocument();
        });

        it('should render date range inputs', () => {
            renderPage();

            expect(screen.getByText('operationPlan.filters.startDate')).toBeInTheDocument();
            expect(screen.getByText('operationPlan.filters.endDate')).toBeInTheDocument();
        });

        it('should render status filter dropdown', () => {
            renderPage();

            expect(screen.getByText('operationPlan.filters.status')).toBeInTheDocument();
        });

        it('should call setVesselSearch when typing in search input', () => {
            renderPage();

            const input = screen.getByPlaceholderText('operationPlan.filters.vesselPlaceholder');
            fireEvent.change(input, { target: { value: 'MAERSK' } });

            expect(mockUseOperationPlanList.setVesselSearch).toHaveBeenCalledWith('MAERSK');
        });

        it('should render refresh button', () => {
            renderPage();

            const refreshButton = screen.getByText('common.refresh');
            expect(refreshButton).toBeInTheDocument();
        });

        it('should call refetch when refresh button clicked', () => {
            renderPage();

            const refreshButton = screen.getByText('common.refresh');
            fireEvent.click(refreshButton);

            expect(mockUseOperationPlanList.refetch).toHaveBeenCalled();
        });
    });

    describe('Clear Filters', () => {
        it('should show clear filters button when filters are active', () => {
            mockUseOperationPlanList.startDate = '2026-01-15';
            renderPage();

            expect(screen.getByText('operationPlan.filters.clear')).toBeInTheDocument();
        });

        it('should not show clear filters button when no filters active', () => {
            renderPage();

            expect(screen.queryByText('operationPlan.filters.clear')).not.toBeInTheDocument();
        });

        it('should call clearFilters when clear button clicked', () => {
            mockUseOperationPlanList.vesselSearch = 'VESSEL';
            renderPage();

            const clearButton = screen.getByText('operationPlan.filters.clear');
            fireEvent.click(clearButton);

            expect(mockUseOperationPlanList.clearFilters).toHaveBeenCalled();
        });
    });

    describe('Plans Table (US4.1.3)', () => {
        const mockPlans = [
            {
                id: 'plan-1',
                vvnId: 'VVN-001',
                targetDate: '2026-01-15',
                algorithm: 'genetic',
                status: OperationPlanStatus.Draft,
                tasks: [],
            },
            {
                id: 'plan-2',
                vvnId: 'VVN-002',
                targetDate: '2026-01-16',
                algorithm: 'heuristic',
                status: OperationPlanStatus.Approved,
                tasks: [],
            },
        ];

        it('should render plans table with data', () => {
            mockUseOperationPlanList.plans = mockPlans;
            renderPage();

            expect(screen.getByTestId('operation-plan-table')).toBeInTheDocument();
            expect(screen.getByText('VVN-001')).toBeInTheDocument();
            expect(screen.getByText('VVN-002')).toBeInTheDocument();
        });

        it('should show results count', () => {
            mockUseOperationPlanList.plans = mockPlans;
            renderPage();

            // The translation key is rendered with count interpolation
            expect(screen.getByText(/operationPlan\.results/)).toBeInTheDocument();
        });

        it('should open details dialog when row clicked', () => {
            mockUseOperationPlanList.plans = mockPlans;
            renderPage();

            const row = screen.getByTestId('plan-row-plan-1');
            fireEvent.click(row);

            expect(screen.getByTestId('operation-plan-details-dialog')).toBeInTheDocument();
            expect(screen.getByText('Details for plan-1')).toBeInTheDocument();
        });
    });

    describe('Tabs Navigation', () => {
        it('should have clickable missing plans tab', () => {
            renderPage();

            const missingTab = screen.getByRole('tab', { name: /missing/i });

            // Verify tab is present and clickable (doesn't throw)
            expect(missingTab).toBeInTheDocument();
            expect(() => fireEvent.click(missingTab)).not.toThrow();
        });
    });
});
