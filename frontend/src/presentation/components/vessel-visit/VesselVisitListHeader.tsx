import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { Calendar } from 'lucide-react';

interface VesselVisitListHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
}

export function VesselVisitListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: VesselVisitListHeaderProps) {
  return (
    <EntityListHeader
      title="Vessel Visit Management"
      description="Monitor and manage all vessel visit operations"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText="Register Vessel Visit"
      searchPlaceholder="Search by vessel time, IMO Number, or status..."
    icon={Calendar}
    />
  );
}


