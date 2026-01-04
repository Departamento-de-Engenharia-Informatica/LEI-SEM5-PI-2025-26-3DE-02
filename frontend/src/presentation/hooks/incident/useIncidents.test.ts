import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useIncidents, useIncidentMutations } from './useIncidents';
import { createQueryWrapper } from '@/test/test-utils';

/**
 * Unit Tests - SUT = Classe (Incident Hooks)
 * 
 * Tests for US4.1.13: Record and manage incidents
 * 
 * Acceptance Criteria:
 * - CRUD operations for incidents
 * - Filtering by vessel, date range, severity, status
 * - Associate/detach VVEs
 * - Auto-duration calculation when resolved
 */

// --- Mocks (must be hoisted) ---
const hoisted = vi.hoisted(() => {
    const mockRepository = {
        getIncidents: vi.fn(),
        createIncident: vi.fn(),
        updateIncident: vi.fn(),
        deleteIncident: vi.fn(),
    };
    const mockInvalidateQueries = vi.fn();

    return { mockRepository, mockInvalidateQueries };
});

vi.mock('@/infrastructure/incident/di/incidentContainer', () => ({
    incidentRepository: {
        getIncidents: (...args: any[]) => hoisted.mockRepository.getIncidents(...args),
        createIncident: (...args: any[]) => hoisted.mockRepository.createIncident(...args),
        updateIncident: (...args: any[]) => hoisted.mockRepository.updateIncident(...args),
        deleteIncident: (...args: any[]) => hoisted.mockRepository.deleteIncident(...args),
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

vi.mock('../auth/useAuth', () => ({
    useAuth: () => ({
        user: { id: 'test-user-id', name: 'Test User' },
    }),
}));

const { mockRepository, mockInvalidateQueries } = hoisted;

describe('useIncidents (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const mockIncidents = [
        {
            id: 'inc-001',
            incidentTypeId: 'type-001',
            title: 'Crane Failure',
            description: 'Main crane stopped',
            severity: 'Critical',
            status: 'Active',
            startTime: '2026-01-15T09:00:00Z',
            affectedVVEs: ['VVE-0001'],
            createdByUserId: 'user-001',
            createdByName: 'Operator 1',
        },
        {
            id: 'inc-002',
            incidentTypeId: 'type-002',
            title: 'Weather Delay',
            description: 'High winds',
            severity: 'Minor',
            status: 'Resolved',
            startTime: '2026-01-15T08:00:00Z',
            endTime: '2026-01-15T10:00:00Z',
            durationMinutes: 120,
            affectedVVEs: [],
            createdByUserId: 'user-002',
            createdByName: 'Operator 2',
        },
    ];

    describe('Fetching Incidents (US4.1.13)', () => {
        it('should return loading state initially', () => {
            mockRepository.getIncidents.mockResolvedValue([]);

            const { result } = renderHook(() => useIncidents({}), {
                wrapper: createQueryWrapper(),
            });

            expect(result.current.isLoading).toBe(true);
        });

        it('should load incidents successfully', async () => {
            mockRepository.getIncidents.mockResolvedValue(mockIncidents);

            const { result } = renderHook(() => useIncidents({}), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.data).toEqual(mockIncidents);
        });

        it('should pass filters to repository', async () => {
            mockRepository.getIncidents.mockResolvedValue([mockIncidents[0]]);

            const filters = {
                status: 'Active' as const,
                severity: 'Critical' as const,
            };

            renderHook(() => useIncidents(filters), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => {
                expect(mockRepository.getIncidents).toHaveBeenCalledWith(filters);
            });
        });

        it('should filter by date range', async () => {
            mockRepository.getIncidents.mockResolvedValue(mockIncidents);

            const filters = {
                fromDate: new Date('2026-01-15T00:00:00Z'),
                toDate: new Date('2026-01-15T23:59:59Z'),
            };

            renderHook(() => useIncidents(filters), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => {
                expect(mockRepository.getIncidents).toHaveBeenCalledWith(filters);
            });
        });
    });

    describe('Highlighting Active Incidents (US4.1.13)', () => {
        it('should return active incidents for highlighting', async () => {
            mockRepository.getIncidents.mockResolvedValue([mockIncidents[0]]);

            const { result } = renderHook(() => useIncidents({ status: 'Active' }), {
                wrapper: createQueryWrapper(),
            });

            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.data?.every((i: any) => i.status === 'Active')).toBe(true);
        });
    });
});

describe('useIncidentMutations (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const createdIncident = {
        id: 'inc-new',
        incidentTypeId: 'type-003',
        title: 'New Incident',
        description: 'Test description',
        severity: 'Major',
        status: 'Active',
        startTime: '2026-01-16T09:00:00Z',
        affectedVVEs: [],
        createdByUserId: 'test-user-id',
        createdByName: 'Test User',
    };

    describe('createIncident (US4.1.13)', () => {
        it('should create incident with auto-injected user info', async () => {
            mockRepository.createIncident.mockResolvedValue(createdIncident);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.createIncident.mutateAsync({
                    incidentTypeId: 'type-003',
                    title: 'New Incident',
                    description: 'Test description',
                    severity: 'Major',
                    startTime: '2026-01-16T09:00:00Z',
                    affectedVVEs: [],
                    scope: 'Specific',
                });
            });

            expect(mockRepository.createIncident).toHaveBeenCalledWith({
                incidentTypeId: 'type-003',
                title: 'New Incident',
                description: 'Test description',
                severity: 'Major',
                startTime: '2026-01-16T09:00:00Z',
                affectedVVEs: [],
                scope: 'Specific',
                createdByUserId: 'test-user-id',
                createdByName: 'Test User',
            });
        });

        it('should invalidate queries on successful creation', async () => {
            mockRepository.createIncident.mockResolvedValue(createdIncident);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.createIncident.mutateAsync({
                    incidentTypeId: 'type-003',
                    title: 'New Incident',
                    description: 'Test',
                    severity: 'Major',
                    startTime: '2026-01-16T09:00:00Z',
                    affectedVVEs: [],
                    scope: 'Specific',
                });
            });

            expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['incidents'] });
        });

        it('should support affected VVEs for specific scope', async () => {
            const incidentWithVVEs = { ...createdIncident, affectedVVEs: ['VVE-0001', 'VVE-0002'] };
            mockRepository.createIncident.mockResolvedValue(incidentWithVVEs);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.createIncident.mutateAsync({
                    incidentTypeId: 'type-003',
                    title: 'Incident with VVEs',
                    description: 'Affects specific VVEs',
                    severity: 'Critical',
                    startTime: '2026-01-16T09:00:00Z',
                    affectedVVEs: ['VVE-0001', 'VVE-0002'],
                    scope: 'Specific',
                });
            });

            expect(mockRepository.createIncident).toHaveBeenCalledWith(
                expect.objectContaining({
                    affectedVVEs: ['VVE-0001', 'VVE-0002'],
                    scope: 'Specific',
                })
            );
        });
    });

    describe('updateIncident (US4.1.13)', () => {
        const updatedIncident = {
            ...createdIncident,
            description: 'Updated description',
        };

        it('should update incident successfully', async () => {
            mockRepository.updateIncident.mockResolvedValue(updatedIncident);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateIncident.mutateAsync({
                    id: 'inc-new',
                    data: { description: 'Updated description' },
                });
            });

            expect(mockRepository.updateIncident).toHaveBeenCalledWith('inc-new', {
                description: 'Updated description',
            });
        });

        it('should update affected VVEs (associate/detach)', async () => {
            const incidentWithNewVVEs = { ...createdIncident, affectedVVEs: ['VVE-0003'] };
            mockRepository.updateIncident.mockResolvedValue(incidentWithNewVVEs);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateIncident.mutateAsync({
                    id: 'inc-new',
                    data: { affectedVVEs: ['VVE-0003'] },
                });
            });

            expect(mockRepository.updateIncident).toHaveBeenCalledWith('inc-new', {
                affectedVVEs: ['VVE-0003'],
            });
        });

        it('should resolve incident by setting endTime', async () => {
            const resolvedIncident = {
                ...createdIncident,
                status: 'Resolved',
                endTime: '2026-01-16T12:00:00Z',
                durationMinutes: 180,
            };
            mockRepository.updateIncident.mockResolvedValue(resolvedIncident);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateIncident.mutateAsync({
                    id: 'inc-new',
                    data: { endTime: '2026-01-16T12:00:00Z' },
                });
            });

            expect(mockRepository.updateIncident).toHaveBeenCalledWith('inc-new', {
                endTime: '2026-01-16T12:00:00Z',
            });
        });

        it('should invalidate queries on successful update', async () => {
            mockRepository.updateIncident.mockResolvedValue(updatedIncident);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateIncident.mutateAsync({
                    id: 'inc-new',
                    data: { description: 'Updated' },
                });
            });

            expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['incidents'] });
        });
    });

    describe('deleteIncident (US4.1.13)', () => {
        it('should delete incident successfully', async () => {
            mockRepository.deleteIncident.mockResolvedValue(undefined);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.deleteIncident.mutateAsync('inc-001');
            });

            expect(mockRepository.deleteIncident).toHaveBeenCalledWith('inc-001');
        });

        it('should invalidate queries on successful delete', async () => {
            mockRepository.deleteIncident.mockResolvedValue(undefined);

            const { result } = renderHook(() => useIncidentMutations(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.deleteIncident.mutateAsync('inc-001');
            });

            expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['incidents'] });
        });
    });
});
