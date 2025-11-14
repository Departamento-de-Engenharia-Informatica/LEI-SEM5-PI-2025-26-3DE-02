import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useVesselTypeForm, VesselType, VesselTypeFormFields } from "@/modules/vessel-type";
import { FormActions } from '@/presentation/components/shared/FormActions';

interface VesselTypeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselType?: VesselType | null;
}

export function VesselTypeFormDialog({
  open,
  onOpenChange,
  vesselType,
}: VesselTypeFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useVesselTypeForm({
    vesselType,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Vessel Type' : 'Create Vessel Type'}
      description={
        isEditing ? 'Update vessel type details' : 'Enter details to register a new vessel type'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <VesselTypeFormFields form={form} isSubmitting={isSubmitting} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={vesselType ? 'Save Changes' : 'Create Type'}
      />
    </EntityDialog>
  );
}
