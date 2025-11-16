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

export function SchedulingPage() {
  const { form, isLoading, error, scheduleResult, calculateSchedule } = useScheduling();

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
          />

          {scheduleResult.result.length > 0 && (
            <Card className="shadow-enterprise">
              <CardContent className="pt-6">
                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="summary">Summary Table</TabsTrigger>
                    <TabsTrigger value="timeline">Timeline View</TabsTrigger>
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
              <p className="text-lg font-medium">No schedule calculated yet</p>
              <p className="text-sm">
                Select a target date and click "Calculate Schedule" to generate the daily schedule
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default SchedulingPage;
