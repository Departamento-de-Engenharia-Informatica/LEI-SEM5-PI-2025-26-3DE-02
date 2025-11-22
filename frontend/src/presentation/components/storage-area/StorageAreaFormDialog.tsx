import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useStorageAreaForm, StorageArea, StorageAreaFormFields } from "@/modules/storage-area";
import { FormActions } from '@/presentation/components/shared/FormActions';
import { useTranslation } from 'react-i18next';

interface StorageAreaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storageArea?: StorageArea | null;
}

export function StorageAreaFormDialog({
  open,
  onOpenChange,
  storageArea,
}: StorageAreaFormDialogProps) {
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting } = useStorageAreaForm({
    storageArea,
    onSuccess: () => onOpenChange(false),
    open,
  });

  const isEditing = !!storageArea;

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('storageArea.form.editTitle') : t('storageArea.form.createTitle')}
      description={
        isEditing ? t('storageArea.form.editDescription') : t('storageArea.form.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <StorageAreaFormFields form={form} isSubmitting={isSubmitting} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={storageArea ? t('common.saveChanges') : t('storageArea.add')}
      />
    </EntityDialog>
  );
}
