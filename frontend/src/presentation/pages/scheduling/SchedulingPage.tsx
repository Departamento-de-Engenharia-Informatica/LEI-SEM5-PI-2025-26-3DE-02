import { Form } from '@/presentation/components/ui/form';
import { Card, CardContent } from '@/presentation/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import { useScheduling } from '@/presentation/hooks/scheduling/useScheduling';
import { SchedulingHeader } from '@/presentation/components/scheduling/SchedulingHeader';
import { SchedulingFormFields } from '@/presentation/components/scheduling/SchedulingFormFields';
import { SchedulingResultTable } from '@/presentation/components/scheduling/SchedulingResultTable';
import { SchedulingTimeline } from '@/presentation/components/scheduling/SchedulingTimeline';
import { SchedulingLoadingState } from '@/presentation/components/scheduling/SchedulingLoadingState';
import { SchedulingErrorState } from '@/presentation/components/scheduling/SchedulingErrorState';
import { SchedulingStatusFeedback } from '@/presentation/components/scheduling/SchedulingStatusFeedback';
import { useTranslation } from 'react-i18next';
import { Button } from '@/presentation/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/presentation/components/ui/alert';

export function SchedulingPage() {
  const { t } = useTranslation();
  const {
    form,
    isLoading,
    error,
    scheduleResult,
    calculateSchedule,
    isSaving,
    saveError,
    savedPlans,
    saveOperationPlans
  } = useScheduling();

  const handleSubmit = async () => {
    const data = form.getValues();
    await calculateSchedule(data);
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-enterprise">
        <CardContent className="pt-6">
          <SchedulingHeader onCalculate={handleSubmit} isLoading={isLoading} />
          <Form {...form}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmit();
              }}
              className="space-y-4 pt-6"
            >
              <SchedulingFormFields form={form} isSubmitting={isLoading} />
            </form>
          </Form>
        </CardContent>
      </Card>

      {isLoading && <SchedulingLoadingState />}

      {error && !isLoading && <SchedulingErrorState error={error} />}

      {scheduleResult && !isLoading && !error && (
        <div className="space-y-6">
          <SchedulingStatusFeedback
            status={scheduleResult.status}
            message={scheduleResult.message}
            taskCount={scheduleResult.result.length}
            algorithm={form.getValues('algorithm')}
            selectedAlgorithm={scheduleResult.selectedAlgorithm}
            selectionReason={scheduleResult.selectionReason}
          />

          <Card className="shadow-enterprise">
            <CardContent className="pt-6 space-y-3">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    Save the generated operation plans to OEM for {form.getValues('date')} using algorithm
                    {` "${form.getValues('algorithm') || 'heuristic'}"`}.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Plans are grouped per vessel (VVN) and include assigned resources and time windows.
                  </p>
                </div>
                <Button onClick={() => void saveOperationPlans()} disabled={isSaving}>
                  {isSaving ? t('common.saving', 'Saving...') : t('scheduling.savePlans', 'Save Operation Plans')}
                </Button>
              </div>

              {saveError && (
                <Alert variant="destructive">
                  <AlertTitle>{t('common.error', 'Error')}</AlertTitle>
                  <AlertDescription>{saveError.message}</AlertDescription>
                </Alert>
              )}

              {savedPlans !== null && !saveError && (
                <Alert>
                  <AlertTitle>{t('common.success', 'Success')}</AlertTitle>
                  <AlertDescription>
                    {t('scheduling.savedPlans', 'Saved {{count}} plan(s) to OEM.', { count: savedPlans })}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {scheduleResult.mockData && scheduleResult.mockSources && scheduleResult.mockSources.length > 0 && (
            <Card className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <svg className="h-5 w-5 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <h3 className="font-semibold text-yellow-900 dark:text-yellow-200">{t('scheduling.mockData.warning')}</h3>
                    <p className="text-sm text-yellow-800 dark:text-yellow-300 mt-1" dangerouslySetInnerHTML={{ __html: t('scheduling.mockData.message', { sources: scheduleResult.mockSources.join(', ') }) }} />
                    <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-1">
                      {t('scheduling.mockData.detail')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {scheduleResult.result.length > 0 && (
            <Card className="shadow-enterprise">
              <CardContent className="pt-6">
                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="summary">{t('scheduling.tabs.summary')}</TabsTrigger>
                    <TabsTrigger value="timeline">{t('scheduling.tabs.timeline')}</TabsTrigger>
                  </TabsList>

                  <TabsContent value="summary" className="mt-6">
                    <SchedulingResultTable tasks={scheduleResult.result} />
                  </TabsContent>

                  <TabsContent value="timeline" className="mt-6">
                    <SchedulingTimeline
                      tasks={scheduleResult.result}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {!scheduleResult && !isLoading && !error && (
        <Card className="shadow-enterprise">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="text-muted-foreground space-y-2">
              <p className="text-lg font-medium">{t('scheduling.empty.title')}</p>
              <p className="text-sm">
                {t('scheduling.empty.description')}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default SchedulingPage;
