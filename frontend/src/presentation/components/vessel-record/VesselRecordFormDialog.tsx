import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useVesselRecordForm, VesselRecord } from '@/modules/vessel-record';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { VesselRecordFormFields } from '@/presentation/components/vessel-record/VesselRecordFormFields';

interface VesselRecordFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselRecord?: VesselRecord | null;
}

export function VesselRecordFormDialog({
  open,
  onOpenChange,
  vesselRecord,
}: VesselRecordFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useVesselRecordForm({
    vesselRecord,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Vessel Record' : 'Create Vessel Record'}
      description={
        isEditing ? 'Update vessel record details' : 'Enter details to register a new vessel record'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <VesselRecordFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? 'Save Changes' : 'Register Vessel'}
      />
    </EntityDialog>
  );
}
