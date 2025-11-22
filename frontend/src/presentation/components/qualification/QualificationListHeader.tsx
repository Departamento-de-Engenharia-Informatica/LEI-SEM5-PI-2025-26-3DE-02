import { Award } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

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
    const { t } = useTranslation();

    return (
        <EntityListHeader
            title={t('qualification.title')}
            description={t('qualification.description')}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onAdd={onAdd}
            addButtonText={t('qualification.add')}
            searchPlaceholder={t('qualification.searchPlaceholder')}
            icon={Award}
        />
    );
}