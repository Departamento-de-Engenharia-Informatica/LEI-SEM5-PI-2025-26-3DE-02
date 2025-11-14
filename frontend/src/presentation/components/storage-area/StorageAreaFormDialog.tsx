import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useStorageAreaForm, StorageArea, StorageAreaFormFields } from "@/modules/storage-area";
import { FormActions } from '@/presentation/components/shared/FormActions';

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
      title={isEditing ? 'Edit Storage Area' : 'Create Storage Area'}
      description={
        isEditing ? 'Update storage area details' : 'Enter details to register a new storage area'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <StorageAreaFormFields form={form} isSubmitting={isSubmitting} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={storageArea ? 'Save Changes' : 'Create Storage Area'}
      />
    </EntityDialog>
  );
}
