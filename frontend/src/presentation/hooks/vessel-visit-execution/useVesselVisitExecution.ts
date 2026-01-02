import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { vesselVisitExecutionContainer } from '@/infrastructure/vessel-visit-execution/di/vesselVisitExecutionContainer';
import {
    VesselVisitExecution,
    CreateVveData,
    UpdateVveData,
    AvailableVvn,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import { toast } from '@/presentation/hooks/use-toast';

const VVE_QUERY_KEY = ['vesselVisitExecutions'];
const AVAILABLE_VVNS_QUERY_KEY = ['availableVvns'];

/**
 * Hook for managing VVE list with search functionality
 */
export function useVesselVisitExecutionList() {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<VveStatus | undefined>();

    const {
        data: vves = [],
        isLoading,
        isError,
        error,
    } = useQuery({
        queryKey: [...VVE_QUERY_KEY, statusFilter],
        queryFn: () =>
            vesselVisitExecutionContainer.repository.getAll({
                status: statusFilter,
            }),
    });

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

    return {
        vves: filteredVves,
        isLoading,
        isError,
        error,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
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
