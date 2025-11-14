import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Organization } from '@/domain/organization/entities/Organization';
import {
  organizationValidationSchema,
  organizationDefaultValues,
  OrganizationValidationData,
} from '@/domain/organization/validation/organizationValidation';
import { organizationContainer } from '@/infrastructure/organization/di/organizationContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseOrganizationFormProps {
  organization?: Organization | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useOrganizationForm = ({
  organization,
  onSuccess,
  open,
}: UseOrganizationFormProps) => {
  const form = useForm<OrganizationValidationData>({
    resolver: zodResolver(organizationValidationSchema),
    defaultValues: organizationDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!organization;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Organization',
    queryKey: ['organizations'],
    onSuccess: () => {
      form.reset(organizationDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or organization changes
  useEffect(() => {
    if (organization) {
      form.reset({
        id: organization.id,
        legalName: organization.legalName,
        alternativeName: organization.alternativeName,
        taxNumber: organization.taxNumber,
        street: organization.street,
        city: organization.city,
        country: organization.country,
        representativeId: organization.representativeId,
      });
    } else {
      form.reset(organizationDefaultValues);
    }
  }, [organization, form, open]);

  const createOrganizationUseCase = organizationContainer.createOrganizationUseCase();
  const updateOrganizationUseCase = organizationContainer.updateOrganizationUseCase();

  const mutation = useMutation({
    mutationFn: (data: OrganizationValidationData) => {
      if (organization) {
        return updateOrganizationUseCase.execute({
          ...data,
          representatives: organization.representatives,
        });
      }
      return createOrganizationUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.legalName);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<OrganizationValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

