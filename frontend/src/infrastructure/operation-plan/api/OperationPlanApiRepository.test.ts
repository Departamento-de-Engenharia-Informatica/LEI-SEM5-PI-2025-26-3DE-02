import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OperationPlanApiRepository } from './OperationPlanApiRepository';
import api from '@/infrastructure/api';
import { OperationPlanStatus } from '@/domain/operation-plan/entities/OperationPlan';

/**
 * Integration Tests - SUT = Aplicação (OperationPlanApiRepository)
 * 
 * Tests for US4.1.3: Search and list Operation Plans for a given day or period
 * 
 * Acceptance Criteria:
 * - The REST API must support querying Operation Plans by date range and/or vessel identifier
 * - Results must be sortable
 */

// Mock api
vi.mock('@/infrastructure/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
    },
}));

// Mock environment
vi.mock('@/config/environment', () => ({
    getOemApiBaseUrl: () => 'http://localhost:3001/api',
}));

describe('OperationPlanApiRepository (SUT = Aplicação)', () => {
    let repository: OperationPlanApiRepository;

    beforeEach(() => {
        repository = new OperationPlanApiRepository();
        vi.clearAllMocks();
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

    describe('getOperationPlans - Query by date range (US4.1.3)', () => {
        it('should call api.get with no params when no filters', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: mockPlans });

            const result = await repository.getOperationPlans();

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                { params: undefined }
            );
            expect(result).toEqual(mockPlans);
        });

        it('should call api.get with startDate and endDate params', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: [mockPlans[0]] });

            const result = await repository.getOperationPlans({
                startDate: '2026-01-15',
                endDate: '2026-01-16',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        startDate: '2026-01-15',
                        endDate: '2026-01-16',
                    }
                }
            );
            expect(result).toHaveLength(1);
        });

        it('should call api.get with targetDate param for single day query', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: [mockPlans[0]] });

            const result = await repository.getOperationPlans({
                targetDate: '2026-01-15',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        targetDate: '2026-01-15',
                    }
                }
            );
            expect(result).toHaveLength(1);
        });
    });

    describe('getOperationPlans - Query by vessel identifier (US4.1.3)', () => {
        it('should call api.get with vesselId param', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: [mockPlans[0]] });

            const result = await repository.getOperationPlans({
                vesselId: 'ALPHA',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        vesselId: 'ALPHA',
                    }
                }
            );
            expect(result).toHaveLength(1);
        });

        it('should combine date range and vessel filters', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: [mockPlans[0]] });

            const result = await repository.getOperationPlans({
                startDate: '2026-01-15',
                endDate: '2026-01-20',
                vesselId: 'ALPHA',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        startDate: '2026-01-15',
                        endDate: '2026-01-20',
                        vesselId: 'ALPHA',
                    }
                }
            );
            expect(result).toHaveLength(1);
        });
    });

    describe('getOperationPlans - Sorting (US4.1.3)', () => {
        it('should call api.get with sortBy and sortOrder params', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: mockPlans });

            const result = await repository.getOperationPlans({
                sortBy: 'targetDate',
                sortOrder: 'asc',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        sortBy: 'targetDate',
                        sortOrder: 'asc',
                    }
                }
            );
            expect(result).toEqual(mockPlans);
        });

        it('should support sorting by status', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: mockPlans });

            await repository.getOperationPlans({
                sortBy: 'status',
                sortOrder: 'desc',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        sortBy: 'status',
                        sortOrder: 'desc',
                    }
                }
            );
        });

        it('should support sorting by algorithm', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: mockPlans });

            await repository.getOperationPlans({
                sortBy: 'algorithm',
                sortOrder: 'asc',
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        sortBy: 'algorithm',
                        sortOrder: 'asc',
                    }
                }
            );
        });
    });

    describe('getOperationPlans - Status filter', () => {
        it('should call api.get with status param', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: [mockPlans[1]] });

            const result = await repository.getOperationPlans({
                status: OperationPlanStatus.Approved,
            });

            expect(api.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans',
                {
                    params: {
                        status: OperationPlanStatus.Approved,
                    }
                }
            );
            expect(result).toHaveLength(1);
        });
    });

    describe('getOperationPlans - Error handling', () => {
        it('should throw error when API call fails', async () => {
            // @ts-ignore
            api.get.mockRejectedValue(new Error('Network error'));

            await expect(repository.getOperationPlans()).rejects.toThrow('Network error');
        });
    });

    describe('getOperationPlanById', () => {
        it('should call api.get with correct URL', async () => {
            // @ts-ignore
            api.get.mockResolvedValue({ data: mockPlans[0] });

            const result = await repository.getOperationPlanById('plan-1');

            expect(api.get).toHaveBeenCalledWith('http://localhost:3001/api/operationplans/plan-1');
            expect(result).toEqual(mockPlans[0]);
        });

        it('should throw error when plan not found', async () => {
            const error = { response: { status: 404 } };
            // @ts-ignore
            api.get.mockRejectedValue(error);

            await expect(repository.getOperationPlanById('non-existent')).rejects.toEqual(error);
        });
    });

    describe('updateOperationPlan', () => {
        it('should call api.put with correct URL and data', async () => {
            const updatedPlan = { ...mockPlans[0], status: OperationPlanStatus.Approved };
            // @ts-ignore
            api.put.mockResolvedValue({ data: updatedPlan });

            const result = await repository.updateOperationPlan('plan-1', {
                status: OperationPlanStatus.Approved,
                changeReason: 'Approved by manager',
            });

            expect(api.put).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans/plan-1',
                { status: OperationPlanStatus.Approved, changeReason: 'Approved by manager' }
            );
            expect(result.plan).toEqual(updatedPlan);
            expect(result.conflicts).toEqual([]);
        });

        it('should return conflicts when 409 response', async () => {
            const conflicts = [
                { resourceId: 'crane-1', conflictingPlanId: 'plan-2', overlap: true }
            ];
            const error = {
                response: {
                    status: 409,
                    data: { conflicts }
                }
            };
            // @ts-ignore
            api.put.mockRejectedValue(error);

            const result = await repository.updateOperationPlan('plan-1', {
                tasks: [],
                changeReason: 'Test',
            });

            expect(result.plan).toBeNull();
            expect(result.conflicts).toEqual(conflicts);
        });
    });

    describe('updateOperationTask', () => {
        it('should call api.put with correct task URL', async () => {
            const updatedPlan = { ...mockPlans[0] };
            // @ts-ignore
            api.put.mockResolvedValue({ data: updatedPlan });

            const result = await repository.updateOperationTask('plan-1', 'task-1', {
                location: 'Dock-B1',
                changeReason: 'Dock changed',
            });

            expect(api.put).toHaveBeenCalledWith(
                'http://localhost:3001/api/operationplans/plan-1/tasks/task-1',
                { location: 'Dock-B1', changeReason: 'Dock changed' }
            );
            expect(result.plan).toEqual(updatedPlan);
            expect(result.conflicts).toEqual([]);
        });

        it('should return conflicts when task update causes conflict', async () => {
            const conflicts = [
                { resourceId: 'crane-1', conflictingPlanId: 'plan-2', overlap: true }
            ];
            const error = {
                response: {
                    status: 409,
                    data: { conflicts }
                }
            };
            // @ts-ignore
            api.put.mockRejectedValue(error);

            const result = await repository.updateOperationTask('plan-1', 'task-1', {
                resources: [],
                changeReason: 'Test',
            });

            expect(result.plan).toBeNull();
            expect(result.conflicts).toEqual(conflicts);
        });
    });
});
