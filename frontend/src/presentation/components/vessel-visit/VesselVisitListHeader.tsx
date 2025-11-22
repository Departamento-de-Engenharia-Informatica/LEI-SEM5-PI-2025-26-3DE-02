import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface VesselVisitListHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
}

export function VesselVisitListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: VesselVisitListHeaderProps) {
  const { t } = useTranslation();

  return (
    <EntityListHeader
      title={t('vesselVisit.title')}
      description={t('vesselVisit.description')}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText={t('vesselVisit.add')}
      searchPlaceholder={t('vesselVisit.searchPlaceholder')}
      icon={Calendar}
    />
  );
}


