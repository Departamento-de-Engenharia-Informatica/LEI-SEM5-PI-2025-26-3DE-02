import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';

export function VesselTypeLoadingState() {
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <LoadingSpinner text="Loading vessel types..." />
    </div>
  );
}

