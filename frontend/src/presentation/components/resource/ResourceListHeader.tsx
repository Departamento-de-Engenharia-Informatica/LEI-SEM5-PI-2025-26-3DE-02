import { Boxes } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface ResourceListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function ResourceListHeader({
                                     searchQuery,
                                     onSearchChange,
                                     onAdd,
                                   }: ResourceListHeaderProps) {
  return (
    <EntityListHeader
      title="Resource Management"
      description="Monitor and manage all resource operations"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText="Register Resource"
      searchPlaceholder="Search by code, description, kind or status..."
      icon={Boxes}
    />
  );
}