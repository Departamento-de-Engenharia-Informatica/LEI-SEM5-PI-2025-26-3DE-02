import { UseFormReturn } from 'react-hook-form';
import { FormInputField } from '@/presentation/components/shared/FormFields';
import { QualificationValidationData } from '@/modules/qualification';
import { useTranslation } from 'react-i18next';

interface QualificationFormFieldsProps {
  form: UseFormReturn<QualificationValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}

export function QualificationFormFields({ form, isSubmitting, isEditing }: QualificationFormFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <FormInputField
        control={form.control}
        name="code"
        label={t('qualification.form.fields.code')}
        required
        disabled={isSubmitting || isEditing}
      />

      <FormInputField
        control={form.control}
        name="name"
        label={t('qualification.form.fields.name')}
        required
        disabled={isSubmitting}
      />
    </>
  );
}

