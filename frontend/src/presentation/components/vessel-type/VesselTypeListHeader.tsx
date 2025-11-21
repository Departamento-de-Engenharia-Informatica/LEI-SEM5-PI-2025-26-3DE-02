import { Layers } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

interface VesselTypeListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function VesselTypeListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: VesselTypeListHeaderProps) {
  const { t } = useTranslation();
  return (
    <EntityListHeader
      title={t('vesselType.title')}
      description={t('vesselType.description')}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText={t('vesselType.add')}
      searchPlaceholder={t('vesselType.searchPlaceholder')}
      icon={Layers}
    />
  );
}

// Ensure this file is treated as a module
export {};
