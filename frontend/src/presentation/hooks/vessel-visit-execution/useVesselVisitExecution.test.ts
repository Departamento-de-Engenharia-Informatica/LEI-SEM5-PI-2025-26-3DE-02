import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    useVesselVisitExecutionList,
    useAvailableVvns,
    useCreateVve,
    useUpdateVve,
} from './useVesselVisitExecution';
import { createQueryWrapper } from '@/test/test-utils';
import { VveStatus } from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';

/**
 * Unit Tests - SUT = Classe (VVE Hooks)
 * 
 * Tests for US4.1.7: Create a Vessel Visit Execution (VVE) record
 * 
 * Acceptance Criteria:
 * - The REST API must allow creating a new VVE referencing an existing VVN
 * - Recorded fields: vessel identifier, actual arrival time, creator user ID
 * - Auto-generated VVE identifier (pattern like VVN IDs)
 * - Once created, VVE must be marked as "In Progress"
 * - The SPA must ease VVE creation using available VVN information
 */

// --- Mocks (must be hoisted) ---
const hoisted = vi.hoisted(() => {
    const mockRepository = {
        getAll: vi.fn(),
        getById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        getAvailableVvns: vi.fn(),
    };

    const mockToast = vi.fn();
    const mockInvalidateQueries = vi.fn();

    return {
        mockRepository,
        mockToast,
        mockInvalidateQueries,
    };
});

vi.mock('@/infrastructure/vessel-visit-execution/di/vesselVisitExecutionContainer', () => ({
    vesselVisitExecutionContainer: {
        repository: {
            getAll: (...args: any[]) => hoisted.mockRepository.getAll(...args),
            getById: (...args: any[]) => hoisted.mockRepository.getById(...args),
            create: (...args: any[]) => hoisted.mockRepository.create(...args),
            update: (...args: any[]) => hoisted.mockRepository.update(...args),
            delete: (...args: any[]) => hoisted.mockRepository.delete(...args),
            getAvailableVvns: (...args: any[]) => hoisted.mockRepository.getAvailableVvns(...args),
        },
    },
}));

vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQueryClient: () => ({
            invalidateQueries: hoisted.mockInvalidateQueries,
        }),
    };
});

vi.mock('@/presentation/hooks/use-toast', () => ({
    toast: (config: any) => hoisted.mockToast(config),
}));

// Destructure for easier access in tests
const { mockRepository, mockToast, mockInvalidateQueries } = hoisted;

describe('useVesselVisitExecutionList (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRepository.getAll.mockResolvedValue([]);
    });

    const mockVves = [
        {
            id: 'VVE-0001',
            vvnId: 1001,
            vesselIdentifier: 'IMO9876543',
            actualArrivalTime: '2026-01-05T08:30:00Z',
            status: VveStatus.InProgress,
            createdByUserId: 'user-001',
            createdByName: 'Test Operator',
            createdAt: '2026-01-05T08:00:00Z',
        },
        {
            id: 'VVE-0002',
            vvnId: 1002,
            vesselIdentifier: 'IMO1111111',
            actualArrivalTime: '2026-01-06T10:00:00Z',
            status: VveStatus.Completed,
            createdByUserId: 'user-002',
            createdByName: 'Another Operator',
            createdAt: '2026-01-06T09:00:00Z',
        },
    ];

    describe('Initial State', () => {
        it('should return loading state initially', () => {
            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            expect(result.current.isLoading).toBe(true);
            expect(result.current.vves).toEqual([]);
        });

        it('should load data successfully', async () => {
            mockRepository.getAll.mockResolvedValue(mockVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.vves).toEqual(mockVves);
            expect(result.current.isError).toBe(false);
        });
    });

    describe('Filtering', () => {
        it('should set status filter', async () => {
            mockRepository.getAll.mockResolvedValue(mockVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setStatusFilter(VveStatus.InProgress);
            });

            expect(result.current.statusFilter).toBe(VveStatus.InProgress);
        });

        it('should set vessel filter', async () => {
            mockRepository.getAll.mockResolvedValue(mockVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setVesselFilter('IMO9876543');
            });

            expect(result.current.vesselFilter).toBe('IMO9876543');
        });

        it('should set date range filter', async () => {
            mockRepository.getAll.mockResolvedValue(mockVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setDateRange({ from: '2026-01-05', to: '2026-01-06' });
            });

            expect(result.current.dateRange).toEqual({ from: '2026-01-05', to: '2026-01-06' });
        });

        it('should filter locally by search query (client-side)', async () => {
            mockRepository.getAll.mockResolvedValue(mockVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setSearchQuery('VVE-0001');
            });

            expect(result.current.vves).toHaveLength(1);
            expect(result.current.vves[0].id).toBe('VVE-0001');
        });
    });
});

describe('useAvailableVvns (US4.1.7)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const mockAvailableVvns = [
        {
            id: 2001,
            imoNumber: 'IMO2222222',
            estimatedArrival: '2026-01-10T08:00:00Z',
            estimatedDeparture: '2026-01-10T18:00:00Z',
            status: 'Approved',
            assignedDockId: 5,
        },
        {
            id: 2002,
            imoNumber: 'IMO3333333',
            estimatedArrival: '2026-01-11T10:00:00Z',
            estimatedDeparture: '2026-01-11T20:00:00Z',
            status: 'Approved',
            assignedDockId: 7,
        },
    ];

    it('should return loading state initially', () => {
        mockRepository.getAvailableVvns.mockResolvedValue([]);

        const { result } = renderHook(() => useAvailableVvns(), {
            wrapper: createQueryWrapper(),
        });

        expect(result.current.isLoading).toBe(true);
    });

    it('should load available VVNs for VVE creation', async () => {
        mockRepository.getAvailableVvns.mockResolvedValue(mockAvailableVvns);

        const { result } = renderHook(() => useAvailableVvns(), {
            wrapper: createQueryWrapper(),
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.vvns).toEqual(mockAvailableVvns);
        expect(result.current.vvns).toHaveLength(2);
    });

    it('should provide VVN info for SPA to ease VVE creation', async () => {
        mockRepository.getAvailableVvns.mockResolvedValue(mockAvailableVvns);

        const { result } = renderHook(() => useAvailableVvns(), {
            wrapper: createQueryWrapper(),
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        // Verify all required fields for VVE creation are present
        const vvn = result.current.vvns[0];
        expect(vvn.id).toBeDefined();
        expect(vvn.imoNumber).toBeDefined();
        expect(vvn.estimatedArrival).toBeDefined();
        expect(vvn.assignedDockId).toBeDefined();
    });
});

describe('useCreateVve (US4.1.7)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const createdVve = {
        id: 'VVE-0003',
        vvnId: 3001,
        vesselIdentifier: 'IMO4444444',
        actualArrivalTime: '2026-01-12T09:00:00Z',
        status: VveStatus.InProgress, // Must be InProgress per US4.1.7
        createdByUserId: 'user-003',
        createdByName: 'Creating Operator',
        createdAt: '2026-01-12T09:00:00Z',
    };

    it('should create VVE with required fields (US4.1.7)', async () => {
        mockRepository.create.mockResolvedValue(createdVve);

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        let createdResult: any;
        await act(async () => {
            createdResult = await result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        expect(createdResult).toBeDefined();
        expect(createdResult.id).toBe('VVE-0003');
        expect(createdResult.status).toBe(VveStatus.InProgress);
    });

    it('should generate automatic VVE identifier (US4.1.7)', async () => {
        mockRepository.create.mockResolvedValue(createdVve);

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        let createdResult: any;
        await act(async () => {
            createdResult = await result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        // ID should match pattern like VVN IDs (VVE-XXXX)
        expect(createdResult.id).toMatch(/^VVE-\d{4}$/);
    });

    it('should invalidate queries on successful creation', async () => {
        mockRepository.create.mockResolvedValue(createdVve);

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        await act(async () => {
            await result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        expect(mockInvalidateQueries).toHaveBeenCalledWith({
            queryKey: ['vesselVisitExecutions'],
        });
        expect(mockInvalidateQueries).toHaveBeenCalledWith({
            queryKey: ['availableVvns'],
        });
    });

    it('should show success toast on creation', async () => {
        mockRepository.create.mockResolvedValue(createdVve);

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        await act(async () => {
            await result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        expect(mockToast).toHaveBeenCalledWith(
            expect.objectContaining({
                title: expect.stringContaining('VVE Created'),
            })
        );
    });

    it('should track loading state during creation', async () => {
        let resolvePromise: (value: any) => void;
        const promise = new Promise((resolve) => {
            resolvePromise = resolve;
        });
        mockRepository.create.mockReturnValue(promise);

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        expect(result.current.isLoading).toBe(false);

        act(() => {
            result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        await waitFor(() => {
            expect(result.current.isLoading).toBe(true);
        });

        await act(async () => {
            resolvePromise!(createdVve);
        });

        await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
        });
    });

    it('should show error toast on creation failure', async () => {
        mockRepository.create.mockRejectedValue(new Error('Network error'));

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        await act(async () => {
            await result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        expect(mockToast).toHaveBeenCalledWith(
            expect.objectContaining({
                variant: 'destructive',
            })
        );
    });

    it('should return null on creation failure', async () => {
        mockRepository.create.mockRejectedValue(new Error('Network error'));

        const { result } = renderHook(() => useCreateVve(), {
            wrapper: createQueryWrapper(),
        });

        let createdResult: any;
        await act(async () => {
            createdResult = await result.current.createVve({
                vvnId: 3001,
                vesselIdentifier: 'IMO4444444',
                actualArrivalTime: '2026-01-12T09:00:00Z',
            });
        });

        expect(createdResult).toBeNull();
    });
});

describe('useUpdateVve', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const updatedVve = {
        id: 'VVE-0001',
        vvnId: 1001,
        vesselIdentifier: 'IMO9876543',
        actualArrivalTime: '2026-01-05T08:30:00Z',
        berthingTime: '2026-01-05T09:00:00Z',
        status: VveStatus.InProgress,
        createdByUserId: 'user-001',
        createdByName: 'Test Operator',
    };

    it('should update VVE successfully', async () => {
        mockRepository.update.mockResolvedValue(updatedVve);

        const { result } = renderHook(() => useUpdateVve(), {
            wrapper: createQueryWrapper(),
        });

        let updateResult: any;
        await act(async () => {
            updateResult = await result.current.updateVve('VVE-0001', {
                berthingTime: '2026-01-05T09:00:00Z',
            });
        });

        expect(updateResult).toBeDefined();
        expect(updateResult.berthingTime).toBe('2026-01-05T09:00:00Z');
    });

    it('should invalidate queries on successful update', async () => {
        mockRepository.update.mockResolvedValue(updatedVve);

        const { result } = renderHook(() => useUpdateVve(), {
            wrapper: createQueryWrapper(),
        });

        await act(async () => {
            await result.current.updateVve('VVE-0001', {
                berthingTime: '2026-01-05T09:00:00Z',
            });
        });

        expect(mockInvalidateQueries).toHaveBeenCalledWith({
            queryKey: ['vesselVisitExecutions'],
        });
    });

    it('should show success toast on update', async () => {
        mockRepository.update.mockResolvedValue(updatedVve);

        const { result } = renderHook(() => useUpdateVve(), {
            wrapper: createQueryWrapper(),
        });

        await act(async () => {
            await result.current.updateVve('VVE-0001', {
                berthingTime: '2026-01-05T09:00:00Z',
            });
        });

        expect(mockToast).toHaveBeenCalledWith(
            expect.objectContaining({
                title: expect.stringContaining('VVE Updated'),
            })
        );
    });
});

/**
 * US 4.1.10: Search and list VVEs over a given period or for a specific vessel
 *
 * Acceptance Criteria:
 * - The REST API must support filtering VVEs by date range, vessel, or execution status.
 * - The SPA must present this data in a tabular or timeline view.
 * - Results must include key execution metrics.
 */
describe('useVesselVisitExecutionList - US 4.1.10 Search and List', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRepository.getAll.mockResolvedValue([]);
    });

    const mockVvesWithMetrics = [
        {
            id: 'VVE-4101',
            vvnId: 4101,
            vesselIdentifier: 'IMO-ALPHA-001',
            actualArrivalTime: '2026-02-10T08:00:00Z',
            berthingTime: '2026-02-10T08:30:00Z',
            unberthingTime: '2026-02-10T16:00:00Z',
            actualDepartureTime: '2026-02-10T17:00:00Z',
            estimatedArrival: '2026-02-10T07:30:00Z',
            estimatedDeparture: '2026-02-10T16:30:00Z',
            status: VveStatus.Completed,
            createdByUserId: 'user-001',
            createdByName: 'Logistics Operator 1',
            createdAt: '2026-02-10T07:00:00Z',
            metrics: {
                turnaroundTimeMinutes: 540,
                arrivalDelayMinutes: 30,
                departureDelayMinutes: 30,
                waitingForBerthingMinutes: 30,
                berthOccupancyMinutes: 450,
            },
        },
        {
            id: 'VVE-4102',
            vvnId: 4102,
            vesselIdentifier: 'IMO-BETA-001',
            actualArrivalTime: '2026-02-15T10:00:00Z',
            berthingTime: '2026-02-15T10:45:00Z',
            unberthingTime: null,
            actualDepartureTime: null,
            estimatedArrival: '2026-02-15T10:00:00Z',
            estimatedDeparture: '2026-02-15T20:00:00Z',
            status: VveStatus.InProgress,
            createdByUserId: 'user-002',
            createdByName: 'Logistics Operator 2',
            createdAt: '2026-02-15T09:30:00Z',
            metrics: {
                turnaroundTimeMinutes: null,
                arrivalDelayMinutes: 0,
                departureDelayMinutes: null,
                waitingForBerthingMinutes: 45,
                berthOccupancyMinutes: null,
            },
        },
        {
            id: 'VVE-4103',
            vvnId: 4103,
            vesselIdentifier: 'IMO-ALPHA-001',
            actualArrivalTime: '2026-02-20T06:00:00Z',
            berthingTime: null,
            unberthingTime: null,
            actualDepartureTime: null,
            estimatedArrival: '2026-02-20T08:00:00Z',
            estimatedDeparture: '2026-02-20T16:00:00Z',
            status: VveStatus.InProgress,
            createdByUserId: 'user-001',
            createdByName: 'Logistics Operator 1',
            createdAt: '2026-02-20T05:30:00Z',
            metrics: {
                turnaroundTimeMinutes: null,
                arrivalDelayMinutes: -120,
                departureDelayMinutes: null,
                waitingForBerthingMinutes: null,
                berthOccupancyMinutes: null,
            },
        },
    ];

    describe('Date Range Filtering', () => {
        it('should set date range filter', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setDateRange({ from: '2026-02-10', to: '2026-02-16' });
            });

            expect(result.current.dateRange).toEqual({ from: '2026-02-10', to: '2026-02-16' });
        });

        it('should set only fromDate in date range', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setDateRange({ from: '2026-02-15' });
            });

            expect(result.current.dateRange).toEqual({ from: '2026-02-15' });
        });

        it('should set only toDate in date range', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setDateRange({ to: '2026-02-15' });
            });

            expect(result.current.dateRange).toEqual({ to: '2026-02-15' });
        });
    });

    describe('Vessel Filtering', () => {
        it('should set vessel filter for specific vessel search', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setVesselFilter('IMO-ALPHA-001');
            });

            expect(result.current.vesselFilter).toBe('IMO-ALPHA-001');
        });

        it('should support partial vessel identifier search', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setVesselFilter('ALPHA');
            });

            expect(result.current.vesselFilter).toBe('ALPHA');
        });
    });

    describe('Status Filtering', () => {
        it('should filter by InProgress status', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setStatusFilter(VveStatus.InProgress);
            });

            expect(result.current.statusFilter).toBe(VveStatus.InProgress);
        });

        it('should filter by Completed status', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setStatusFilter(VveStatus.Completed);
            });

            expect(result.current.statusFilter).toBe(VveStatus.Completed);
        });

        it('should clear status filter', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setStatusFilter(VveStatus.Completed);
            });

            act(() => {
                result.current.setStatusFilter(undefined);
            });

            expect(result.current.statusFilter).toBeUndefined();
        });
    });

    describe('Execution Metrics in Results', () => {
        it('should return VVEs with turnaround time metric', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const completedVve = result.current.vves.find(v => v.id === 'VVE-4101');
            expect(completedVve?.metrics.turnaroundTimeMinutes).toBe(540);
        });

        it('should return VVEs with berth occupancy metric', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const completedVve = result.current.vves.find(v => v.id === 'VVE-4101');
            expect(completedVve?.metrics.berthOccupancyMinutes).toBe(450);
        });

        it('should return VVEs with waiting time for berthing metric', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const inProgressVve = result.current.vves.find(v => v.id === 'VVE-4102');
            expect(inProgressVve?.metrics.waitingForBerthingMinutes).toBe(45);
        });

        it('should return VVEs with arrival delay metric (positive for late)', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const lateArrivalVve = result.current.vves.find(v => v.id === 'VVE-4101');
            expect(lateArrivalVve?.metrics.arrivalDelayMinutes).toBe(30);
        });

        it('should return VVEs with arrival delay metric (negative for early)', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const earlyArrivalVve = result.current.vves.find(v => v.id === 'VVE-4103');
            expect(earlyArrivalVve?.metrics.arrivalDelayMinutes).toBe(-120);
        });

        it('should return VVEs with departure delay metric', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const completedVve = result.current.vves.find(v => v.id === 'VVE-4101');
            expect(completedVve?.metrics.departureDelayMinutes).toBe(30);
        });

        it('should return null metrics for incomplete VVEs', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            const inProgressVve = result.current.vves.find(v => v.id === 'VVE-4102');
            expect(inProgressVve?.metrics.turnaroundTimeMinutes).toBeNull();
            expect(inProgressVve?.metrics.berthOccupancyMinutes).toBeNull();
            expect(inProgressVve?.metrics.departureDelayMinutes).toBeNull();
        });
    });

    describe('Client-side Search (Additional Filtering)', () => {
        it('should filter VVEs by search query on ID', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setSearchQuery('VVE-4101');
            });

            expect(result.current.vves).toHaveLength(1);
            expect(result.current.vves[0].id).toBe('VVE-4101');
        });

        it('should filter VVEs by search query on vessel identifier', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setSearchQuery('BETA');
            });

            expect(result.current.vves).toHaveLength(1);
            expect(result.current.vves[0].vesselIdentifier).toBe('IMO-BETA-001');
        });

        it('should filter VVEs by search query on creator name', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setSearchQuery('Operator 2');
            });

            expect(result.current.vves).toHaveLength(1);
            expect(result.current.vves[0].createdByName).toBe('Logistics Operator 2');
        });
    });

    describe('Filtering State Indicator', () => {
        it('should indicate when filtering is in progress (debounce)', async () => {
            mockRepository.getAll.mockResolvedValue(mockVvesWithMetrics);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            act(() => {
                result.current.setVesselFilter('ALPHA');
            });

            // isFiltering should be true while debouncing
            expect(result.current.isFiltering).toBe(true);
        });
    });

    describe('Execution History Review (Vessel Performance Analysis)', () => {
        it('should allow reviewing execution history for a specific vessel', async () => {
            // Filter for ALPHA vessel - should return 2 visits
            const alphaVves = mockVvesWithMetrics.filter(v =>
                v.vesselIdentifier.includes('ALPHA')
            );
            mockRepository.getAll.mockResolvedValue(alphaVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Should return multiple visits for the same vessel
            expect(result.current.vves).toHaveLength(2);
            result.current.vves.forEach(vve => {
                expect(vve.vesselIdentifier).toContain('ALPHA');
            });
        });

        it('should provide metrics for performance comparison', async () => {
            const alphaVves = mockVvesWithMetrics.filter(v =>
                v.vesselIdentifier.includes('ALPHA')
            );
            mockRepository.getAll.mockResolvedValue(alphaVves);

            const { result } = renderHook(() => useVesselVisitExecutionList(), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            // Each VVE should have metrics for comparison
            result.current.vves.forEach(vve => {
                expect(vve.metrics).toBeDefined();
                expect(vve.metrics).toHaveProperty('turnaroundTimeMinutes');
                expect(vve.metrics).toHaveProperty('arrivalDelayMinutes');
                expect(vve.metrics).toHaveProperty('waitingForBerthingMinutes');
            });
        });
    });
});

