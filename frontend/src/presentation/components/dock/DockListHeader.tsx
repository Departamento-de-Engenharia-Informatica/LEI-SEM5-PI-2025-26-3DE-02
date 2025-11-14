import { Anchor } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface DockListHeaderProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onAdd: () => void;
}

export function DockListHeader({
                                   searchQuery,
                                   onSearchChange,
                                   onAdd,
                               }: DockListHeaderProps) {
    return (
        <EntityListHeader
            title="Dock Management"
            description="Monitor and manage all docks operations"
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText="Register Dock"
            searchPlaceholder="Search by name, terminal, or berth..."
            icon={Anchor}
        />
    );
}

// Ensure this file is treated as a module
export {};