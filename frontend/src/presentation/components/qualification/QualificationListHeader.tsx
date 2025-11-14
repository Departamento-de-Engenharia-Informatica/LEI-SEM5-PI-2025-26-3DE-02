import { Award } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';

interface QualificationListHeaderProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onAdd: () => void;
}

export function QualificationListHeader({
                                            searchQuery,
                                            onSearchChange,
                                            onAdd,
                                        }: QualificationListHeaderProps) {
    return (
        <EntityListHeader
            title="Qualification Management"
            description="Monitor and manage all qualification operations"
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText="Register Qualification"
            searchPlaceholder="Search by code or name..."
            icon={Award}
        />
    );
}