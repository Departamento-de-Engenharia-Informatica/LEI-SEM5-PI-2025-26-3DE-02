import { useState } from 'react';
import { UserManagement } from '@/domain/auth/entities/UserManagement';
import { useUserManagementList } from '@/presentation/hooks/auth/useUserManagementList';
import { UserManagementListHeader } from '@/presentation/components/auth/UserManagementListHeader';
import { UserManagementTable } from '@/presentation/components/auth/UserManagementTable';
import { UserManagementDialog } from '@/presentation/components/auth/UserManagementDialog';
import { UserManagementLoadingState } from '@/presentation/components/auth/UserManagementLoadingState';
import { UserManagementErrorState } from '@/presentation/components/auth/UserManagementErrorState';

export function UserManagementPage() {
  const {
    users,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useUserManagementList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserManagement | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedUser(null);
    setDialogOpen(true);
  };

  const handleOpenDialog = (user: UserManagement) => {
    setSelectedUser(user);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedUser(null);
    }
  };

  if (isLoading) {
    return <UserManagementLoadingState />;
  }

  if (isError) {
    return <UserManagementErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <UserManagementListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <UserManagementTable
        users={users}
        onRowClick={handleOpenDialog}
      />

      <UserManagementDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        user={selectedUser}
      />
    </div>
  );
}

export default UserManagementPage;
