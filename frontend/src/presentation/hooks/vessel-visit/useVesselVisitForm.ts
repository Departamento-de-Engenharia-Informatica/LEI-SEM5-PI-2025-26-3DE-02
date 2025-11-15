import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import {
  vesselVisitValidationSchema,
  vesselVisitDefaultValues,
  VesselVisitValidationData,
} from '@/domain/vessel-visit/validation/vesselVisitValidation';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseVesselVisitFormProps {
  vesselVisit?: VesselVisit | null;
  onSuccess?: () => void;
  open?: boolean;
}

export function useVesselVisitForm({ vesselVisit, onSuccess, open }: UseVesselVisitFormProps) {
  const form = useForm<VesselVisitValidationData>({
    resolver: zodResolver(vesselVisitValidationSchema),
    defaultValues: vesselVisitDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!vesselVisit;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Vessel Visit',
    queryKey: ['vesselVisits'],
    onSuccess: () => {
      form.reset(vesselVisitDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or vessel visit changes
  useEffect(() => {
    if (vesselVisit) {
      form.reset({
        imoNumber: vesselVisit.imoNumber,
        estimatedArrival: vesselVisit.estimatedArrival,
        estimatedDeparture: vesselVisit.estimatedDeparture,
        shippingAgentRepresentativeId: vesselVisit.createdBy,
        crewMembers: vesselVisit.crewMembers || [],
        cargoManifests: vesselVisit.cargoManifests?.map(manifest => ({
          manifestType: manifest.manifestType,
          containers: manifest.containers || [],
        })) || [],
      });
    } else {
      form.reset(vesselVisitDefaultValues);
    }
  }, [vesselVisit, form, open]);

  const createVesselVisitUseCase = vesselVisitContainer.createVesselVisitUseCase();
  const updateVesselVisitUseCase = vesselVisitContainer.updateVesselVisitUseCase();

  const mutation = useMutation({
    mutationFn: (data: VesselVisitValidationData) => {
      if (vesselVisit && vesselVisit.id) {
        return updateVesselVisitUseCase.execute(
          vesselVisit.id,
          {
            estimatedArrival: data.estimatedArrival,
            estimatedDeparture: data.estimatedDeparture,
            crewMembers: data.crewMembers,
            cargoManifests: data.cargoManifests,
          },
          data.shippingAgentRepresentativeId
        );
      }
      return createVesselVisitUseCase.execute(data);
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.imoNumber);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<VesselVisitValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
}
