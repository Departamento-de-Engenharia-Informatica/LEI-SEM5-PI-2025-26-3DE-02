import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormSelectField } from '@/presentation/components/shared/FormFields';
import { FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/presentation/components/ui/form';
import { Switch } from '@/presentation/components/ui/switch';
import { SchedulingValidationData } from '@/domain/scheduling/validation/schedulingValidation';
import { useTranslation } from 'react-i18next';

interface SchedulingFormFieldsProps {
    form: UseFormReturn<SchedulingValidationData>;
    isSubmitting: boolean;
}

export function SchedulingFormFields({ form, isSubmitting }:  SchedulingFormFieldsProps) {
    const { t } = useTranslation();

    const algorithmOptions = [
        { value: 'auto', label: t('scheduling.form.auto') },
        { value: 'heuristic', label: t('scheduling.form.heuristic') },
        { value: 'optimal', label: t('scheduling.form.optimal') },
        { value: 'genetic', label: t('scheduling.form.genetic') },
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormInputField
                    control={form.control}
                    name="date"
                    label={t('scheduling.form.targetDate')}
                    type="date"
                    required
                    disabled={isSubmitting}
                    placeholder={t('scheduling.form.selectDate')}
                />

                <FormSelectField
                    control={form.control}
                    name="algorithm"
                    label={t('scheduling.form.algorithm')}
                    required
                    disabled={isSubmitting}
                    options={algorithmOptions}
                    placeholder={t('scheduling. form.selectAlgorithm')}
                />
            </div>

            <FormField
                control={form.control}
                name="multiCrane"
                render={({ field }) => (
                    <FormItem>
                        <div className="flex items-center justify-between space-x-2">
                            <div className="space-y-0.5">
                                <FormLabel>{t('scheduling.form.multiCraneMode')}</FormLabel>
                                <FormDescription>
                                    {t('scheduling.form.multiCraneDescription')}
                                </FormDescription>
                            </div>
                            <FormControl>
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isSubmitting}
                                />
                            </FormControl>
                        </div>
                    </FormItem>
                )}
            />
        </div>
    );
}