import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';
import {
  storageAreaValidationSchema,
  storageAreaDefaultValues,
  StorageAreaValidationData,
} from '@/domain/storage-area/validation/storageAreaValidation';
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseStorageAreaFormProps {
  storageArea?: StorageArea | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useStorageAreaForm = ({
  storageArea,
  onSuccess,
  open,
}: UseStorageAreaFormProps) => {
  const form = useForm<StorageAreaValidationData>({
    resolver: zodResolver(storageAreaValidationSchema) as any,
    defaultValues: storageAreaDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!storageArea;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Storage Area',
    queryKey: ['storageAreas'],
    onSuccess: () => {
      form.reset(storageAreaDefaultValues);
      onSuccess?.();
    },
  });

  useEffect(() => {
    if (storageArea) {
      form.reset({
        type: storageArea.type,
        location: storageArea.location,
        maxCapacityTEU: storageArea.maxCapacityTEU,
        currentOccupancyTEU: storageArea.currentOccupancyTEU,
        servesAllDocks: storageArea.servesAllDocks,
        associatedDocks: storageArea.associatedDocks || [],
        distanceToDock: storageArea.distanceToDock || {},
      });
    } else {
      form.reset(storageAreaDefaultValues);
    }
  }, [storageArea, form, open]);

  const createStorageAreaUseCase = storageAreaContainer.createStorageAreaUseCase();
  const updateStorageAreaUseCase = storageAreaContainer.updateStorageAreaUseCase();

  const mutation = useMutation({
    mutationFn: (data: StorageAreaValidationData) => {
      if (storageArea && storageArea.id) {
        return updateStorageAreaUseCase.execute({
          ...data,
          id: storageArea.id,
        });
      }
      return createStorageAreaUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.location);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const onSubmit = (data: StorageAreaValidationData) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(onSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};
