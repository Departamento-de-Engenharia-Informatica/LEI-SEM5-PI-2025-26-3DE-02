import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Resource, ResourceKind } from '@/domain/resource/entities/Resource';
import {
  resourceValidationSchema,
  resourceDefaultValues,
  ResourceValidationData,
} from '@/domain/resource/validation/resourceValidation';
import { resourceContainer } from '@/infrastructure/resource/di/resourceContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseResourceFormProps {
  resource?: Resource | null;
  onSuccess?: () => void;
  open?: boolean;
}

// Parse operational capacity string from backend to individual fields
const parseOperationalCapacity = (capacity: string, kind: ResourceKind) => {
  if (!capacity) return {};

  try {
    switch (kind) {
      case 'Crane_Fixed':
      case 'Crane_Mobile': {
        const match = capacity.match(/(\d+)\s*containers?\/hour/i);
        if (match) {
          return { containersPerHour: parseInt(match[1], 10) };
        }
        break;
      }
      case 'Truck': {
        const tripMatch = capacity.match(/(\d+)\s*containers?\/trip/i);
        const speedMatch = capacity.match(/(\d+)\s*km\/h/i);

        const result: any = {};
        if (tripMatch) {
          result.containersPerTrip = parseInt(tripMatch[1], 10);
        }
        if (speedMatch) {
          result.averageSpeedKmPerHour = parseInt(speedMatch[1], 10);
        }

        if (Object.keys(result).length > 0) {
          return result;
        }
        break;
      }
      case 'Other':
      default:
        return { capacityDescription: capacity };
    }

    return { capacityDescription: capacity };
  } catch {
    return { capacityDescription: capacity };
  }
};

export const useResourceForm = ({
  resource,
  onSuccess,
  open,
}: UseResourceFormProps) => {
  const form = useForm<ResourceValidationData>({
    resolver: zodResolver(resourceValidationSchema) as any,
    defaultValues: resourceDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!resource;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Resource',
    queryKey: ['resources'],
    onSuccess: () => {
      form.reset(resourceDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or resource changes
  useEffect(() => {
    if (resource) {
      const capacityData = resource.operationalCapacity && resource.kind
        ? parseOperationalCapacity(resource.operationalCapacity, resource.kind)
        : {};

      form.reset({
        id: resource.id,
        code: resource.code,
        description: resource.description,
        kind: resource.kind,
        assignedArea: resource.assignedArea || '',
        setupTimeMinutes: resource.setupTimeMinutes,
        requiredQualificationCodes: resource.requiredQualificationCodes || [],
        containersPerHour: (capacityData as any).containersPerHour,
        containersPerTrip: (capacityData as any).containersPerTrip,
        averageSpeedKmPerHour: (capacityData as any).averageSpeedKmPerHour,
        capacityDescription: (capacityData as any).capacityDescription || '',
      });
    } else {
      form.reset(resourceDefaultValues);
    }
  }, [resource, form, open]);

  const createResourceUseCase = resourceContainer.createResourceUseCase();
  const updateResourceUseCase = resourceContainer.updateResourceUseCase();

  const mutation = useMutation({
    mutationFn: (data: ResourceValidationData) => {
      if (resource) {
        return updateResourceUseCase.execute({
          id: resource.id,
          description: data.description,
          kind: data.kind,
          assignedArea: data.assignedArea,
          setupTimeMinutes: data.setupTimeMinutes,
          requiredQualificationCodes: data.requiredQualificationCodes || [],
          containersPerHour: data.containersPerHour,
          containersPerTrip: data.containersPerTrip,
          averageSpeedKmPerHour: data.averageSpeedKmPerHour,
          capacityDescription: data.capacityDescription,
        });
      }
      return createResourceUseCase.execute({
        code: data.code,
        description: data.description,
        kind: data.kind,
        assignedArea: data.assignedArea,
        setupTimeMinutes: data.setupTimeMinutes,
        requiredQualificationCodes: data.requiredQualificationCodes || [],
        containersPerHour: data.containersPerHour,
        containersPerTrip: data.containersPerTrip,
        averageSpeedKmPerHour: data.averageSpeedKmPerHour,
        capacityDescription: data.capacityDescription,
      });
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.code);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<ResourceValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

