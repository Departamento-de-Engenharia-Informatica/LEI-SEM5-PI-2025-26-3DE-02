import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';
import { useTranslation } from 'react-i18next';

export function SchedulingLoadingState() {
  const { t } = useTranslation();
  
  return (
    <div className="flex h-[400px] w-full items-center justify-center">
      <LoadingSpinner text={t('scheduling.loading')} />
    </div>
  );
}

