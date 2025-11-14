import { Users } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface RepresentativeListHeaderProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onAdd: () => void;
}

export function RepresentativeListHeader({
                                             searchQuery,
                                             onSearchChange,
                                             onAdd,
                                         }: RepresentativeListHeaderProps) {
    return (
        <EntityListHeader
            title="Representative Management"
            description="Monitor and manage all representatives operations"
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText="Register Representative"
            searchPlaceholder="Search by name, email, or citizen ID..."
            icon={Users}
        />
    );
}