import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import {
    FormField,
    FormItem,
    FormLabel,
    FormControl,
    FormMessage,
} from '@/presentation/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import { Switch } from '@/presentation/components/ui/switch';
import {
    ComplementaryTaskCategory,
    CategoryType,
    CATEGORY_TYPE_OPTIONS
} from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';
import { useComplementaryTaskCategoryMutations, useNextCategoryCode } from '@/presentation/hooks/complementary-task-category/useComplementaryTaskCategories';

interface ComplementaryTaskCategoryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category?: ComplementaryTaskCategory | null;
}

interface CategoryFormData {
    code: string;
    name: string;
    description: string;
    categoryType: CategoryType;
    defaultDurationMinutes: string;
    expectedImpact: string;
    isActive: boolean;
}

export function ComplementaryTaskCategoryDialog({ open, onOpenChange, category }: ComplementaryTaskCategoryDialogProps) {
    const { t } = useTranslation();
    const { createCategory, updateCategory } = useComplementaryTaskCategoryMutations();
    const { data: nextCode } = useNextCategoryCode();
    const isEditing = !!category;

    const form = useForm<CategoryFormData>({
        defaultValues: {
            code: '',
            name: '',
            description: '',
            categoryType: 'Other',
            defaultDurationMinutes: '',
            expectedImpact: '',
            isActive: true,
        },
    });

    useEffect(() => {
        if (open) {
            if (category) {
                form.reset({
                    code: category.code,
                    name: category.name,
                    description: category.description,
                    categoryType: category.categoryType,
                    defaultDurationMinutes: category.defaultDurationMinutes?.toString() || '',
                    expectedImpact: category.expectedImpact || '',
                    isActive: category.isActive,
                });
            } else {
                form.reset({
                    code: nextCode || '',
                    name: '',
                    description: '',
                    categoryType: 'Other',
                    defaultDurationMinutes: '',
                    expectedImpact: '',
                    isActive: true,
                });
            }
        }
    }, [open, category, form, nextCode]);

    const onSubmit = async (data: CategoryFormData) => {
        // Validate code format
        const codeRegex = /^CTC\d{3}$/;
        if (!codeRegex.test(data.code)) {
            form.setError('code', {
                type: 'manual',
                message: t('complementaryTaskCategory.validation.codeFormat', 'Code must follow the pattern CTC followed by 3 digits (e.g., CTC001)')
            });
            return;
        }

        // Validate duration if provided
        const duration = data.defaultDurationMinutes ? parseInt(data.defaultDurationMinutes, 10) : undefined;
        if (data.defaultDurationMinutes && (isNaN(duration!) || duration! < 0)) {
            form.setError('defaultDurationMinutes', {
                type: 'manual',
                message: t('complementaryTaskCategory.validation.durationPositive', 'Duration must be a positive number')
            });
            return;
        }

        try {
            if (isEditing) {
                await updateCategory.mutateAsync({
                    id: category!.id,
                    data: {
                        name: data.name,
                        description: data.description,
                        categoryType: data.categoryType,
                        defaultDurationMinutes: duration || null,
                        expectedImpact: data.expectedImpact || null,
                        isActive: data.isActive,
                    },
                });
            } else {
                await createCategory.mutateAsync({
                    code: data.code.toUpperCase(),
                    name: data.name,
                    description: data.description,
                    categoryType: data.categoryType,
                    defaultDurationMinutes: duration,
                    expectedImpact: data.expectedImpact || undefined,
                });
            }
            onOpenChange(false);
        } catch (error) {
            console.error('Failed to save category:', error);
        }
    };

    const isSubmitting = createCategory.isPending || updateCategory.isPending;

    return (
        <EntityDialog
            open={open}
            onOpenChange={onOpenChange}
            form={form}
            onSubmit={onSubmit}
            title={isEditing
                ? t('complementaryTaskCategory.dialog.editTitle', 'Edit Category')
                : t('complementaryTaskCategory.dialog.createTitle', 'New Category')
            }
            description={isEditing
                ? t('complementaryTaskCategory.dialog.editDescription', 'Update the complementary task category details.')
                : t('complementaryTaskCategory.dialog.createDescription', 'Create a new complementary task category.')
            }
        >
            <FormFieldSet legend={t('complementaryTaskCategory.sections.basic', 'Basic Information')}>
                <div className="grid grid-cols-2 gap-4">
                    <FormInputField
                        control={form.control}
                        name="code"
                        label={t('complementaryTaskCategory.fields.code', 'Code')}
                        placeholder="CTC001"
                        disabled={isEditing}
                        required
                    />
                    <FormField
                        control={form.control}
                        name="categoryType"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('complementaryTaskCategory.fields.categoryType', 'Category Type')} *</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={t('common.select', 'Select...')} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-background z-[200]">
                                        {CATEGORY_TYPE_OPTIONS.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {t(`complementaryTaskCategory.type.${option.value}`, option.label)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <FormInputField
                    control={form.control}
                    name="name"
                    label={t('complementaryTaskCategory.fields.name', 'Name')}
                    placeholder={t('complementaryTaskCategory.fields.namePlaceholder', 'e.g., Security Check, Hull Maintenance')}
                    required
                />
                <FormInputField
                    control={form.control}
                    name="description"
                    label={t('complementaryTaskCategory.fields.description', 'Description')}
                    placeholder={t('complementaryTaskCategory.fields.descriptionPlaceholder', 'Brief description of the task type or context...')}
                    rows={3}
                    required
                />
            </FormFieldSet>

            <FormFieldSet legend={t('complementaryTaskCategory.sections.operational', 'Operational Details')}>
                <div className="grid grid-cols-2 gap-4">
                    <FormInputField
                        control={form.control}
                        name="defaultDurationMinutes"
                        label={t('complementaryTaskCategory.fields.defaultDuration', 'Default Duration (minutes)')}
                        placeholder="60"
                        type="number"
                    />
                    <FormInputField
                        control={form.control}
                        name="expectedImpact"
                        label={t('complementaryTaskCategory.fields.expectedImpact', 'Expected Impact')}
                        placeholder={t('complementaryTaskCategory.fields.expectedImpactPlaceholder', 'e.g., typically 1h delay')}
                    />
                </div>
            </FormFieldSet>

            {isEditing && (
                <FormFieldSet legend={t('complementaryTaskCategory.sections.status', 'Status')}>
                    <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                    <FormLabel className="text-base">
                                        {t('complementaryTaskCategory.fields.isActive', 'Active')}
                                    </FormLabel>
                                    <div className="text-sm text-muted-foreground">
                                        {t('complementaryTaskCategory.fields.isActiveDescription', 'Inactive categories will not be available for selection.')}
                                    </div>
                                </div>
                                <FormControl>
                                    <Switch
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                            </FormItem>
                        )}
                    />
                </FormFieldSet>
            )}

            <FormActions
                isSubmitting={isSubmitting}
                onCancel={() => onOpenChange(false)}
                submitText={isEditing
                    ? t('common.save', 'Save')
                    : t('common.create', 'Create')
                }
            />
        </EntityDialog>
    );
}

