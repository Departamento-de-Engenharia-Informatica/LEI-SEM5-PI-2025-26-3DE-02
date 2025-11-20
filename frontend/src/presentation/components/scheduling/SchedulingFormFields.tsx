import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormSelectField } from '@/presentation/components/shared/FormFields';
import { SchedulingValidationData } from '@/domain/scheduling/validation/schedulingValidation';

interface SchedulingFormFieldsProps {
  form: UseFormReturn<SchedulingValidationData>;
  isSubmitting: boolean;
}

export function SchedulingFormFields({ form, isSubmitting }: SchedulingFormFieldsProps) {
  const algorithmOptions = [
    { value: 'heuristic', label: 'Heuristic - Finds a good schedule efficiently' },
    { value: 'optimal', label: 'Optimal - Finds the best possible schedule (slower)' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FormInputField
        control={form.control}
        name="date"
        label="Target Date"
        type="date"
        required
        disabled={isSubmitting}
        placeholder="Select date"
      />

      <FormSelectField
        control={form.control}
        name="algorithm"
        label="Scheduling Algorithm"
        required
        disabled={isSubmitting}
        options={algorithmOptions}
        placeholder="Select an algorithm"
      />
    </div>
  );
}

