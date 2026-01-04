import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { operationPlanContainer } from '@/infrastructure/operation-plan/di/operationPlanContainer';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import {
    MissingPlansResponse,
    RegenerateOperationPlansRequest,
    RegenerationSuccessResponse,
    SchedulingAlgorithm,
    VvnWithoutPlan,
} from '@/domain/operation-plan/entities/OperationPlan';
import { VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';

/**
 * Normalize IMO number for comparison
 * Handles formats like: "IMO1234567", "imo1234567", "1234567"
 */
function normalizeImo(imo: string | undefined | null): string {
    if (!imo) return '';
    // Remove "IMO" prefix if present, convert to uppercase, and trim
    return String(imo).toUpperCase().replace(/^IMO\s*/i, '').trim();
}

/**
 * Calculate missing plans by fetching VVNs directly from the .NET backend
 * and operation plans from Oem.Node, then computing the difference locally.
 * US 4.1.5 - This approach avoids requiring Oem.Node to access the .NET backend.
 */
async function calculateMissingPlansLocally(targetDate: string): Promise<MissingPlansResponse> {
    // Parse date in local timezone to avoid timezone issues
    const [year, month, day] = targetDate.split('-').map(Number);
    const date = new Date(year, month - 1, day, 0, 0, 0, 0);
    const nextDay = new Date(year, month - 1, day + 1, 0, 0, 0, 0);

    console.log(`[MissingPlans] Querying for date: ${targetDate}`);
    console.log(`[MissingPlans] Date range: ${date.toISOString()} to ${nextDay.toISOString()}`);

    // 1. Fetch approved VVNs from .NET backend for the target date
    const allVvns = await vesselVisitContainer.repository.getByTime(
        date.toISOString(),
        nextDay.toISOString()
    );

    // Filter only Approved VVNs
    const approvedVvns = allVvns.filter(
        (vvn) => vvn.status === VesselVisitStatus.Approved
    );

    console.log(`[MissingPlans] Fetched ${allVvns.length} VVNs for ${targetDate}, ${approvedVvns.length} are Approved`);
    console.log(`[MissingPlans] VVNs:`, allVvns.map(v => ({ id: v.id, imo: v.imoNumber, status: v.status })));

    // 2. Fetch ALL operation plans from Oem.Node (without date filter first to debug)
    // Then filter locally by target date
    const allPlans = await operationPlanContainer.repository.getOperationPlans({});

    // Filter plans by target date locally
    const existingPlans = allPlans.filter(plan => {
        const planDate = new Date(plan.targetDate);
        const planDateStr = planDate.toISOString().split('T')[0];
        return planDateStr === targetDate;
    });

    console.log(`[MissingPlans] Total plans in DB: ${allPlans.length}`);
    console.log(`[MissingPlans] Plans for ${targetDate}: ${existingPlans.length}`);
    console.log(`[MissingPlans] Plan dates:`, allPlans.map(p => ({ id: p.id, targetDate: p.targetDate, vvnId: p.vvnId })));

    // Debug: Show all tasks and their vesselExternalIds
    console.log(`[MissingPlans] Plan details with tasks:`);
    for (const plan of existingPlans) {
        console.log(`  Plan ${plan.id}: vvnId=${plan.vvnId}, tasks=${plan.tasks?.length ?? 0}`);
        for (const task of plan.tasks ?? []) {
            console.log(`    Task ${task.id}: vvnId=${task.vvnId}, vesselExternalId=${task.vesselExternalId}`);
        }
    }

    // 3. Build sets of VVN IDs and IMO numbers that have plans
    const vvnIdsWithPlan = new Set<string>();
    const vesselImoWithPlan = new Set<string>();

    for (const plan of existingPlans) {
        // Add top-level vvnId if present
        if (plan.vvnId) {
            vvnIdsWithPlan.add(String(plan.vvnId));
        }
        // Also add vvnIds and vesselExternalIds from tasks
        for (const task of plan.tasks ?? []) {
            if (task.vvnId) {
                vvnIdsWithPlan.add(String(task.vvnId));
            }
            if (task.vesselExternalId) {
                // Normalize IMO for comparison
                const normalizedImo = normalizeImo(task.vesselExternalId);
                if (normalizedImo) {
                    vesselImoWithPlan.add(normalizedImo);
                }
            }
        }
    }

    console.log(`[MissingPlans] VVN IDs with plans:`, Array.from(vvnIdsWithPlan));
    console.log(`[MissingPlans] Vessel IMOs with plans (normalized):`, Array.from(vesselImoWithPlan));

    // 4. Filter VVNs that don't have a plan
    const vvnsWithoutPlan: VvnWithoutPlan[] = approvedVvns
        .filter((vvn) => {
            const vvnIdStr = String(vvn.id);
            const vvnImoNormalized = normalizeImo(vvn.imoNumber);

            const hasById = vvnIdsWithPlan.has(vvnIdStr);
            const hasByImo = vvnImoNormalized && vesselImoWithPlan.has(vvnImoNormalized);
            const hasPlan = hasById || hasByImo;

            console.log(`[MissingPlans] VVN ${vvn.id} (IMO: ${vvn.imoNumber} -> normalized: ${vvnImoNormalized}): hasById=${hasById}, hasByImo=${hasByImo}, hasPlan=${hasPlan}`);

            return !hasPlan;
        })
        .map((vvn) => ({
            id: vvn.id,
            imoNumber: vvn.imoNumber,
            estimatedArrival: vvn.estimatedArrival,
            estimatedDeparture: vvn.estimatedDeparture,
            status: String(vvn.status),
            operationalStatus: vvn.operationalStatus ? String(vvn.operationalStatus) : undefined,
            assignedDockId: vvn.assignedDockId,
            hasOperationPlan: false as const,
        }));

    console.log(`[MissingPlans] Result: ${vvnsWithoutPlan.length} VVNs without plans out of ${approvedVvns.length} approved`);

    return {
        date: targetDate,
        totalVvns: approvedVvns.length,
        vvnsWithPlan: approvedVvns.length - vvnsWithoutPlan.length,
        vvnsWithoutPlan: vvnsWithoutPlan.length,
        missingPlans: vvnsWithoutPlan,
    };
}

/**
 * Hook for fetching VVNs without Operation Plans (Missing Plans)
 * US 4.1.5 - Acceptance Criteria: Display VVNs without associated Operation Plan
 *
 * This hook calculates missing plans locally by:
 * 1. Fetching VVNs from the .NET backend (via vesselVisitContainer)
 * 2. Fetching operation plans from Oem.Node (via operationPlanContainer)
 * 3. Computing the difference locally in the frontend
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
        queryFn: async () => {
            if (!date) throw new Error('Date is required');
            // Calculate missing plans locally instead of relying on Oem.Node backend call
            return calculateMissingPlansLocally(date);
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

