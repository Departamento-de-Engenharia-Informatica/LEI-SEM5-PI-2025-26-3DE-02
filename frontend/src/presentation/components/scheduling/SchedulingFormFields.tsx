import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormSelectField } from '@/presentation/components/shared/FormFields';
import { SchedulingValidationData } from '@/domain/scheduling/validation/schedulingValidation';
import { useTranslation } from 'react-i18next';

interface SchedulingFormFieldsProps {
  form: UseFormReturn<SchedulingValidationData>;
  isSubmitting: boolean;
}

export function SchedulingFormFields({ form, isSubmitting }: SchedulingFormFieldsProps) {
  const { t } = useTranslation();
  
  const algorithmOptions = [
    { value: 'auto', label: t('scheduling.form.auto') },
    { value: 'heuristic', label: t('scheduling.form.heuristic') },
    { value: 'optimal', label: t('scheduling.form.optimal') },
    { value: 'genetic', label: t('scheduling.form.genetic') },
  ];

  return (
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
        placeholder={t('scheduling.form.selectAlgorithm')}
      />
    </div>
  );
}

