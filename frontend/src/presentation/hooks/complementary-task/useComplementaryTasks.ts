import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/presentation/hooks/use-toast';
import { complementaryTaskContainer } from '@/infrastructure/complementary-task/di/complementaryTaskContainer';
import {
    ComplementaryTask,
    CreateComplementaryTaskData,
    UpdateComplementaryTaskData,
    ComplementaryTaskFilters
} from '@/domain/complementary-task/entities/ComplementaryTask';

export function useComplementaryTasks(filters?: ComplementaryTaskFilters) {
    const [tasks, setTasks] = useState<ComplementaryTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();
    const { t } = useTranslation();

    const fetchTasks = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await complementaryTaskContainer.repository.getAll(filters);
            setTasks(data);
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.message || t('complementaryTask.errors.fetchFailed');
            setError(errorMsg);
            toast({
                title: t('common.error', 'Error'),
                description: errorMsg,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, [JSON.stringify(filters)]);

    return { tasks, loading, error, refetch: fetchTasks };
}

export function useComplementaryTask(id?: string) {
    const [task, setTask] = useState<ComplementaryTask | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();
    const { t } = useTranslation();

    const fetchTask = async (taskId: string) => {
        try {
            setLoading(true);
            setError(null);
            const data = await complementaryTaskContainer.repository.getById(taskId);
            setTask(data);
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.message || t('complementaryTask.errors.fetchFailed');
            setError(errorMsg);
            toast({
                title: t('common.error', 'Error'),
                description: errorMsg,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) {
            fetchTask(id);
        }
    }, [id]);

    return { task, loading, error, refetch: id ? () => fetchTask(id) : undefined };
}

export function useCreateComplementaryTask() {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const { t } = useTranslation();

    const create = async (data: CreateComplementaryTaskData): Promise<ComplementaryTask> => {
        setLoading(true);
        try {
            const task = await complementaryTaskContainer.repository.create(data);
            toast({
                title: t('common.success', 'Success'),
                description: t('complementaryTask.messages.createSuccess', 'Complementary task created successfully')
            });
            return task;
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.message || t('complementaryTask.errors.createFailed');
            toast({
                title: t('common.error', 'Error'),
                description: errorMsg,
                variant: 'destructive'
            });
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return { create, loading };
}

export function useUpdateComplementaryTask() {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const { t } = useTranslation();

    const update = async (id: string, data: UpdateComplementaryTaskData): Promise<ComplementaryTask> => {
        setLoading(true);
        try {
            const task = await complementaryTaskContainer.repository.update(id, data);
            toast({
                title: t('common.success', 'Success'),
                description: t('complementaryTask.messages.updateSuccess', 'Complementary task updated successfully')
            });
            return task;
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.message || t('complementaryTask.errors.updateFailed');
            toast({
                title: t('common.error', 'Error'),
                description: errorMsg,
                variant: 'destructive'
            });
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return { update, loading };
}

export function useDeleteComplementaryTask() {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const { t } = useTranslation();

    const deleteTask = async (id: string): Promise<void> => {
        setLoading(true);
        try {
            await complementaryTaskContainer.repository.delete(id);
            toast({
                title: t('common.success', 'Success'),
                description: t('complementaryTask.messages.deleteSuccess', 'Complementary task deleted successfully')
            });
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.message || t('complementaryTask.errors.deleteFailed');
            toast({
                title: t('common.error', 'Error'),
                description: errorMsg,
                variant: 'destructive'
            });
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return { deleteTask, loading };
}

export function useOngoingImpactingTasks() {
    const [tasks, setTasks] = useState<ComplementaryTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();
    const { t } = useTranslation();

    const fetchTasks = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await complementaryTaskContainer.repository.getOngoingImpactingTasks();
            setTasks(data);
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.message || t('complementaryTask.errors.fetchFailed');
            setError(errorMsg);
            toast({
                title: t('common.error', 'Error'),
                description: errorMsg,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
        // Poll every 30 seconds to keep data fresh
        const interval = setInterval(fetchTasks, 30000);
        return () => clearInterval(interval);
    }, []);

    return { tasks, loading, error, refetch: fetchTasks };
}

