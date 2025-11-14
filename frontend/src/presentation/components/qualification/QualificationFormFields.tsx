import { UseFormReturn } from 'react-hook-form';
import { FormInputField } from '@/presentation/components/shared/FormFields';
import { QualificationValidationData } from '@/modules/qualification';

interface QualificationFormFieldsProps {
  form: UseFormReturn<QualificationValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}

export function QualificationFormFields({ form, isSubmitting, isEditing }: QualificationFormFieldsProps) {
  return (
    <>
      <FormInputField
        control={form.control}
        name="code"
        label="Code"
        required
        disabled={isSubmitting || isEditing}
      />

      <FormInputField
        control={form.control}
        name="name"
        label="Name"
        required
        disabled={isSubmitting}
      />
    </>
  );
}

