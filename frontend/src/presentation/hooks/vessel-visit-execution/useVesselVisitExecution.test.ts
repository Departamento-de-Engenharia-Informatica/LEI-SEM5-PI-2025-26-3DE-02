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
            vvnId: 2001,
            vesselName: 'MV Test Vessel',
            vesselIdentifier: 'IMO2222222',
            estimatedArrival: '2026-01-10T08:00:00Z',
            assignedDockId: 5,
        },
        {
            vvnId: 2002,
            vesselName: 'MV Another Vessel',
            vesselIdentifier: 'IMO3333333',
            estimatedArrival: '2026-01-11T10:00:00Z',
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
        expect(vvn.vvnId).toBeDefined();
        expect(vvn.vesselIdentifier).toBeDefined();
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                createdByUserId: 'user-003',
                createdByName: 'Creating Operator',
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
                userId: 'user-001',
                userName: 'Test Operator',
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
                userId: 'user-001',
                userName: 'Test Operator',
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
                userId: 'user-001',
                userName: 'Test Operator',
            });
        });

        expect(mockToast).toHaveBeenCalledWith(
            expect.objectContaining({
                title: expect.stringContaining('VVE Updated'),
            })
        );
    });
});
