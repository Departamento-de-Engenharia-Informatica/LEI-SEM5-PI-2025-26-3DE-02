import { useState } from 'react';
import {
  StaffMember,
  useStaffMemberList,
  StaffMemberErrorState,
  StaffMemberLoadingState,
  StaffMemberListHeader,
  StaffMemberTable,
  StaffMemberFormDialog,
  staffMemberContainer,
} from '@/modules/staff-member';
import { useToggleStatus } from '@/presentation/hooks/useToggleStatusMutation';

export function StaffMembersPage() {
  const {
    staffMembers,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useStaffMemberList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStaffMember, setSelectedStaffMember] = useState<StaffMember | null>(null);

  const toggleStatus = useToggleStatus({
    queryKey: 'staffMembers',
    entityName: 'Staff Member',
    toggleFn: ({ id, status }) =>
      status === 'AVAILABLE'
        ? staffMemberContainer.deactivateStaffMemberUseCase().execute(id)
        : staffMemberContainer.activateStaffMemberUseCase().execute(id),
  });

  const handleOpenCreateDialog = () => {
    setSelectedStaffMember(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (staffMember: StaffMember) => {
    setSelectedStaffMember(staffMember);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedStaffMember(null);
    }
  };

  const handleToggleStatus = (staffMember: StaffMember) => {
    toggleStatus.mutate({
      id: staffMember.id,
      status: staffMember.status
    });
  };

  if (isLoading) {
    return <StaffMemberLoadingState />;
  }

  if (isError) {
    return <StaffMemberErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <StaffMemberListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <StaffMemberTable
        staffMembers={staffMembers}
        onRowClick={handleOpenEditDialog}
        onToggleStatus={handleToggleStatus}
        isToggling={toggleStatus.isPending}
      />

      <StaffMemberFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        staffMember={selectedStaffMember}
      />
    </div>
  );
}

export default StaffMembersPage;