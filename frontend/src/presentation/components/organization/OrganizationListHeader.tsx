import { Building2 } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface OrganizationListHeaderProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onAdd: () => void;
}

export function OrganizationListHeader({
                                           searchQuery,
                                           onSearchChange,
                                           onAdd,
                                       }: OrganizationListHeaderProps) {
    return (
        <EntityListHeader
            title="Organization Management"
            description="Monitor and manage all organizations operations"
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText="Register Organization"
            searchPlaceholder="Search by ID, legal name, or tax number..."
            icon={Building2}
        />
    );
}