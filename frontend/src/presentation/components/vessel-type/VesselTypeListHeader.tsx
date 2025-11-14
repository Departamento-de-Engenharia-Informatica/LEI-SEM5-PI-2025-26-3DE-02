import { Layers } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface VesselTypeListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function VesselTypeListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: VesselTypeListHeaderProps) {
  return (
    <EntityListHeader
      title="Vessel Type Management"
      description="Monitor and manage all vessel type operations"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText="Register Vessel Type"
      searchPlaceholder="Search by name or description..."
      icon={Layers}
    />
  );
}

// Ensure this file is treated as a module
export {};


