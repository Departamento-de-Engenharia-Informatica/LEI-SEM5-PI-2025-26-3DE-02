import { ShieldCheck } from 'lucide-react';
import { EntityListHeader } from '@/presentation/components/shared/EntityListHeader';
import { useTranslation } from 'react-i18next';

interface UserManagementListHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: () => void;
}

export function UserManagementListHeader({
  searchQuery,
  onSearchChange,
  onAdd,
}: UserManagementListHeaderProps) {
  const { t } = useTranslation();

  return (
    <EntityListHeader
      title={t('userManagement.title')}
      description={t('userManagement.description')}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      onAdd={onAdd}
      addButtonText={t('userManagement.add')}
      searchPlaceholder={t('userManagement.searchPlaceholder')}
      icon={ShieldCheck}
    />
  );
}
