import { ShieldCheck } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface UserManagementListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function UserManagementListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: UserManagementListHeaderProps) {
  return (
    <EntityListHeader
      title="User Management"
      description="Manage system users and assign internal roles"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText="Register User"
      searchPlaceholder="Search by email, name, or role..."
      icon={ShieldCheck}
    />
  );
}
