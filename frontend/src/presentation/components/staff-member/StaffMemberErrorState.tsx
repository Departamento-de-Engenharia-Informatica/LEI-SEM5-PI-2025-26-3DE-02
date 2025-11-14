interface StaffMemberErrorStateProps {
  error?: Error | null;
}

export function StaffMemberErrorState({ error }: StaffMemberErrorStateProps) {
  return (
    <div className="flex h-screen w-full items-center justify-center rounded-md border border-destructive bg-red-50 p-4 text-center text-destructive">
      <div>
        <p className="font-semibold">An error occurred while fetching data.</p>
        {error && <p className="text-sm mt-2">{error.message}</p>}
        <p className="text-sm mt-2">Please try again later.</p>
      </div>
    </div>
  );
}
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

