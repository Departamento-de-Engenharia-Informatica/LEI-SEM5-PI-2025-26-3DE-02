import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useQualificationForm, Qualification } from '@/modules/qualification';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { QualificationFormFields } from '@/presentation/components/qualification/QualificationFormFields';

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
  const { form, handleSubmit, isSubmitting, isEditing } = useQualificationForm({
    qualification,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Qualification' : 'Create Qualification'}
      description={
        isEditing ? 'Update qualification details' : 'Enter details to register a new qualification'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <QualificationFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? 'Save Changes' : 'Register Qualification'}
      />
    </EntityDialog>
  );
}

