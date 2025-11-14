import { toast } from '@/presentation/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface UseEntityMutationOptions {
  entityName: string;
  queryKey: string[];
  onSuccess?: () => void;
}

export function useEntityMutationHandlers({ entityName, queryKey, onSuccess }: UseEntityMutationOptions) {
  const queryClient = useQueryClient();

  const handleSuccess = async (action: 'created' | 'updated', name?: string) => {
    await queryClient.invalidateQueries({ queryKey });
    
    toast({
      title: `✅ ${name || entityName} ${action}`,
      description: `${entityName} ${action} successfully`,
      duration: 2500,
      className: 'bg-green-50 border-green-200'
    });
    
    onSuccess?.();
  };

  const handleError = (error: any) => {
    let message = 'An unexpected error occurred';
    
    if (error?.response?.data?.message) {
      message = error.response.data.message;
    } else if (error?.response?.data?.detail) {
      message = error.response.data.detail;
    } else if (error?.response?.data?.errors) {
      message = Object.values(error.response.data.errors).join(', ');
    } else if (error?.message) {
      message = error.message;
    }

    toast({
      title: '❌ Error',
      description: message,
      variant: 'destructive',
      duration: 5000,
    });
  };

  return {
    handleSuccess,
    handleError,
  };
}

