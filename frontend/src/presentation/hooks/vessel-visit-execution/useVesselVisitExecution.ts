import { useState, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { vesselVisitExecutionContainer } from '@/infrastructure/vessel-visit-execution/di/vesselVisitExecutionContainer';
import {
    VesselVisitExecution,
    CreateVveData,
    UpdateVveData,
    AvailableVvn,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import { VveQueryParams } from '@/domain/vessel-visit-execution/repositories/IVesselVisitExecutionRepository';
import { toast } from '@/presentation/hooks/use-toast';

const VVE_QUERY_KEY = ['vesselVisitExecutions'];
const AVAILABLE_VVNS_QUERY_KEY = ['availableVvns'];

/**
 * Hook for managing VVE list with search and filter functionality
 * Uses debounced filters to prevent excessive API calls
 */
export function useVesselVisitExecutionList() {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<VveStatus | undefined>();
    const [vesselFilter, setVesselFilter] = useState<string>('');
    const [dateRange, setDateRange] = useState<{ from?: string; to?: string }>({});

    // Debounced values for API calls
    const [debouncedVesselFilter, setDebouncedVesselFilter] = useState('');
    const [debouncedDateRange, setDebouncedDateRange] = useState<{ from?: string; to?: string }>({});

    // Debounce vessel filter (500ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedVesselFilter(vesselFilter);
        }, 500);
        return () => clearTimeout(timer);
    }, [vesselFilter]);

    // Debounce date range (800ms - longer because date pickers can trigger multiple changes)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedDateRange(dateRange);
        }, 800);
        return () => clearTimeout(timer);
    }, [dateRange]);

    // Build query params for API using debounced values
    const queryParams: VveQueryParams = useMemo(() => ({
        status: statusFilter,
        vesselIdentifier: debouncedVesselFilter || undefined,
        fromDate: debouncedDateRange.from || undefined,
        toDate: debouncedDateRange.to || undefined,
    }), [statusFilter, debouncedVesselFilter, debouncedDateRange]);

    const {
        data: vves = [],
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: [...VVE_QUERY_KEY, queryParams],
        queryFn: () => vesselVisitExecutionContainer.repository.getAll(queryParams),
    });

    // Client-side text search (for additional filtering by ID, name, etc.)
    const filteredVves = useMemo(() => {
        if (!searchQuery) return vves;
        const query = searchQuery.toLowerCase();
        return vves.filter(
            (vve) =>
                vve.id.toLowerCase().includes(query) ||
                vve.vesselIdentifier.toLowerCase().includes(query) ||
                vve.createdByName.toLowerCase().includes(query)
        );
    }, [vves, searchQuery]);

    // Check if filters are being applied (debounce in progress)
    const isFiltering = vesselFilter !== debouncedVesselFilter ||
                        dateRange.from !== debouncedDateRange.from ||
                        dateRange.to !== debouncedDateRange.to;

    return {
        vves: filteredVves,
        isLoading: isLoading || isFetching,
        isFiltering,
        isError,
        error,
        refetch,
        // Text search
        searchQuery,
        setSearchQuery,
        // Filters
        statusFilter,
        setStatusFilter,
        vesselFilter,
        setVesselFilter,
        dateRange,
        setDateRange,
    };
}

/**
 * Hook for fetching available VVNs (approved, without existing VVE)
 */
export function useAvailableVvns() {
    const {
        data: vvns = [],
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: AVAILABLE_VVNS_QUERY_KEY,
        queryFn: () => vesselVisitExecutionContainer.repository.getAvailableVvns(),
    });

    return {
        vvns,
        isLoading,
        isError,
        error,
        refetch,
    };
}

/**
 * Hook for creating a VVE
 */
export function useCreateVve() {
    const queryClient = useQueryClient();
    const [isLoading, setIsLoading] = useState(false);

    const createVve = async (data: CreateVveData): Promise<VesselVisitExecution | null> => {
        setIsLoading(true);
        try {
            const result = await vesselVisitExecutionContainer.repository.create(data);
            await queryClient.invalidateQueries({ queryKey: VVE_QUERY_KEY });
            await queryClient.invalidateQueries({ queryKey: AVAILABLE_VVNS_QUERY_KEY });
            toast({
                title: '✅ VVE Created',
                description: `Vessel Visit Execution ${result.id} has been created.`,
                variant: 'default',
                duration: 2500,
                className: 'bg-green-50 border-green-200',
            });
            return result;
        } catch (err: any) {
            let message = 'Failed to create VVE.';
            if (err?.response?.data?.message) message = err.response.data.message;
            else if (err?.response?.data?.detail) message = err.response.data.detail;
            else if (err?.message) message = err.message;

            toast({
                title: '❌ Error',
                description: message,
                variant: 'destructive',
                duration: 5000,
            });
            return null;
        } finally {
            setIsLoading(false);
        }
    };

    return { createVve, isLoading };
}

/**
 * Hook for updating a VVE
 */
export function useUpdateVve() {
    const queryClient = useQueryClient();
    const [isLoading, setIsLoading] = useState(false);

    const updateVve = async (
        id: string,
        data: UpdateVveData
    ): Promise<VesselVisitExecution | null> => {
        setIsLoading(true);
        try {
            const result = await vesselVisitExecutionContainer.repository.update(id, data);
            await queryClient.invalidateQueries({ queryKey: VVE_QUERY_KEY });
            toast({
                title: '✅ VVE Updated',
                description: `Vessel Visit Execution ${id} has been updated.`,
                variant: 'default',
                duration: 2500,
                className: 'bg-green-50 border-green-200',
            });
            return result;
        } catch (err: any) {
            let message = 'Failed to update VVE.';
            if (err?.response?.data?.message) message = err.response.data.message;
            else if (err?.message) message = err.message;

            toast({
                title: '❌ Error',
                description: message,
                variant: 'destructive',
                duration: 5000,
            });
            return null;
        } finally {
            setIsLoading(false);
        }
    };

    return { updateVve, isLoading };
}
