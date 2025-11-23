import { Anchor } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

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
    const { t } = useTranslation();
    
    return (
        <EntityListHeader
            title={t('dock.title')}
            description={t('dock.description')}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText={t('dock.add')}
            searchPlaceholder={t('dock.searchPlaceholder')}
            icon={Anchor}
        />
    );
}

// Ensure this file is treated as a module
export {};