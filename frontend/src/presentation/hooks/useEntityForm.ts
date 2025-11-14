import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useToast } from '@/presentation/hooks/use-toast';

interface UseEntityFormProps<TSchema extends z.ZodTypeAny> {
  schema: TSchema;
  defaultValues: z.infer<TSchema>;
  entity?: Partial<z.infer<TSchema>> | null;
  service: {
    create: (data: z.infer<TSchema>) => Promise<any>;
    update: (data: any) => Promise<any>;
  };
  queryKey: string;
  entityName: string;
  onSuccess?: () => void;
  open?: boolean;
  transformEntity?: (entity: Partial<z.infer<TSchema>>) => z.infer<TSchema>;
}

export function useEntityForm<TSchema extends z.ZodTypeAny>({
  schema,
  defaultValues,
  entity,
  service,
  queryKey,
  entityName,
  onSuccess,
  open,
  transformEntity,
}: UseEntityFormProps<TSchema>) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<TSchema>>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { isSubmitting } = form.formState;

  useEffect(() => {
    if (entity) {
      const transformedEntity = transformEntity ? transformEntity(entity) : (entity as z.infer<TSchema>);
      form.reset(transformedEntity);
    } else {
      form.reset(defaultValues);
    }
  }, [entity, form, defaultValues, open, transformEntity]);

  const mutation = useMutation({
    mutationFn: (data: z.infer<TSchema>) => {
      if (entity) {
        const updateData = {
          ...data,
          ...((entity as any)?.id ? { id: (entity as any).id } : {}),
          ...((entity as any)?.imoNumber ? { imoNumber: (entity as any).imoNumber } : {}),
          ...((entity as any)?.citizenId ? { citizenId: (entity as any).citizenId } : {})
        };
        return service.update(updateData);
      }
      return service.create(data);
    },
    onSuccess: async (_data, variables) => {
      toast({
        title: `✅ ${entityName} ${entity ? 'updated' : 'created'}`,
        description: `${(variables as any).name || 'Item'} saved successfully.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
      await queryClient.invalidateQueries({ queryKey: [queryKey] });
      onSuccess?.();
      form.reset(defaultValues);
    },
    onError: (error: any) => {
      let message = 'An unexpected error occurred';
      if (error?.response?.data?.message) message = error.response.data.message;
      else if (error?.response?.data?.detail) message = error.response.data.detail;
      else if (error?.response?.data?.errors)
        message = Object.values(error.response.data.errors).join(', ');
      else if (error?.message) message = error.message;

      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const handleSubmit: SubmitHandler<z.infer<TSchema>> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit,
    isSubmitting: mutation.isPending || isSubmitting,
  };
}