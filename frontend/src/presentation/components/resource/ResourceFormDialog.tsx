import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useResourceForm, Resource } from '@/modules/resource';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { ResourceFormFields } from '@/presentation/components/resource/ResourceFormFields';
import { useTranslation } from 'react-i18next';

interface ResourceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource?: Resource | null;
}

export function ResourceFormDialog({ open, onOpenChange, resource }: ResourceFormDialogProps) {
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting, isEditing } = useResourceForm({
    resource,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('resource.editTitle') : t('resource.createTitle')}
      description={
        isEditing ? t('resource.editDescription') : t('resource.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <ResourceFormFields form={form as any} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? t('common.saveChanges') : t('resource.add')}
      />
    </EntityDialog>
  );
}
