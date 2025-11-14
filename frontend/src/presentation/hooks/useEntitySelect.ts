import { useEffect, useState } from 'react';
import { toast } from '@/presentation/hooks/use-toast';

interface UseEntitySelectProps<T> {
  fetchFn: () => Promise<T[]>;
  enabled?: boolean;
  onError?: (error: any) => void;
}

export function useEntitySelect<T>({
  fetchFn,
  enabled = true,
  onError,
}: UseEntitySelectProps<T>) {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setData([]);
      return;
    }

    setIsLoading(true);
    fetchFn()
      .then((result) => {
        setData(result);
      })
      .catch((error) => {
        console.error('Error loading data:', error);
        if (onError) {
          onError(error);
        } else {
          toast({
            title: 'Error',
            description: 'Failed to load data',
            variant: 'destructive',
          });
        }
        setData([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [enabled, fetchFn, onError]);

  return {
    data,
    isLoading,
  };
}

