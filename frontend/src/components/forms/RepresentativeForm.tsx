import { representativeDefaultValues, representativeSchema } from '@/schemas/representativeSchema';
import { useEntityForm } from '@/hooks/useEntityForm';
import { Representative, representativeService } from '@/services/representativeService';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField } from '@/components/shared/FormFields';
import { FormActions } from '@/components/shared/FormActions';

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
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: representativeSchema,
    defaultValues: representativeDefaultValues,
    entity: representative,
    service: representativeService,
    queryKey: 'representatives',
    entityName: 'Representative',
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={representative ? 'Edit Representative' : 'Create Representative'}
      description={
        representative
          ? 'Update representative details'
          : 'Enter details to register a new representative'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      {!representative && (
        <FormInputField
          control={form.control}
          name="citizenId"
          label="Citizen ID"
          type="number"
          required
          disabled={isSubmitting}
        />
      )}

      <FormInputField
        control={form.control}
        name="name"
        label="Name"
        required
        disabled={isSubmitting}
      />

      <FormInputField
        control={form.control}
        name="nationality"
        label="Nationality"
        required
        disabled={isSubmitting}
      />

      <FormInputField
        control={form.control}
        name="email"
        label="Email"
        type="email"
        required
        disabled={isSubmitting}
      />

      <FormInputField
        control={form.control}
        name="phoneNumber"
        label="Phone Number"
        required
        disabled={isSubmitting}
      />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={representative ? 'Save Changes' : 'Create Representative'}
      />
    </EntityDialog>
  );
}
