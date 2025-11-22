import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useQualificationForm, Qualification } from '@/modules/qualification';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { QualificationFormFields } from '@/presentation/components/qualification/QualificationFormFields';
import { useTranslation } from 'react-i18next';

interface QualificationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  qualification?: Qualification | null;
}

export function QualificationFormDialog({
  open,
  onOpenChange,
  qualification,
}: QualificationFormDialogProps) {
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting, isEditing } = useQualificationForm({
    qualification,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('qualification.form.editTitle') : t('qualification.form.createTitle')}
      description={
        isEditing ? t('qualification.form.editDescription') : t('qualification.form.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <QualificationFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? t('common.saveChanges') : t('qualification.add')}
      />
    </EntityDialog>
  );
}

