import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { incidentRepository } from '../../../infrastructure/incident/di/incidentContainer';
import { CreateIncidentData, UpdateIncidentData, IncidentStatus, IncidentSeverity } from '../../../domain/incident/entities/Incident';
import { useAuth } from '../auth/useAuth';

export interface IncidentFilters {
    status?: IncidentStatus;
    severity?: IncidentSeverity;
    fromDate?: Date;
    toDate?: Date;
}

export function useIncidents(filters: IncidentFilters) {
    return useQuery({
        queryKey: ['incidents', filters],
        queryFn: () => incidentRepository.getIncidents(filters),
    });
}

export function useIncidentMutations() {
    const queryClient = useQueryClient();
    const { user } = useAuth(); // To get current user for create/update

    const createIncident = useMutation({
        mutationFn: (data: Omit<CreateIncidentData, 'createdByUserId' | 'createdByName'>) => {
            return incidentRepository.createIncident({
                ...data,
                createdByUserId: user?.id || 'unknown',
                createdByName: user?.name || 'unknown'
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['incidents'] });
        },
    });

    const updateIncident = useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateIncidentData }) => {
            return incidentRepository.updateIncident(id, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['incidents'] });
        },
    });

    const deleteIncident = useMutation({
        mutationFn: (id: string) => incidentRepository.deleteIncident(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['incidents'] });
        },
    });

    return {
        createIncident,
        updateIncident,
        deleteIncident
    };
}
