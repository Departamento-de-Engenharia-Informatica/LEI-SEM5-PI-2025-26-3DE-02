import { Ship } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface VesselRecordListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function VesselRecordListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: VesselRecordListHeaderProps) {
  return (
    <EntityListHeader
      title="Vessel Record Management"
      description="Monitor and manage all vessel records operations"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText="Register Vessel"
      searchPlaceholder="Search by IMO number, name, or operator..."
      icon={Ship}
    />
  );
}

