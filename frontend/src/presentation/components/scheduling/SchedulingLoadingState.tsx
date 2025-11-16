import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';

export function SchedulingLoadingState() {
  return (
    <div className="flex h-[400px] w-full items-center justify-center">
      <LoadingSpinner text="Calculating schedule..." />
    </div>
  );
}

