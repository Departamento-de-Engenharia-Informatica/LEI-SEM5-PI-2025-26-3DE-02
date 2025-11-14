import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useResourceForm, Resource } from '@/modules/resource';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { ResourceFormFields } from '@/presentation/components/resource/ResourceFormFields';

interface ResourceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource?: Resource | null;
}

export function ResourceFormDialog({ open, onOpenChange, resource }: ResourceFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useResourceForm({
    resource,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Resource' : 'Create Resource'}
      description={
        isEditing ? 'Update resource details' : 'Enter details to register a new resource'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <ResourceFormFields form={form as any} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? 'Save Changes' : 'Register Resource'}
      />
    </EntityDialog>
  );
}
