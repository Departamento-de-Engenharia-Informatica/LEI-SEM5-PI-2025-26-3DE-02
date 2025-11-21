import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useVesselRecordForm, VesselRecord } from '@/modules/vessel-record';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { VesselRecordFormFields } from '@/presentation/components/vessel-record/VesselRecordFormFields';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting, isEditing } = useVesselRecordForm({
    vesselRecord,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('vesselRecord.editTitle') : t('vesselRecord.createTitle')}
      description={
        isEditing
          ? t('vesselRecord.editDescription')
          : t('vesselRecord.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <VesselRecordFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? t('common.saveChanges') : t('vesselRecord.add')}
      />
    </EntityDialog>
  );
}
