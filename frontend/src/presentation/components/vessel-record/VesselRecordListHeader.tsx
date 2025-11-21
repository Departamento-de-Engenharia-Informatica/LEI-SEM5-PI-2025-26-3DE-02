import { Ship } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

interface VesselRecordListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function VesselRecordListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: VesselRecordListHeaderProps) {
  const { t } = useTranslation();
  return (
    <EntityListHeader
      title={t('vesselRecord.title')}
      description={t('vesselRecord.description')}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText={t('vesselRecord.add')}
      searchPlaceholder={t('vesselRecord.searchPlaceholder')}
      icon={Ship}
    />
  );
}
