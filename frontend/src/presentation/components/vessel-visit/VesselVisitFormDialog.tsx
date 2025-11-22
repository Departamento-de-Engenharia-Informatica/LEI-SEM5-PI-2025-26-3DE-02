import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { useVesselVisitForm } from '@/presentation/hooks/vessel-visit/useVesselVisitForm';
import { VesselVisitFormFields } from './VesselVisitFormFields';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting, isEditing } = useVesselVisitForm({
    vesselVisit,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('vesselVisit.editTitle') : t('vesselVisit.createTitle')}
      description={
        isEditing ? t('vesselVisit.editDescription') : t('vesselVisit.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <VesselVisitFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={vesselVisit ? t('common.saveChanges') : t('vesselVisit.add')}
      />
    </EntityDialog>
  );
}
