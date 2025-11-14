import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useDockForm, Dock, DockFormFields } from "@/modules/dock";
import { FormActions } from '@/presentation/components/shared/FormActions';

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
      title={isEditing ? 'Edit Dock' : 'Create Dock'}
      description={
        isEditing ? 'Update dock details' : 'Enter details to register a new dock'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <DockFormFields form={form} isSubmitting={isSubmitting} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={dock ? 'Save Changes' : 'Create Dock'}
      />
    </EntityDialog>
  );
}

