interface SchedulingErrorStateProps {
  error?: Error | null;
}

export function SchedulingErrorState({ error }: SchedulingErrorStateProps) {
  const isInfeasible = error?.message.toLowerCase().includes('infeasible') ||
                       error?.message.toLowerCase().includes('not feasible') ||
                       error?.message.toLowerCase().includes('resource') ||
                       error?.message.toLowerCase().includes('staff');

  return (
    <div className="flex h-[400px] w-full items-center justify-center rounded-md border border-destructive bg-red-50 p-4 text-center text-destructive">
      <div>
        <p className="font-semibold">
          {isInfeasible ? 'Schedule Not Feasible' : 'Error Calculating Schedule'}
        </p>
        {error && (
          <div className="mt-2">
            {isInfeasible ? (
              <div className="space-y-2 text-sm">
                <p className="font-medium">
                  The schedule could not be calculated due to constraints:
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Insufficient resources (cranes, equipment)</li>
                  <li>Lack of available staff members</li>
                  <li>Conflicting vessel schedules</li>
                  <li>Port capacity limitations</li>
                </ul>
                <p className="italic mt-3 text-xs">
                  Please review the vessel visits and resource availability for the selected date.
                </p>
              </div>
            ) : (
              <p className="text-sm">{error.message}</p>
            )}
          </div>
        )}
        {!error && <p className="text-sm mt-2">Please try again later.</p>}
      </div>
    </div>
  );
}

