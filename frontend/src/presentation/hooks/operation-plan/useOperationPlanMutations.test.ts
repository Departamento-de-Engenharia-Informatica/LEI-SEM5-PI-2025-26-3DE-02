import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useUpdateOperationPlan, useUpdateOperationTask } from './useOperationPlanMutations';
import { createQueryWrapper } from '@/test/test-utils';
import { OperationPlanStatus, ResourceConflict } from '@/domain/operation-plan/entities/OperationPlan';

/**
 * Unit Tests - SUT = Classe (useOperationPlanMutations Hooks)
 * 
 * Tests for US4.1.4: Manually update the Operation Plan of a given VVN
 * 
 * Acceptance Criteria:
 * - The SPA must allow editing key plan fields (e.g., crane assignment, start/end time, staff)
 * - Changes must be validated and logged (date, author, reason for change)
 * - The system must alert the user if updates introduce possible inconsistencies
 */

// --- Mocks ---
const mockRepository = {
    updateOperationPlan: vi.fn(),
    updateOperationTask: vi.fn(),
};

const mockToast = vi.fn();
const mockInvalidateQueries = vi.fn();

vi.mock('@/infrastructure/operation-plan/di/operationPlanContainer', () => ({
    operationPlanContainer: {
        repository: {
            updateOperationPlan: (id: string, data: any) => mockRepository.updateOperationPlan(id, data),
            updateOperationTask: (planId: string, taskId: string, data: any) =>
                mockRepository.updateOperationTask(planId, taskId, data),
        },
    },
}));

vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQueryClient: () => ({
            invalidateQueries: mockInvalidateQueries,
        }),
    };
});

vi.mock('@/presentation/hooks/use-toast', () => ({
    useToast: () => ({ toast: mockToast }),
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback || key,
    }),
}));

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 'test-user-id', email: 'test@example.com' },
    }),
}));

describe('useUpdateOperationPlan (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const mockUpdatedPlan = {
        id: 'plan-1',
        vvnId: 'VVN-001',
        targetDate: '2026-01-15',
        status: OperationPlanStatus.Approved,
        changeLog: [
            {
                changedAt: '2026-01-15T10:00:00Z',
                changedByUserId: 'test-user-id',
                reason: 'Plan approved',
                changes: 'Status changed from Draft to Approved',
            },
        ],
        tasks: [],
    };

    describe('Plan Status Update (US4.1.4)', () => {
        it('should update plan status successfully', async () => {
            mockRepository.updateOperationPlan.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updatePlan({
                    id: 'plan-1',
                    data: {
                        status: OperationPlanStatus.Approved,
                        changeReason: 'Plan approved',
                    },
                });
            });

            expect(mockRepository.updateOperationPlan).toHaveBeenCalledWith('plan-1', {
                status: OperationPlanStatus.Approved,
                changeReason: 'Plan approved',
                updatedByUserId: 'test-user-id',
                updatedByEmail: 'test@example.com',
            });
        });

        it('should invalidate queries on successful update', async () => {
            mockRepository.updateOperationPlan.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updatePlan({
                    id: 'plan-1',
                    data: { status: OperationPlanStatus.Approved, changeReason: 'Approved' },
                });
            });

            expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['operationPlans'] });
        });

        it('should show success toast on successful update', async () => {
            mockRepository.updateOperationPlan.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updatePlan({
                    id: 'plan-1',
                    data: { status: OperationPlanStatus.Approved, changeReason: 'Approved' },
                });
            });

            expect(mockToast).toHaveBeenCalledWith({
                title: 'Operation plan updated successfully',
            });
        });
    });

    describe('Conflict Detection (US4.1.4)', () => {
        it('should return conflicts when resource conflicts are detected', async () => {
            const conflicts: ResourceConflict[] = [
                {
                    resourceId: 'crane-001',
                    resourceType: 'Crane',
                    conflictingPlanId: 'plan-2',
                    conflictingPlanVvnId: 'VVN-002',
                    message: 'Crane crane-001 is already assigned to VVN-002',
                },
            ];

            mockRepository.updateOperationPlan.mockResolvedValue({
                plan: null,
                conflicts,
            });

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            let updateResult: any;
            await act(async () => {
                updateResult = await result.current.updatePlan({
                    id: 'plan-1',
                    data: {
                        tasks: [{ resources: [{ resourceId: 'crane-001' }] }],
                        changeReason: 'Adding crane',
                    },
                });
            });

            expect(updateResult.conflicts).toHaveLength(1);
            expect(updateResult.conflicts[0].resourceId).toBe('crane-001');
            expect(updateResult.conflicts[0].message).toContain('already assigned');
        });

        it('should not invalidate queries when conflicts are detected', async () => {
            mockRepository.updateOperationPlan.mockResolvedValue({
                plan: null,
                conflicts: [{ resourceId: 'crane-001', message: 'Conflict' }],
            });

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updatePlan({
                    id: 'plan-1',
                    data: { changeReason: 'Test' },
                });
            });

            // Should not invalidate since plan is null (conflicts returned)
            expect(mockInvalidateQueries).not.toHaveBeenCalled();
        });
    });

    describe('Change Logging (US4.1.4)', () => {
        it('should include user info and change reason in update request', async () => {
            mockRepository.updateOperationPlan.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updatePlan({
                    id: 'plan-1',
                    data: {
                        notes: 'Updated notes',
                        changeReason: 'Adding clarification notes',
                    },
                });
            });

            expect(mockRepository.updateOperationPlan).toHaveBeenCalledWith('plan-1', {
                notes: 'Updated notes',
                changeReason: 'Adding clarification notes',
                updatedByUserId: 'test-user-id',
                updatedByEmail: 'test@example.com',
            });
        });
    });

    describe('Error Handling', () => {
        it('should show error toast on update failure', async () => {
            mockRepository.updateOperationPlan.mockRejectedValue(new Error('Network error'));

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                try {
                    await result.current.updatePlan({
                        id: 'plan-1',
                        data: { changeReason: 'Test' },
                    });
                } catch {
                    // Expected to throw
                }
            });

            expect(mockToast).toHaveBeenCalledWith({
                title: 'Failed to update operation plan',
                variant: 'destructive',
            });
        });
    });

    describe('Loading State', () => {
        it('should track loading state during update', async () => {
            let resolvePromise: (value: any) => void;
            const promise = new Promise((resolve) => {
                resolvePromise = resolve;
            });
            mockRepository.updateOperationPlan.mockReturnValue(promise);

            const { result } = renderHook(() => useUpdateOperationPlan(), {
                wrapper: createQueryWrapper(),
            });

            expect(result.current.isLoading).toBe(false);

            act(() => {
                result.current.updatePlan({
                    id: 'plan-1',
                    data: { changeReason: 'Test' },
                });
            });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(true);
            });

            await act(async () => {
                resolvePromise!({ plan: mockUpdatedPlan, conflicts: [] });
            });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });
        });
    });
});

describe('useUpdateOperationTask (SUT = Classe)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const mockUpdatedPlan = {
        id: 'plan-1',
        vvnId: 'VVN-001',
        targetDate: '2026-01-15',
        tasks: [
            {
                id: 'task-1',
                location: 'Dock-B1',
                resources: [{ resourceId: 'crane-new' }],
            },
        ],
        changeLog: [
            {
                changedAt: '2026-01-15T10:00:00Z',
                changedByUserId: 'test-user-id',
                reason: 'Task updated',
                changes: 'Location changed to Dock-B1',
            },
        ],
    };

    describe('Task Field Updates (US4.1.4)', () => {
        it('should update task location (dock assignment)', async () => {
            mockRepository.updateOperationTask.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: {
                        location: 'Dock-B1',
                        changeReason: 'Dock reassignment',
                    },
                });
            });

            expect(mockRepository.updateOperationTask).toHaveBeenCalledWith(
                'plan-1',
                'task-1',
                {
                    location: 'Dock-B1',
                    changeReason: 'Dock reassignment',
                    updatedByUserId: 'test-user-id',
                    updatedByEmail: 'test@example.com',
                }
            );
        });

        it('should update task timing (start/end window)', async () => {
            mockRepository.updateOperationTask.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: {
                        startWindow: '2026-01-15T10:00:00Z',
                        endWindow: '2026-01-15T14:00:00Z',
                        changeReason: 'Schedule adjustment',
                    },
                });
            });

            expect(mockRepository.updateOperationTask).toHaveBeenCalledWith(
                'plan-1',
                'task-1',
                expect.objectContaining({
                    startWindow: '2026-01-15T10:00:00Z',
                    endWindow: '2026-01-15T14:00:00Z',
                })
            );
        });

        it('should update task resources (crane/staff assignment)', async () => {
            mockRepository.updateOperationTask.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: {
                        resources: [
                            { resourceId: 'crane-new', resourceType: 'Crane' },
                            { resourceId: 'staff-001', resourceType: 'Staff' },
                        ],
                        changeReason: 'Resource reallocation',
                    },
                });
            });

            expect(mockRepository.updateOperationTask).toHaveBeenCalledWith(
                'plan-1',
                'task-1',
                expect.objectContaining({
                    resources: expect.arrayContaining([
                        expect.objectContaining({ resourceId: 'crane-new' }),
                        expect.objectContaining({ resourceId: 'staff-001' }),
                    ]),
                })
            );
        });
    });

    describe('Task Conflict Detection (US4.1.4)', () => {
        it('should return conflicts when task update creates resource conflict', async () => {
            const conflicts: ResourceConflict[] = [
                {
                    resourceId: 'crane-shared',
                    resourceType: 'Crane',
                    conflictingPlanId: 'plan-2',
                    conflictingPlanVvnId: 'VVN-002',
                    message: 'Crane crane-shared is already in use at this time',
                },
            ];

            mockRepository.updateOperationTask.mockResolvedValue({
                plan: null,
                conflicts,
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            let updateResult: any;
            await act(async () => {
                updateResult = await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: {
                        resources: [{ resourceId: 'crane-shared' }],
                        changeReason: 'Testing conflict',
                    },
                });
            });

            expect(updateResult.conflicts).toHaveLength(1);
            expect(updateResult.conflicts[0].resourceId).toBe('crane-shared');
        });
    });

    describe('Change Logging for Tasks (US4.1.4)', () => {
        it('should include change reason for task updates', async () => {
            mockRepository.updateOperationTask.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: {
                        remarks: 'New remarks for task',
                        changeReason: 'Adding task notes',
                    },
                });
            });

            expect(mockRepository.updateOperationTask).toHaveBeenCalledWith(
                'plan-1',
                'task-1',
                expect.objectContaining({
                    remarks: 'New remarks for task',
                    changeReason: 'Adding task notes',
                })
            );
        });
    });

    describe('Task Update Success Handling', () => {
        it('should invalidate queries on successful task update', async () => {
            mockRepository.updateOperationTask.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: { changeReason: 'Test' },
                });
            });

            expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['operationPlans'] });
        });

        it('should show success toast on successful task update', async () => {
            mockRepository.updateOperationTask.mockResolvedValue({
                plan: mockUpdatedPlan,
                conflicts: [],
            });

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                await result.current.updateTask({
                    planId: 'plan-1',
                    taskId: 'task-1',
                    data: { changeReason: 'Test' },
                });
            });

            expect(mockToast).toHaveBeenCalledWith({
                title: 'Task updated successfully',
            });
        });
    });

    describe('Task Update Error Handling', () => {
        it('should show error toast on task update failure', async () => {
            mockRepository.updateOperationTask.mockRejectedValue(new Error('Server error'));

            const { result } = renderHook(() => useUpdateOperationTask(), {
                wrapper: createQueryWrapper(),
            });

            await act(async () => {
                try {
                    await result.current.updateTask({
                        planId: 'plan-1',
                        taskId: 'task-1',
                        data: { changeReason: 'Test' },
                    });
                } catch {
                    // Expected
                }
            });

            expect(mockToast).toHaveBeenCalledWith({
                title: 'Failed to update task',
                variant: 'destructive',
            });
        });
    });
});
