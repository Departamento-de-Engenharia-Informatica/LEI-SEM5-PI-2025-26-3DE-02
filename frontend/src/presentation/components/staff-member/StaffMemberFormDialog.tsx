import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { useStaffMemberForm, StaffMember } from '@/modules/staff-member';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { StaffMemberFormFields } from '@/presentation/components/staff-member/StaffMemberFormFields';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  const { form, handleSubmit, isSubmitting, isEditing } = useStaffMemberForm({
    staffMember,
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('staffMember.form.editTitle') : t('staffMember.form.createTitle')}
      description={
        isEditing ? t('staffMember.form.editDescription') : t('staffMember.form.createDescription')
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <StaffMemberFormFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={isEditing ? t('common.saveChanges') : t('staffMember.add')}
      />
    </EntityDialog>
  );
}

