import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useOperationPlanList } from './useOperationPlanList';
import { createQueryWrapper } from '@/test/test-utils';
import { OperationPlanStatus } from '@/domain/operation-plan/entities/OperationPlan';

/**
 * Unit Tests - SUT = Classe (useOperationPlanList Hook)
 * 
 * Tests for US4.1.3: Search and list Operation Plans for a given day or period
 * 
 * Acceptance Criteria:
 * - The SPA must provide a searchable and filterable table
 * - Results must be sortable (e.g., by start time, vessel name, or expected delay)
 */

// --- Mocks ---
const mockRepository = {
    getOperationPlans: vi.fn(),
};

vi.mock('@/infrastructure/operation-plan/di/operationPlanContainer', () => ({
    operationPlanContainer: {
        repository: {
            getOperationPlans: (params: any) => mockRepository.getOperationPlans(params),
        },
    },
}));

describe('useOperationPlanList (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRepository.getOperationPlans.mockResolvedValue([]);
    });

    const mockPlans = [
        {
            id: 'plan-1',
            vvnId: 'VVN-001',
            targetDate: '2026-01-15',
            algorithm: 'genetic',
            status: OperationPlanStatus.Draft,
            tasks: [{ vesselExternalId: 'VESSEL-ALPHA', location: 'Dock-A1' }],
        },
        {
            id: 'plan-2',
            vvnId: 'VVN-002',
            targetDate: '2026-01-16',
            algorithm: 'heuristic',
            status: OperationPlanStatus.Approved,
            tasks: [{ vesselExternalId: 'VESSEL-BETA', location: 'Dock-B1' }],
        },
    ];

    describe('Initial State', () => {
        it('should return loading state initially', () => {
            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            expect(result.current.isLoading).toBe(true);
            expect(result.current.plans).toEqual([]);
        });

        it('should load data successfully', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.plans).toEqual(mockPlans);
            expect(result.current.isError).toBe(false);
        });

        it('should handle error state', async () => {
            mockRepository.getOperationPlans.mockRejectedValue(new Error('Network error'));

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isError).toBe(true));

            expect(result.current.error).toBeDefined();
        });
    });

    describe('Date Range Filtering (US4.1.3)', () => {
        it('should set start date filter', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setStartDate('2026-01-15');
            });

            expect(result.current.startDate).toBe('2026-01-15');
        });

        it('should set end date filter', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setEndDate('2026-01-20');
            });

            expect(result.current.endDate).toBe('2026-01-20');
        });

        it('should accept initial date options', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(
                () => useOperationPlanList({
                    initialStartDate: '2026-01-01',
                    initialEndDate: '2026-01-31',
                }),
                { wrapper: createQueryWrapper() }
            );

            expect(result.current.startDate).toBe('2026-01-01');
            expect(result.current.endDate).toBe('2026-01-31');
        });
    });

    describe('Vessel Identifier Filtering (US4.1.3)', () => {
        it('should set vessel search filter', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setVesselSearch('ALPHA');
            });

            expect(result.current.vesselSearch).toBe('ALPHA');
        });
    });

    describe('Status Filtering', () => {
        it('should set status filter', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setStatusFilter(OperationPlanStatus.Approved);
            });

            expect(result.current.statusFilter).toBe(OperationPlanStatus.Approved);
        });
    });

    describe('Sorting (US4.1.3)', () => {
        it('should have default sort by targetDate descending', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.sortBy).toBe('targetDate');
            expect(result.current.sortOrder).toBe('desc');
        });

        it('should toggle sort order when clicking same field', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Default is desc, toggle to asc
            act(() => {
                result.current.handleSort('targetDate');
            });

            expect(result.current.sortBy).toBe('targetDate');
            expect(result.current.sortOrder).toBe('asc');

            // Toggle again to desc
            act(() => {
                result.current.handleSort('targetDate');
            });

            expect(result.current.sortOrder).toBe('desc');
        });

        it('should change sort field and reset to desc', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Change to different field
            act(() => {
                result.current.handleSort('status');
            });

            expect(result.current.sortBy).toBe('status');
            expect(result.current.sortOrder).toBe('desc');
        });

        it('should support sorting by algorithm', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.handleSort('algorithm');
            });

            expect(result.current.sortBy).toBe('algorithm');
        });
    });

    describe('Clear Filters', () => {
        it('should clear all filters', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Set all filters
            act(() => {
                result.current.setStartDate('2026-01-15');
                result.current.setEndDate('2026-01-20');
                result.current.setVesselSearch('VESSEL');
                result.current.setStatusFilter(OperationPlanStatus.Draft);
            });

            expect(result.current.startDate).toBe('2026-01-15');
            expect(result.current.endDate).toBe('2026-01-20');
            expect(result.current.vesselSearch).toBe('VESSEL');
            expect(result.current.statusFilter).toBe(OperationPlanStatus.Draft);

            // Clear all
            act(() => {
                result.current.clearFilters();
            });

            expect(result.current.startDate).toBeUndefined();
            expect(result.current.endDate).toBeUndefined();
            expect(result.current.vesselSearch).toBe('');
            expect(result.current.statusFilter).toBeUndefined();
        });
    });

    describe('Query Parameters Construction', () => {
        it('should call repository with correct query params', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Verify initial call with default sort params
            expect(mockRepository.getOperationPlans).toHaveBeenCalledWith({
                sortBy: 'targetDate',
                sortOrder: 'desc',
            });
        });

        it('should include all filter params when set', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(
                () => useOperationPlanList({
                    initialStartDate: '2026-01-01',
                    initialEndDate: '2026-01-31',
                }),
                { wrapper: createQueryWrapper() }
            );

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Update filters
            act(() => {
                result.current.setVesselSearch('MAERSK');
                result.current.setStatusFilter(OperationPlanStatus.Approved);
            });

            // Wait for re-fetch
            await waitFor(() => {
                const lastCall = mockRepository.getOperationPlans.mock.calls.slice(-1)[0][0];
                return lastCall.vesselId === 'MAERSK';
            });

            const lastCall = mockRepository.getOperationPlans.mock.calls.slice(-1)[0][0];
            expect(lastCall).toMatchObject({
                startDate: '2026-01-01',
                endDate: '2026-01-31',
                vesselId: 'MAERSK',
                status: OperationPlanStatus.Approved,
                sortBy: 'targetDate',
                sortOrder: 'desc',
            });
        });
    });

    describe('Refetch', () => {
        it('should refetch data when refetch is called', async () => {
            mockRepository.getOperationPlans.mockResolvedValue(mockPlans);

            const { result } = renderHook(() => useOperationPlanList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const initialCallCount = mockRepository.getOperationPlans.mock.calls.length;

            await act(async () => {
                await result.current.refetch();
            });

            expect(mockRepository.getOperationPlans.mock.calls.length).toBeGreaterThan(initialCallCount);
        });
    });
});
