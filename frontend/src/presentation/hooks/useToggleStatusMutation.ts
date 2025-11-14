import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/presentation/hooks/use-toast';

interface UseToggleStatusProps {
  queryKey: string;
  entityName: string;
  toggleFn: (params: any) => Promise<any>;
}

export function useToggleStatus({ queryKey, entityName, toggleFn }: UseToggleStatusProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: toggleFn,
    onSuccess: async (_data, variables) => {
      toast({
        title: `✅ ${entityName} status updated`,
        description: `${entityName} ${variables.status === 'Active' ? 'deactivated' : 'activated'} successfully.`,
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
      await queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    onError: (error: any) => {
      toast({
        title: '❌ Error',
        description:
          error?.response?.data?.message || error?.message || 'An unexpected error occurred',
        variant: 'destructive',
      });
    },
  });
}