import { useMutation, useQueryClient } from '@tanstack/react-query';
import { operationPlanContainer } from '@/infrastructure/operation-plan/di/operationPlanContainer';
import {
    UpdateOperationPlanData,
    UpdateOperationTaskData,
    ResourceConflict,
} from '@/domain/operation-plan/entities/OperationPlan';
import { useToast } from '@/presentation/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';

export function useUpdateOperationPlan() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { user } = useAuth();

    const mutation = useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateOperationPlanData }) => {
            const enrichedData = {
                ...data,
                updatedByUserId: user?.id,
                updatedByEmail: user?.email,
            };
            return operationPlanContainer.repository.updateOperationPlan(id, enrichedData);
        },
        onSuccess: (result) => {
            if (result.plan) {
                queryClient.invalidateQueries({ queryKey: ['operationPlans'] });
                toast({
                    title: t('operationPlan.edit.success', 'Operation plan updated successfully'),
                });
            }
        },
        onError: (error) => {
            console.error('Failed to update operation plan:', error);
            toast({
                title: t('operationPlan.edit.error', 'Failed to update operation plan'),
                variant: 'destructive',
            });
        },
    });

    return {
        updatePlan: mutation.mutateAsync,
        isLoading: mutation.isPending,
        conflicts: (mutation.data?.conflicts || []) as ResourceConflict[],
    };
}

export function useUpdateOperationTask() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { user } = useAuth();

    const mutation = useMutation({
        mutationFn: async ({
            planId,
            taskId,
            data,
        }: {
            planId: string;
            taskId: string;
            data: UpdateOperationTaskData;
        }) => {
            const enrichedData = {
                ...data,
                updatedByUserId: user?.id,
                updatedByEmail: user?.email,
            };
            return operationPlanContainer.repository.updateOperationTask(planId, taskId, enrichedData);
        },
        onSuccess: (result) => {
            if (result.plan) {
                queryClient.invalidateQueries({ queryKey: ['operationPlans'] });
                toast({
                    title: t('operationPlan.edit.taskSuccess', 'Task updated successfully'),
                });
            }
        },
        onError: (error) => {
            console.error('Failed to update task:', error);
            toast({
                title: t('operationPlan.edit.taskError', 'Failed to update task'),
                variant: 'destructive',
            });
        },
    });

    return {
        updateTask: mutation.mutateAsync,
        isLoading: mutation.isPending,
        conflicts: (mutation.data?.conflicts || []) as ResourceConflict[],
    };
}
