import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { useVesselVisitForm } from '@/presentation/hooks/vessel-visit/useVesselVisitForm';
import { VesselVisitFormFields } from './VesselVisitFormFields';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormActions } from '@/presentation/components/shared/FormActions';

interface VesselVisitFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselVisit?: VesselVisit | null;
}

export function VesselVisitFormDialog({
  open,
  onOpenChange,
  vesselVisit,
}: VesselVisitFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useVesselVisitForm({
    vesselVisit,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Vessel Visit' : 'Create Vessel Visit'}
      description={
        isEditing
          ? 'Update vessel visit details'
          : 'Enter details to register a new vessel visit'
      }
      form={form}
      onSubmit={handleSubmit}
      >
            <VesselVisitFormFields
              form={form}
              isSubmitting={isSubmitting}
              isEditing={isEditing}
            />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={vesselVisit ? 'Save Changes' : 'Create Vessel Visit'}
      />
    </EntityDialog>
  );
}

