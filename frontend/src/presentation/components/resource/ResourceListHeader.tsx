import { Boxes } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

interface ResourceListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function ResourceListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: ResourceListHeaderProps) {
  const { t } = useTranslation();

  return (
    <EntityListHeader
      title={t('resource.title')}
      description={t('resource.description')}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText={t('resource.add')}
      searchPlaceholder={t('resource.searchPlaceholder')}
      icon={Boxes}
    />
  );
}
