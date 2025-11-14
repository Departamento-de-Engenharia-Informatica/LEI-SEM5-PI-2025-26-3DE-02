import { useEffect, useCallback } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';
import {
  vesselRecordValidationSchema,
  vesselRecordDefaultValues,
  VesselRecordValidationData,
} from '@/domain/vessel-record/validation/vesselRecordValidation';
import { vesselRecordContainer } from '@/infrastructure/vessel-record/di/vesselRecordContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseVesselRecordFormProps {
  vesselRecord?: VesselRecord | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useVesselRecordForm = ({
  vesselRecord,
  onSuccess,
  open,
}: UseVesselRecordFormProps) => {
  const form = useForm<VesselRecordValidationData>({
    resolver: zodResolver(vesselRecordValidationSchema),
    defaultValues: vesselRecordDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!vesselRecord;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Vessel Record',
    queryKey: ['vesselRecords'],
    onSuccess: () => {
      form.reset(vesselRecordDefaultValues);
      onSuccess?.();
    },
  });

  // Transform entity to handle IMO number formatting
  const transformEntity = useCallback((vesselRecord: any) => {
    const imoDigits = vesselRecord.imoNumber?.replace(/^IMO\s*/, '').substring(0, 6) || '';
    return { ...vesselRecord, imoNumber: imoDigits };
  }, []);

  // Reset form when dialog opens/closes or vessel record changes
  useEffect(() => {
    if (vesselRecord) {
      const transformed = transformEntity(vesselRecord);
      form.reset({
        imoNumber: transformed.imoNumber,
        name: transformed.name,
        vesselOwner: transformed.vesselOwner,
        vesselOperator: transformed.vesselOperator,
        length: transformed.length,
        beam: transformed.beam,
        draft: transformed.draft,
        vesselTypeId: transformed.vesselTypeId,
      });
    } else {
      form.reset(vesselRecordDefaultValues);
    }
  }, [vesselRecord, form, open, transformEntity]);

  const createVesselRecordUseCase = vesselRecordContainer.createVesselRecordUseCase();
  const updateVesselRecordUseCase = vesselRecordContainer.updateVesselRecordUseCase();

  const mutation = useMutation({
    mutationFn: (data: VesselRecordValidationData) => {
      if (vesselRecord) {
        return updateVesselRecordUseCase.execute({
          ...data,
          imoNumber: vesselRecord.imoNumber, // Keep original IMO number for update
        });
      }
      return createVesselRecordUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.name);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<VesselRecordValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

