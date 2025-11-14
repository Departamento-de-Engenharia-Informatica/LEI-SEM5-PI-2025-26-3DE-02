import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useRepresentativeForm, Representative } from '@/modules/representative';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { RepresentativeFormFields } from '@/presentation/components/representative/RepresentativeFormFields';

interface RepresentativeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  representative?: Representative | null;
}

export function RepresentativeFormDialog({
  open,
  onOpenChange,
  representative,
}: RepresentativeFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useRepresentativeForm({
    representative,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Representative' : 'Create Representative'}
      description={
        isEditing ? 'Update representative details' : 'Enter details to register a new representative'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <RepresentativeFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? 'Save Changes' : 'Register Representative'}
      />
    </EntityDialog>
  );
}

