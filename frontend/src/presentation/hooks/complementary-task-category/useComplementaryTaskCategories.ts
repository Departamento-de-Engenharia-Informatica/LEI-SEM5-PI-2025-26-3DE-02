import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { complementaryTaskCategoryRepository } from '@/infrastructure/complementary-task-category/di/complementaryTaskCategoryContainer';
import {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryData,
    UpdateComplementaryTaskCategoryData,
    CategoryType
} from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';
import { useToast } from '@/presentation/hooks/use-toast';
import { useTranslation } from 'react-i18next';

export interface ComplementaryTaskCategoryFilters {
    categoryType?: CategoryType;
    isActive?: boolean;
    search?: string;
}

export function useComplementaryTaskCategories(filters: ComplementaryTaskCategoryFilters = {}) {
    return useQuery<ComplementaryTaskCategory[]>({
        queryKey: ['complementary-task-categories', filters],
        queryFn: () => complementaryTaskCategoryRepository.query(filters),
    });
}

export function useComplementaryTaskCategory(id: string | undefined) {
    return useQuery<ComplementaryTaskCategory>({
        queryKey: ['complementary-task-category', id],
        queryFn: () => complementaryTaskCategoryRepository.getById(id!),
        enabled: !!id,
    });
}

export function useNextCategoryCode() {
    return useQuery<string>({
        queryKey: ['complementary-task-category-next-code'],
        queryFn: () => complementaryTaskCategoryRepository.getNextCode(),
    });
}

export function useComplementaryTaskCategoryMutations() {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { t } = useTranslation();

    const createCategory = useMutation({
        mutationFn: (data: CreateComplementaryTaskCategoryData) =>
            complementaryTaskCategoryRepository.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['complementary-task-categories'] });
            queryClient.invalidateQueries({ queryKey: ['complementary-task-category-next-code'] });
            toast({
                title: t('complementaryTaskCategory.toast.createSuccess', '✅ Category Created'),
                description: t('complementaryTaskCategory.toast.createSuccessDesc', 'The complementary task category has been created successfully.'),
                variant: 'default',
                duration: 3000,
                className: 'bg-green-50 border-green-200',
            });
        },
        onError: (error: any) => {
            const message = error?.response?.data?.error || error?.message || 'Failed to create category';
            toast({
                title: t('common.error', '❌ Error'),
                description: message,
                variant: 'destructive',
                duration: 5000,
            });
        },
    });

    const updateCategory = useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateComplementaryTaskCategoryData }) =>
            complementaryTaskCategoryRepository.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['complementary-task-categories'] });
            toast({
                title: t('complementaryTaskCategory.toast.updateSuccess', '✅ Category Updated'),
                description: t('complementaryTaskCategory.toast.updateSuccessDesc', 'The complementary task category has been updated successfully.'),
                variant: 'default',
                duration: 3000,
                className: 'bg-green-50 border-green-200',
            });
        },
        onError: (error: any) => {
            const message = error?.response?.data?.error || error?.message || 'Failed to update category';
            toast({
                title: t('common.error', '❌ Error'),
                description: message,
                variant: 'destructive',
                duration: 5000,
            });
        },
    });

    const deleteCategory = useMutation({
        mutationFn: (id: string) => complementaryTaskCategoryRepository.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['complementary-task-categories'] });
            toast({
                title: t('complementaryTaskCategory.toast.deleteSuccess', '✅ Category Deleted'),
                description: t('complementaryTaskCategory.toast.deleteSuccessDesc', 'The complementary task category has been deleted successfully.'),
                variant: 'default',
                duration: 3000,
                className: 'bg-green-50 border-green-200',
            });
        },
        onError: (error: any) => {
            const message = error?.response?.data?.error || error?.message || 'Failed to delete category';
            toast({
                title: t('common.error', '❌ Error'),
                description: message,
                variant: 'destructive',
                duration: 5000,
            });
        },
    });

    return {
        createCategory,
        updateCategory,
        deleteCategory,
    };
}

