import { UserCog } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface StaffMemberListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function StaffMemberListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: StaffMemberListHeaderProps) {
  return (
    <EntityListHeader
      title="Staff Member Management"
      description="Monitor and manage all staff member operations"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText="Register Staff Member"
      searchPlaceholder="Search by id, name, status and qualifications..."
      icon={UserCog}
    />
  );
}

