import { Warehouse } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface StorageAreaListHeaderProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onAdd: () => void;
}

export function StorageAreaListHeader({
    searchQuery,
    onSearchChange,
    onAdd,
}: StorageAreaListHeaderProps) {
    return (
        <EntityListHeader
            title="Storage Area Management"
            description="Monitor and manage all storage areas operations"
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText="Register Storage Area"
            searchPlaceholder="Search by type or location..."
            icon={Warehouse}
        />
    );
}

// Ensure this file is treated as a module
export {};
