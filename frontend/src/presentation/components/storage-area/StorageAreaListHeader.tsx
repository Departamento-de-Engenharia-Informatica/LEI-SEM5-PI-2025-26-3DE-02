import { Warehouse } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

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
    const { t } = useTranslation();

    return (
        <EntityListHeader
            title={t('storageArea.title')}
            description={t('storageArea.description')}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText={t('storageArea.add')}
            searchPlaceholder={t('storageArea.searchPlaceholder')}
            icon={Warehouse}
        />
    );
}

export {};
