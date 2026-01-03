import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { operationPlanContainer } from '@/infrastructure/operation-plan/di/operationPlanContainer';
import {
    MissingPlansResponse,
    RegenerateOperationPlansRequest,
    RegenerationSuccessResponse,
    SchedulingAlgorithm,
} from '@/domain/operation-plan/entities/OperationPlan';

/**
 * Hook for fetching VVNs without Operation Plans (Missing Plans)
 * US 4.1.5 - Acceptance Criteria: Display VVNs without associated Operation Plan
 */
export function useMissingPlans(date: string | undefined) {
    const {
        data,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery<MissingPlansResponse>({
        queryKey: ['missingPlans', date],
        queryFn: () => {
            if (!date) throw new Error('Date is required');
            return operationPlanContainer.repository.getMissingPlans(date);
        },
        enabled: !!date,
        staleTime: 30000, // 30 seconds
    });

    return {
        missingPlans: data?.missingPlans ?? [],
        totalVvns: data?.totalVvns ?? 0,
        vvnsWithPlan: data?.vvnsWithPlan ?? 0,
        vvnsWithoutPlan: data?.vvnsWithoutPlan ?? 0,
        isLoading,
        isError,
        error,
        refetch,
    };
}

/**
 * Hook for getting plan count for a date
 */
export function usePlanCount(date: string | undefined) {
    const {
        data,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ['planCount', date],
        queryFn: () => {
            if (!date) throw new Error('Date is required');
            return operationPlanContainer.repository.getPlanCount(date);
        },
        enabled: !!date,
        staleTime: 10000, // 10 seconds
    });

    return {
        count: data?.count ?? 0,
        isLoading,
        refetch,
    };
}

/**
 * Hook for regenerating Operation Plans
 * US 4.1.5 - Acceptance Criteria: Trigger regeneration of all Operation Plans for a day
 */
export function useRegenerateOperationPlans() {
    const queryClient = useQueryClient();
    const [checkResult, setCheckResult] = useState<{
        existingPlanCount: number;
        message: string;
    } | null>(null);

    // Mutation for checking regeneration (without confirming)
    const checkMutation = useMutation({
        mutationFn: async ({ targetDate, algorithm }: { targetDate: string; algorithm: string }) => {
            const result = await operationPlanContainer.repository.checkRegeneration(targetDate, algorithm);
            return result;
        },
        onSuccess: (data) => {
            setCheckResult({
                existingPlanCount: data.existingPlanCount,
                message: data.message,
            });
        },
    });

    // Mutation for actually regenerating
    const regenerateMutation = useMutation<RegenerationSuccessResponse, Error, RegenerateOperationPlansRequest>({
        mutationFn: (request) => operationPlanContainer.repository.regenerateOperationPlans(request),
        onSuccess: (data) => {
            // Invalidate related queries
            queryClient.invalidateQueries({ queryKey: ['operationPlans'] });
            queryClient.invalidateQueries({ queryKey: ['missingPlans'] });
            queryClient.invalidateQueries({ queryKey: ['planCount'] });
            setCheckResult(null);
        },
    });

    const checkRegeneration = async (targetDate: string, algorithm: string) => {
        return checkMutation.mutateAsync({ targetDate, algorithm });
    };

    const regenerate = async (request: RegenerateOperationPlansRequest) => {
        return regenerateMutation.mutateAsync(request);
    };

    const clearCheck = () => setCheckResult(null);

    return {
        checkRegeneration,
        regenerate,
        checkResult,
        clearCheck,
        isChecking: checkMutation.isPending,
        isRegenerating: regenerateMutation.isPending,
        regenerationResult: regenerateMutation.data,
        regenerationError: regenerateMutation.error,
        isSuccess: regenerateMutation.isSuccess,
        reset: () => {
            regenerateMutation.reset();
            setCheckResult(null);
        },
    };
}

/**
 * Combined hook for the Missing Plans tab
 */
export function useMissingPlansTab() {
    const [selectedDate, setSelectedDate] = useState<string>(() => {
        // Default to today
        return new Date().toISOString().split('T')[0];
    });
    const [selectedAlgorithm, setSelectedAlgorithm] = useState<SchedulingAlgorithm>('auto');

    const missingPlansQuery = useMissingPlans(selectedDate);
    const planCountQuery = usePlanCount(selectedDate);
    const regeneration = useRegenerateOperationPlans();

    const handleDateChange = (date: string) => {
        setSelectedDate(date);
        regeneration.clearCheck();
    };

    const handleAlgorithmChange = (algorithm: SchedulingAlgorithm) => {
        setSelectedAlgorithm(algorithm);
        regeneration.clearCheck();
    };

    const handleCheckRegeneration = async () => {
        await regeneration.checkRegeneration(selectedDate, selectedAlgorithm);
    };

    const handleConfirmRegeneration = async () => {
        await regeneration.regenerate({
            targetDate: selectedDate,
            algorithm: selectedAlgorithm,
            confirmOverwrite: true,
        });
    };

    return {
        // Date & Algorithm selection
        selectedDate,
        setSelectedDate: handleDateChange,
        selectedAlgorithm,
        setSelectedAlgorithm: handleAlgorithmChange,

        // Missing plans data
        missingPlans: missingPlansQuery.missingPlans,
        totalVvns: missingPlansQuery.totalVvns,
        vvnsWithPlan: missingPlansQuery.vvnsWithPlan,
        vvnsWithoutPlan: missingPlansQuery.vvnsWithoutPlan,
        isLoadingMissingPlans: missingPlansQuery.isLoading,
        missingPlansError: missingPlansQuery.error,

        // Plan count
        existingPlanCount: planCountQuery.count,
        isLoadingPlanCount: planCountQuery.isLoading,

        // Regeneration
        checkResult: regeneration.checkResult,
        isChecking: regeneration.isChecking,
        isRegenerating: regeneration.isRegenerating,
        regenerationResult: regeneration.regenerationResult,
        regenerationError: regeneration.regenerationError,
        isRegenerationSuccess: regeneration.isSuccess,

        // Actions
        checkRegeneration: handleCheckRegeneration,
        confirmRegeneration: handleConfirmRegeneration,
        cancelRegeneration: regeneration.clearCheck,
        resetRegeneration: regeneration.reset,

        // Refresh
        refresh: () => {
            missingPlansQuery.refetch();
            planCountQuery.refetch();
        },
    };
}

