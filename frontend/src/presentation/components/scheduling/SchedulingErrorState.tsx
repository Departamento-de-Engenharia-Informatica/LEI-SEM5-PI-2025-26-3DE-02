import { useTranslation } from 'react-i18next';

interface SchedulingErrorStateProps {
  error?: Error | null;
}

export function SchedulingErrorState({ error }: SchedulingErrorStateProps) {
  const { t } = useTranslation();
  const isInfeasible = error?.message.toLowerCase().includes('infeasible') ||
                       error?.message.toLowerCase().includes('not feasible') ||
                       error?.message.toLowerCase().includes('resource') ||
                       error?.message.toLowerCase().includes('staff');

  return (
    <div className="flex h-[400px] w-full items-center justify-center rounded-md border border-destructive bg-red-50 p-4 text-center text-destructive">
      <div>
        <p className="font-semibold">
          {isInfeasible ? t('scheduling.error.infeasible') : t('scheduling.error.title')}
        </p>
        {error && (
          <div className="mt-2">
            {isInfeasible ? (
              <div className="space-y-2 text-sm">
                <p className="font-medium">
                  {t('scheduling.error.infeasibleMessage')}
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>{t('scheduling.error.reasons.resources')}</li>
                  <li>{t('scheduling.error.reasons.staff')}</li>
                  <li>{t('scheduling.error.reasons.conflicts')}</li>
                  <li>{t('scheduling.error.reasons.capacity')}</li>
                </ul>
                <p className="italic mt-3 text-xs">
                  {t('scheduling.error.reviewMessage')}
                </p>
              </div>
            ) : (
              <p className="text-sm">{error.message}</p>
            )}
          </div>
        )}
        {!error && <p className="text-sm mt-2">{t('scheduling.error.tryAgain')}</p>}
      </div>
    </div>
  );
}

