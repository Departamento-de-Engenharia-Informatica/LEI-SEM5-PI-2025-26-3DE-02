import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useDockForm, Dock, DockFormFields } from "@/modules/dock";
import { FormActions } from '@/presentation/components/shared/FormActions';
import { useTranslation } from 'react-i18next';

interface DockFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dock?: Dock | null;
}

export function DockFormDialog({
  open,
  onOpenChange,
  dock,
}: DockFormDialogProps) {
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting } = useDockForm({
    dock,
    onSuccess: () => onOpenChange(false),
    open,
  });

  const isEditing = !!dock;

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('dock.editTitle') : t('dock.createTitle')}
      description={
        isEditing ? t('dock.editDescription') : t('dock.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <DockFormFields form={form} isSubmitting={isSubmitting} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={dock ? t('common.saveChanges') : t('dock.createTitle')}
      />
    </EntityDialog>
  );
}

