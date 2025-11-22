import { UserCog } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

interface StaffMemberListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function StaffMemberListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: StaffMemberListHeaderProps) {
  const { t } = useTranslation();

  return (
    <EntityListHeader
      title={t('staffMember.title')}
      description={t('staffMember.description')}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText={t('staffMember.add')}
      searchPlaceholder={t('staffMember.searchPlaceholder')}
      icon={UserCog}
    />
  );
}

