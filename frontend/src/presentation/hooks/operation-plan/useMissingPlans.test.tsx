/**
 * Hook Tests - US 4.1.5: useMissingPlans and useRegenerateOperationPlans
 * SUT = React Hooks (Presentation Layer)
 *
 * Tests the hook functionality for:
 * - Fetching VVNs without Operation Plans
 * - Checking regeneration requirements
 * - Triggering plan regeneration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
    useMissingPlans,
    usePlanCount,
    useRegenerateOperationPlans
} from './useMissingPlans';
import { operationPlanContainer } from '@/infrastructure/operation-plan/di/operationPlanContainer';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import type { RegenerationCheckResponse, RegenerationSuccessResponse } from '@/domain/operation-plan/entities/OperationPlan';
import { VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';

// Mock containers
vi.mock('@/infrastructure/operation-plan/di/operationPlanContainer', () => ({
    operationPlanContainer: {
        repository: {
            getOperationPlans: vi.fn(),
            getMissingPlans: vi.fn(),
            getPlanCount: vi.fn(),
            checkRegeneration: vi.fn(),
            regenerateOperationPlans: vi.fn()
        }
    }
}));

vi.mock('@/infrastructure/vessel-visit/di/vesselVisitContainer', () => ({
    vesselVisitContainer: {
        repository: {
            getByTime: vi.fn()
        }
    }
}));

describe('US 4.1.5 - Missing Plans Hooks', () => {
    let queryClient: QueryClient;
    const testDate = '2026-06-15';

    // Test wrapper
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );

    // Mock data
    const mockApprovedVvns = [
        { id: 1, imoNumber: 'IMO1111111', status: VesselVisitStatus.Approved },
        { id: 2, imoNumber: 'IMO2222222', status: VesselVisitStatus.Approved },
        { id: 3, imoNumber: 'IMO3333333', status: VesselVisitStatus.Approved }
    ];

    const mockPlans = [
        { id: 'plan-1', vvnId: '1', targetDate: testDate, tasks: [] }
    ];

    beforeEach(() => {
        queryClient = new QueryClient({
            defaultOptions: {
                queries: {
                    retry: false
                }
            }
        });
        vi.clearAllMocks();
    });

    // =========================================================================
    // useMissingPlans Hook
    // =========================================================================
    describe('useMissingPlans - US 4.1.5 Identify Missing Plans', () => {

        it('should fetch missing plans for a date', async () => {
            // Arrange
            vi.mocked(vesselVisitContainer.repository.getByTime).mockResolvedValue(mockApprovedVvns as any);
            vi.mocked(operationPlanContainer.repository.getOperationPlans).mockResolvedValue([]);

            // Act
            const { result } = renderHook(() => useMissingPlans(testDate), { wrapper });

            // Assert
            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            expect(result.current.totalVvns).toBe(3);
            expect(result.current.vvnsWithoutPlan).toBe(3);
            expect(result.current.missingPlans).toHaveLength(3);
        });

        it('should exclude VVNs that have plans', async () => {
            // Arrange - One VVN has a plan
            vi.mocked(vesselVisitContainer.repository.getByTime).mockResolvedValue(mockApprovedVvns as any);
            vi.mocked(operationPlanContainer.repository.getOperationPlans).mockResolvedValue(mockPlans as any);

            // Act
            const { result } = renderHook(() => useMissingPlans(testDate), { wrapper });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            // Assert - VVN id=1 has plan, 2 missing
            expect(result.current.vvnsWithPlan).toBe(1);
            expect(result.current.vvnsWithoutPlan).toBe(2);
        });

        it('should not fetch when date is undefined', () => {
            // Act
            const { result } = renderHook(() => useMissingPlans(undefined), { wrapper });

            // Assert - Should not be loading since query is disabled
            expect(result.current.missingPlans).toHaveLength(0);
        });

        it('should return hasOperationPlan=false for all missing VVNs', async () => {
            // Arrange
            vi.mocked(vesselVisitContainer.repository.getByTime).mockResolvedValue(mockApprovedVvns as any);
            vi.mocked(operationPlanContainer.repository.getOperationPlans).mockResolvedValue([]);

            // Act
            const { result } = renderHook(() => useMissingPlans(testDate), { wrapper });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            // Assert
            result.current.missingPlans.forEach(vvn => {
                expect(vvn.hasOperationPlan).toBe(false);
            });
        });

        it('should provide refetch function', async () => {
            // Arrange
            vi.mocked(vesselVisitContainer.repository.getByTime).mockResolvedValue(mockApprovedVvns as any);
            vi.mocked(operationPlanContainer.repository.getOperationPlans).mockResolvedValue([]);

            // Act
            const { result } = renderHook(() => useMissingPlans(testDate), { wrapper });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            // Assert
            expect(result.current.refetch).toBeDefined();
            expect(typeof result.current.refetch).toBe('function');
        });

        it('should handle API errors', async () => {
            // Arrange
            vi.mocked(vesselVisitContainer.repository.getByTime).mockRejectedValue(new Error('API Error'));

            // Act
            const { result } = renderHook(() => useMissingPlans(testDate), { wrapper });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            // Assert
            expect(result.current.isError).toBe(true);
        });
    });

    // =========================================================================
    // usePlanCount Hook
    // =========================================================================
    describe('usePlanCount - US 4.1.5 Get Plan Count for Warning', () => {

        it('should fetch plan count for a date', async () => {
            // Arrange
            vi.mocked(operationPlanContainer.repository.getPlanCount).mockResolvedValue({
                date: testDate,
                count: 5
            });

            // Act
            const { result } = renderHook(() => usePlanCount(testDate), { wrapper });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            // Assert
            expect(result.current.count).toBe(5);
        });

        it('should return zero when no plans exist', async () => {
            // Arrange
            vi.mocked(operationPlanContainer.repository.getPlanCount).mockResolvedValue({
                date: testDate,
                count: 0
            });

            // Act
            const { result } = renderHook(() => usePlanCount(testDate), { wrapper });

            await waitFor(() => {
                expect(result.current.isLoading).toBe(false);
            });

            // Assert
            expect(result.current.count).toBe(0);
        });

        it('should not fetch when date is undefined', () => {
            // Act
            const { result } = renderHook(() => usePlanCount(undefined), { wrapper });

            // Assert
            expect(result.current.count).toBe(0);
        });
    });

    // =========================================================================
    // useRegenerateOperationPlans Hook
    // =========================================================================
    describe('useRegenerateOperationPlans - US 4.1.5 Regenerate Plans', () => {

        const mockCheckResponse: RegenerationCheckResponse = {
            requiresConfirmation: true,
            existingPlanCount: 3,
            targetDate: testDate,
            message: 'There are 3 existing plans that will be overwritten'
        };

        const mockSuccessResponse: RegenerationSuccessResponse = {
            success: true,
            regeneratedAt: '2026-06-15T10:00:00Z',
            regeneratedByUserId: 'user-123',
            regeneratedByName: 'Test User',
            algorithm: 'genetic',
            overwrittenPlanCount: 3,
            newPlanCount: 5,
            plans: []
        };

        it('should provide checkRegeneration function', async () => {
            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            // Assert
            expect(result.current.checkRegeneration).toBeDefined();
            expect(typeof result.current.checkRegeneration).toBe('function');
        });

        it('should provide regenerate function', async () => {
            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            // Assert
            expect(result.current.regenerate).toBeDefined();
            expect(typeof result.current.regenerate).toBe('function');
        });

        it('should check regeneration and return confirmation info', async () => {
            // Arrange
            vi.mocked(operationPlanContainer.repository.checkRegeneration).mockResolvedValue(mockCheckResponse);

            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            await act(async () => {
                await result.current.checkRegeneration(testDate, 'genetic');
            });

            // Assert
            expect(result.current.checkResult).toBeDefined();
            expect(result.current.checkResult?.existingPlanCount).toBe(3);
            expect(result.current.checkResult?.message).toContain('overwritten');
        });

        it('should execute regeneration when confirmed', async () => {
            // Arrange
            vi.mocked(operationPlanContainer.repository.regenerateOperationPlans).mockResolvedValue(mockSuccessResponse);

            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            let regenerateResult: RegenerationSuccessResponse | undefined;
            await act(async () => {
                regenerateResult = await result.current.regenerate({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: true
                });
            });

            // Assert
            expect(regenerateResult?.success).toBe(true);
            expect(regenerateResult?.overwrittenPlanCount).toBe(3);
            expect(regenerateResult?.newPlanCount).toBe(5);
        });

        it('should clear check result after regeneration', async () => {
            // Arrange
            vi.mocked(operationPlanContainer.repository.checkRegeneration).mockResolvedValue(mockCheckResponse);
            vi.mocked(operationPlanContainer.repository.regenerateOperationPlans).mockResolvedValue(mockSuccessResponse);

            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            // First check
            await act(async () => {
                await result.current.checkRegeneration(testDate, 'genetic');
            });
            expect(result.current.checkResult).toBeDefined();

            // Then regenerate
            await act(async () => {
                await result.current.regenerate({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: true
                });
            });

            // Assert - Check result should be cleared
            expect(result.current.checkResult).toBeNull();
        });

        it('should provide clearCheck function', async () => {
            // Arrange
            vi.mocked(operationPlanContainer.repository.checkRegeneration).mockResolvedValue(mockCheckResponse);

            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            await act(async () => {
                await result.current.checkRegeneration(testDate, 'genetic');
            });
            expect(result.current.checkResult).toBeDefined();

            await act(async () => {
                result.current.clearCheck();
            });

            // Assert
            expect(result.current.checkResult).toBeNull();
        });

        it('should track loading state during check', async () => {
            // Arrange
            let resolveCheck: (value: RegenerationCheckResponse) => void;
            const checkPromise = new Promise<RegenerationCheckResponse>(resolve => {
                resolveCheck = resolve;
            });
            vi.mocked(operationPlanContainer.repository.checkRegeneration).mockReturnValue(checkPromise);

            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            // Start check
            act(() => {
                result.current.checkRegeneration(testDate, 'genetic');
            });

            // Should be loading
            expect(result.current.isChecking).toBe(true);

            // Resolve
            await act(async () => {
                resolveCheck!(mockCheckResponse);
            });

            // Should not be loading
            expect(result.current.isChecking).toBe(false);
        });

        it('should track loading state during regeneration', async () => {
            // Arrange
            let resolveRegen: (value: RegenerationSuccessResponse) => void;
            const regenPromise = new Promise<RegenerationSuccessResponse>(resolve => {
                resolveRegen = resolve;
            });
            vi.mocked(operationPlanContainer.repository.regenerateOperationPlans).mockReturnValue(regenPromise);

            // Act
            const { result } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            // Start regeneration
            act(() => {
                result.current.regenerate({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: true
                });
            });

            // Should be loading
            expect(result.current.isRegenerating).toBe(true);

            // Resolve
            await act(async () => {
                resolveRegen!(mockSuccessResponse);
            });

            // Should not be loading
            expect(result.current.isRegenerating).toBe(false);
        });
    });

    // =========================================================================
    // Integration Scenarios
    // =========================================================================
    describe('US 4.1.5 Hook Integration Scenarios', () => {

        it('should support complete missing plans workflow', async () => {
            // Setup mocks
            vi.mocked(vesselVisitContainer.repository.getByTime).mockResolvedValue(mockApprovedVvns as any);
            vi.mocked(operationPlanContainer.repository.getOperationPlans).mockResolvedValue(mockPlans as any);
            vi.mocked(operationPlanContainer.repository.checkRegeneration).mockResolvedValue({
                requiresConfirmation: true,
                existingPlanCount: 1,
                targetDate: testDate,
                message: '1 plan will be overwritten'
            });
            vi.mocked(operationPlanContainer.repository.regenerateOperationPlans).mockResolvedValue({
                success: true,
                regeneratedAt: new Date().toISOString(),
                regeneratedByUserId: 'user-1',
                regeneratedByName: 'Operator',
                algorithm: 'genetic',
                overwrittenPlanCount: 1,
                newPlanCount: 3,
                plans: []
            });

            // Step 1: Check missing plans
            const { result: missingResult } = renderHook(() => useMissingPlans(testDate), { wrapper });

            await waitFor(() => {
                expect(missingResult.current.isLoading).toBe(false);
            });

            expect(missingResult.current.vvnsWithoutPlan).toBe(2);

            // Step 2: Check regeneration
            const { result: regenResult } = renderHook(() => useRegenerateOperationPlans(), { wrapper });

            await act(async () => {
                await regenResult.current.checkRegeneration(testDate, 'genetic');
            });

            expect(regenResult.current.checkResult?.existingPlanCount).toBe(1);

            // Step 3: Confirm and regenerate
            await act(async () => {
                await regenResult.current.regenerate({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: true
                });
            });

            // Verify regeneration called
            expect(operationPlanContainer.repository.regenerateOperationPlans).toHaveBeenCalledWith(
                expect.objectContaining({
                    targetDate: testDate,
                    confirmOverwrite: true
                })
            );
        });
    });
});
