import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { VesselType } from '@/domain/vessel-type/entities/VesselType';
import {
  vesselTypeValidationSchema,
  vesselTypeDefaultValues,
  VesselTypeValidationData,
} from '@/domain/vessel-type/validation/vesselTypeValidation';
import { vesselTypeContainer } from '@/infrastructure/vessel-type/di/vesselTypeContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseVesselTypeFormProps {
  vesselType?: VesselType | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useVesselTypeForm = ({
  vesselType,
  onSuccess,
  open,
}: UseVesselTypeFormProps) => {
  const form = useForm<VesselTypeValidationData>({
    resolver: zodResolver(vesselTypeValidationSchema),
    defaultValues: vesselTypeDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!vesselType;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Vessel Type',
    queryKey: ['vesselTypes'],
    onSuccess: () => {
      form.reset(vesselTypeDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or vessel type changes
  useEffect(() => {
    if (vesselType) {
      form.reset({
        name: vesselType.name,
        description: vesselType.description || '',
        capacity: vesselType.capacity,
        length: vesselType.length,
        beam: vesselType.beam,
        draft: vesselType.draft,
        maxNumberOfRows: vesselType.maxNumberOfRows,
        maxNumberOfBays: vesselType.maxNumberOfBays,
        maxNumberOfTiers: vesselType.maxNumberOfTiers,
      });
    } else {
      form.reset(vesselTypeDefaultValues);
    }
  }, [vesselType, form, open]);

  const createVesselTypeUseCase = vesselTypeContainer.createVesselTypeUseCase();
  const updateVesselTypeUseCase = vesselTypeContainer.updateVesselTypeUseCase();

  const mutation = useMutation({
    mutationFn: (data: VesselTypeValidationData) => {
      if (vesselType && vesselType.id) {
        return updateVesselTypeUseCase.execute({
          ...data,
          id: vesselType.id,
        });
      }
      return createVesselTypeUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.name);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<VesselTypeValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

