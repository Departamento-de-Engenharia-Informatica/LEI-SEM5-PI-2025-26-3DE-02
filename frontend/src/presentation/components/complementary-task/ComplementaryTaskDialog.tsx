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
    ComplementaryTask,
    TaskCompletionStatus,
    STATUS_OPTIONS,
    useCreateComplementaryTask,
    useUpdateComplementaryTask
} from '@/modules/complementary-task';
import { useComplementaryTaskCategories } from '@/modules/complementary-task-category';
import { useAuth } from '@/contexts/AuthContext';

interface ComplementaryTaskDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    task?: ComplementaryTask | null;
    vveId?: string; // Pre-select VVE if creating from VVE detail page
}

interface TaskFormData {
    categoryId: string;
    vveId: string;
    responsibleTeam: string;
    startTime: string;
    endTime: string;
    completionStatus: TaskCompletionStatus;
    impactsOperations: boolean;
    notes: string;
}

export function ComplementaryTaskDialog({ open, onOpenChange, task, vveId }: ComplementaryTaskDialogProps) {
    const { t } = useTranslation();
    const { create } = useCreateComplementaryTask();
    const { update } = useUpdateComplementaryTask();
    const { data: categories } = useComplementaryTaskCategories({ isActive: true });
    const { user } = useAuth();
    const isEditing = !!task;

    const form = useForm<TaskFormData>({
        defaultValues: {
            categoryId: '',
            vveId: vveId || '',
            responsibleTeam: '',
            startTime: '',
            endTime: '',
            completionStatus: 'Ongoing',
            impactsOperations: false,
            notes: '',
        },
    });

    useEffect(() => {
        if (open) {
            if (task) {
                form.reset({
                    categoryId: task.categoryId,
                    vveId: task.vveId,
                    responsibleTeam: task.responsibleTeam,
                    startTime: task.startTime.toISOString().slice(0, 16),
                    endTime: task.endTime ? task.endTime.toISOString().slice(0, 16) : '',
                    completionStatus: task.completionStatus,
                    impactsOperations: task.impactsOperations,
                    notes: task.notes || '',
                });
            } else {
                const now = new Date();
                form.reset({
                    categoryId: '',
                    vveId: vveId || '',
                    responsibleTeam: '',
                    startTime: now.toISOString().slice(0, 16),
                    endTime: '',
                    completionStatus: 'Ongoing',
                    impactsOperations: false,
                    notes: '',
                });
            }
        }
    }, [open, task, vveId, form]);

    const onSubmit = async (data: TaskFormData) => {
        // Validate VVE ID
        if (!data.vveId.trim()) {
            form.setError('vveId', {
                type: 'manual',
                message: t('complementaryTask.validation.vveRequired', 'VVE ID is required')
            });
            return;
        }

        // Validate times
        if (data.endTime && new Date(data.startTime) > new Date(data.endTime)) {
            form.setError('endTime', {
                type: 'manual',
                message: t('complementaryTask.validation.endTimeAfterStart', 'End time must be after start time')
            });
            return;
        }

        try {
            if (isEditing) {
                await update(task!.id, {
                    responsibleTeam: data.responsibleTeam,
                    startTime: data.startTime,
                    endTime: data.endTime || undefined,
                    completionStatus: data.completionStatus,
                    impactsOperations: data.impactsOperations,
                    notes: data.notes,
                });
            } else {
                await create({
                    categoryId: data.categoryId,
                    vveId: data.vveId,
                    responsibleTeam: data.responsibleTeam,
                    startTime: data.startTime,
                    endTime: data.endTime || undefined,
                    impactsOperations: data.impactsOperations,
                    notes: data.notes,
                    createdByUserId: user?.id || 'unknown',
                    createdByName: user?.name || 'Unknown User',
                });
            }
            onOpenChange(false);
        } catch (error: any) {
            console.error('Failed to save complementary task:', error);
        }
    };

    return (
        <EntityDialog
            open={open}
            onOpenChange={onOpenChange}
            form={form}
            onSubmit={onSubmit}
            title={isEditing
                ? t('complementaryTask.dialog.editTitle', 'Edit Complementary Task')
                : t('complementaryTask.dialog.createTitle', 'New Complementary Task')
            }
            description={isEditing
                ? t('complementaryTask.dialog.editDescription', 'Update the complementary task details.')
                : t('complementaryTask.dialog.createDescription', 'Log a new complementary task performed during a vessel visit.')
            }
        >
            <FormFieldSet legend={t('complementaryTask.sections.basic', 'Basic Information')}>
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="categoryId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('complementaryTask.fields.category', 'Category')} *</FormLabel>
                                <Select 
                                    onValueChange={field.onChange} 
                                    value={field.value}
                                    disabled={isEditing}
                                >
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={t('common.select', 'Select...')} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-background z-[200]">
                                        {categories?.map(category => (
                                            <SelectItem key={category.id} value={category.id}>
                                                {category.code} - {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormInputField
                        control={form.control}
                        name="vveId"
                        label={t('complementaryTask.fields.vveId', 'VVE ID')}
                        placeholder="VVE-0001"
                        disabled={isEditing || !!vveId}
                        required
                    />
                </div>

                <FormInputField
                    control={form.control}
                    name="responsibleTeam"
                    label={t('complementaryTask.fields.responsibleTeam', 'Responsible Team/Service')}
                    placeholder={t('complementaryTask.fields.responsibleTeamPlaceholder', 'e.g., Security Team, Maintenance Crew')}
                    required
                />
            </FormFieldSet>

            <FormFieldSet legend={t('complementaryTask.sections.timing', 'Time Window')}>
                <div className="grid grid-cols-2 gap-4">
                    <FormInputField
                        control={form.control}
                        name="startTime"
                        label={t('complementaryTask.fields.startTime', 'Start Time')}
                        type="datetime-local"
                        required
                    />
                    <FormInputField
                        control={form.control}
                        name="endTime"
                        label={t('complementaryTask.fields.endTime', 'End Time')}
                        type="datetime-local"
                    />
                </div>
            </FormFieldSet>

            <FormFieldSet legend={t('complementaryTask.sections.impact', 'Operational Impact')}>
                <FormField
                    control={form.control}
                    name="impactsOperations"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                                <FormLabel className="text-base">
                                    {t('complementaryTask.fields.impactsOperations', 'Impacts Cargo Operations')}
                                </FormLabel>
                                <div className="text-sm text-muted-foreground">
                                    {t('complementaryTask.fields.impactsOperationsDescription', 
                                        'Enable if this task temporarily suspends ongoing cargo operations. If disabled, the task runs in parallel with cargo activities.')}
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

            {isEditing && (
                <FormFieldSet legend={t('complementaryTask.sections.status', 'Status')}>
                    <FormField
                        control={form.control}
                        name="completionStatus"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('complementaryTask.fields.status', 'Completion Status')} *</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={t('common.select', 'Select...')} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-background z-[200]">
                                        {STATUS_OPTIONS.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {t(`complementaryTask.status.${option.value}`, option.label)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </FormFieldSet>
            )}

            <FormFieldSet legend={t('complementaryTask.sections.notes', 'Additional Notes')}>
                <FormInputField
                    control={form.control}
                    name="notes"
                    label={t('complementaryTask.fields.notes', 'Notes')}
                    placeholder={t('complementaryTask.fields.notesPlaceholder', 'Any additional observations or comments...')}
                    rows={3}
                />
            </FormFieldSet>

            <FormActions
                isSubmitting={false}
                onCancel={() => onOpenChange(false)}
                submitText={isEditing
                    ? t('common.save', 'Save')
                    : t('common.create', 'Create')
                }
            />
        </EntityDialog>
    );
}

