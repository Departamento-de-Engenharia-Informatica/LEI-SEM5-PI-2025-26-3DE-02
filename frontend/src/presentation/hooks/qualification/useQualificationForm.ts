import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Qualification } from '@/domain/qualification/entities/Qualification';
import {
  qualificationValidationSchema,
  qualificationDefaultValues,
  QualificationValidationData,
} from '@/domain/qualification/validation/qualificationValidation';
import { qualificationContainer } from '@/infrastructure/qualification/di/qualificationContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseQualificationFormProps {
  qualification?: Qualification | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useQualificationForm = ({
  qualification,
  onSuccess,
  open,
}: UseQualificationFormProps) => {
  const form = useForm<QualificationValidationData>({
    resolver: zodResolver(qualificationValidationSchema),
    defaultValues: qualificationDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!qualification;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Qualification',
    queryKey: ['qualifications'],
    onSuccess: () => {
      form.reset(qualificationDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or qualification changes
  useEffect(() => {
    if (qualification) {
      form.reset({
        id: qualification.id,
        code: qualification.code,
        name: qualification.name,
      });
    } else {
      form.reset(qualificationDefaultValues);
    }
  }, [qualification, form, open]);

  const createQualificationUseCase = qualificationContainer.createQualificationUseCase();
  const updateQualificationUseCase = qualificationContainer.updateQualificationUseCase();

  const mutation = useMutation({
    mutationFn: (data: QualificationValidationData) => {
      if (qualification) {
        return updateQualificationUseCase.execute({
          ...data,
          id: qualification.id,
          createdAt: qualification.createdAt,
          updatedAt: qualification.updatedAt,
        });
      }
      return createQualificationUseCase.execute({
        code: data.code,
        name: data.name,
      });
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.name);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<QualificationValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

