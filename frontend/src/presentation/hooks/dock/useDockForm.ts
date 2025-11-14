import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Dock } from '@/domain/dock/entities/Dock';
import {
  dockValidationSchema,
  dockDefaultValues,
  DockValidationData,
} from '@/domain/dock/validation/dockValidation';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseDockFormProps {
  dock?: Dock | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useDockForm = ({
  dock,
  onSuccess,
  open,
}: UseDockFormProps) => {
  const form = useForm<DockValidationData>({
    resolver: zodResolver(dockValidationSchema),
    defaultValues: dockDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!dock;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Dock',
    queryKey: ['docks'],
    onSuccess: () => {
      form.reset(dockDefaultValues);
      onSuccess?.();
    },
  });

  useEffect(() => {
    if (dock) {
      form.reset({
        name: dock.name,
        terminal: dock.terminal,
        berth: dock.berth,
        x: dock.x,
        y: dock.y,
        z: dock.z,
        length: dock.length,
        depth: dock.depth,
        maxDraft: dock.maxDraft,
        numberOfSTSCranes: dock.numberOfSTSCranes,
        allowedVesselTypeIds: dock.allowedVesselTypeIds || [],
      });
    } else {
      form.reset(dockDefaultValues);
    }
  }, [dock, form, open]);

  const createDockUseCase = dockContainer.createDockUseCase();
  const updateDockUseCase = dockContainer.updateDockUseCase();

  const mutation = useMutation({
    mutationFn: (data: DockValidationData) => {
      if (dock && dock.id) {
        return updateDockUseCase.execute({
          ...data,
          id: dock.id,
        });
      }
      return createDockUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.name);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<DockValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

