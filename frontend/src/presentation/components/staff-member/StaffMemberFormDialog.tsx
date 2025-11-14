import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useStaffMemberForm, StaffMember } from '@/modules/staff-member';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { StaffMemberFormFields } from '@/presentation/components/staff-member/StaffMemberFormFields';

interface StaffMemberFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember?: StaffMember | null;
}

export function StaffMemberFormDialog({
  open,
  onOpenChange,
  staffMember,
}: StaffMemberFormDialogProps) {
  const { form, handleSubmit, isSubmitting, isEditing } = useStaffMemberForm({
    staffMember,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Staff Member' : 'Create Staff Member'}
      description={
        isEditing ? 'Update staff member details' : 'Enter details to register a new staff member'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <StaffMemberFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? 'Save Changes' : 'Register Staff Member'}
      />
    </EntityDialog>
  );
}

