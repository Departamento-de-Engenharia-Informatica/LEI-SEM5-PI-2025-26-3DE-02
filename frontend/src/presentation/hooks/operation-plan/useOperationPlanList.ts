import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { operationPlanContainer } from '@/infrastructure/operation-plan/di/operationPlanContainer';
import {
    OperationPlan,
    OperationPlanQueryParams,
    OperationPlanStatus,
} from '@/domain/operation-plan/entities/OperationPlan';

export type SortField = 'targetDate' | 'createdAt' | 'status' | 'algorithm';
export type SortOrder = 'asc' | 'desc';

interface UseOperationPlanListOptions {
    initialStartDate?: string;
    initialEndDate?: string;
}

export function useOperationPlanList(options?: UseOperationPlanListOptions) {
    // Filter state
    const [startDate, setStartDate] = useState<string | undefined>(options?.initialStartDate);
    const [endDate, setEndDate] = useState<string | undefined>(options?.initialEndDate);
    const [vesselSearch, setVesselSearch] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<OperationPlanStatus | undefined>();

    // Sort state
    const [sortBy, setSortBy] = useState<SortField>('targetDate');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    // Build query params
    const queryParams = useMemo<OperationPlanQueryParams>(() => {
        const params: OperationPlanQueryParams = {
            sortBy,
            sortOrder,
        };

        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
        if (vesselSearch.trim()) params.vesselId = vesselSearch.trim();
        if (statusFilter) params.status = statusFilter;

        return params;
    }, [startDate, endDate, vesselSearch, statusFilter, sortBy, sortOrder]);

    // Fetch operation plans
    const {
        data: plans = [],
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: ['operationPlans', queryParams],
        queryFn: () => operationPlanContainer.repository.getOperationPlans(queryParams),
        staleTime: 30000, // 30 seconds
    });

    // Toggle sort direction or change field
    const handleSort = (field: SortField) => {
        if (sortBy === field) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortBy(field);
            setSortOrder('desc');
        }
    };

    // Clear all filters
    const clearFilters = () => {
        setStartDate(undefined);
        setEndDate(undefined);
        setVesselSearch('');
        setStatusFilter(undefined);
    };

    return {
        // Data
        plans,
        isLoading,
        isError,
        error,
        refetch,

        // Filters
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        vesselSearch,
        setVesselSearch,
        statusFilter,
        setStatusFilter,
        clearFilters,

        // Sorting
        sortBy,
        sortOrder,
        handleSort,
    };
}
