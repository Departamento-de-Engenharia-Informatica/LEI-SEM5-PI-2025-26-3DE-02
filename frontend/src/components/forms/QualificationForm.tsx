import { Qualification, qualificationService } from '@/services/qualificationService';
import { useEntityForm } from '@/hooks/useEntityForm';
import { qualificationDefaultValues, qualificationSchema } from '@/schemas/qualificationSchema';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField } from '@/components/shared/FormFields';
import { FormActions } from '@/components/shared/FormActions';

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
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: qualificationSchema,
    defaultValues: qualificationDefaultValues,
    entity: qualification,
    service: qualificationService,
    queryKey: 'qualifications',
    entityName: 'Qualification',
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={qualification ? 'Edit Qualification' : 'Create Qualification'}
      description={
        qualification
          ? 'Update qualification details'
          : 'Enter details to register a new qualification'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      {qualification && (
        <FormInputField
          control={form.control}
          name={'id'}
          label={'Qualification ID'}
          disabled={isSubmitting || Boolean(qualification)}
        />
      )}

      <FormInputField
        control={form.control}
        name={"name"}
        label={"Name"}
        required
        disabled={isSubmitting}
      />

      <FormInputField
        control={form.control}
        name={"code"}
        label={"Code"}
        required
        disabled={isSubmitting}
      />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={qualification ? 'Save Changes' : 'Create Qualification'}
      />
    </EntityDialog>
  );
}
