import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useVesselTypeForm, VesselType, VesselTypeFormFields } from "@/modules/vessel-type";
import { FormActions } from '@/presentation/components/shared/FormActions';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting, isEditing } = useVesselTypeForm({
    vesselType,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('vesselType.editTitle') : t('vesselType.createTitle')}
      description={isEditing ? t('vesselType.editDescription') : t('vesselType.createDescription')}
      form={form}
      onSubmit={handleSubmit}
    >
      <VesselTypeFormFields form={form} isSubmitting={isSubmitting} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={vesselType ? t('common.saveChanges') : t('vesselType.create')}
      />
    </EntityDialog>
  );
}
