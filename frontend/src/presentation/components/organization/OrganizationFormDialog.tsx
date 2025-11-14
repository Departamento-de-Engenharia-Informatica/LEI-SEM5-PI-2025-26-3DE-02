import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useOrganizationForm, Organization } from '@/modules/organization';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { OrganizationFormFields } from '@/presentation/components/organization/OrganizationFormFields';

interface OrganizationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Organization | null;
}

export function OrganizationFormDialog({
  open,
  onOpenChange,
  organization,
}: OrganizationFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useOrganizationForm({
    organization,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Organization' : 'Create Organization'}
      description={
        isEditing ? 'Update organization details' : 'Enter details to register a new organization'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <OrganizationFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? 'Save Changes' : 'Register Organization'}
      />
    </EntityDialog>
  );
}

