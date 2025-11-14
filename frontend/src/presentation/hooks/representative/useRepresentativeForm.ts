import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Representative } from '@/domain/representative/entities/Representative';
import {
  representativeValidationSchema,
  representativeDefaultValues,
  RepresentativeValidationData,
} from '@/domain/representative/validation/representativeValidation';
import { representativeContainer } from '@/infrastructure/representative/di/representativeContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseRepresentativeFormProps {
  representative?: Representative | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useRepresentativeForm = ({
  representative,
  onSuccess,
  open,
}: UseRepresentativeFormProps) => {
  const form = useForm<RepresentativeValidationData>({
    resolver: zodResolver(representativeValidationSchema),
    defaultValues: representativeDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!representative;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Representative',
    queryKey: ['representatives'],
    onSuccess: () => {
      form.reset(representativeDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or representative changes
  useEffect(() => {
    if (representative) {
      form.reset({
        citizenId: representative.citizenId,
        name: representative.name,
        nationality: representative.nationality,
        email: representative.email,
        phoneNumber: representative.phoneNumber,
        shippingAgentOrganizationId: representative.shippingAgentOrganizationId || '',
      });
    } else {
      form.reset(representativeDefaultValues);
    }
  }, [representative, form, open]);

  const createRepresentativeUseCase = representativeContainer.createRepresentativeUseCase();
  const updateRepresentativeUseCase = representativeContainer.updateRepresentativeUseCase();

  const mutation = useMutation({
    mutationFn: (data: RepresentativeValidationData) => {
      if (representative) {
        return updateRepresentativeUseCase.execute({
          ...data,
          status: representative.status,
          shippingAgentOrganization: representative.shippingAgentOrganization,
        });
      }
      return createRepresentativeUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.name);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<RepresentativeValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};


