import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';
import {
  staffMemberValidationSchema,
  staffMemberDefaultValues,
  StaffMemberValidationData,
} from '@/domain/staff-member/validation/staffMemberValidation';
import { staffMemberContainer } from '@/infrastructure/staff-member/di/staffMemberContainer';
import { useEntityMutationHandlers } from '@/presentation/hooks/useEntityMutationHandlers';

interface UseStaffMemberFormProps {
  staffMember?: StaffMember | null;
  onSuccess?: () => void;
  open?: boolean;
}

export const useStaffMemberForm = ({
  staffMember,
  onSuccess,
  open,
}: UseStaffMemberFormProps) => {
  const form = useForm<StaffMemberValidationData>({
    resolver: zodResolver(staffMemberValidationSchema),
    defaultValues: staffMemberDefaultValues,
  });

  const { isSubmitting } = form.formState;
  const isEditing = !!staffMember;

  const { handleSuccess, handleError } = useEntityMutationHandlers({
    entityName: 'Staff Member',
    queryKey: ['staffMembers'],
    onSuccess: () => {
      form.reset(staffMemberDefaultValues);
      onSuccess?.();
    },
  });

  // Reset form when dialog opens/closes or staff member changes
  useEffect(() => {
    if (staffMember) {
      form.reset({
        id: staffMember.id,
        shortName: staffMember.shortName,
        email: staffMember.email,
        phone: staffMember.phone,
        qualifications: staffMember.qualifications || [],
        daysOfWeek: staffMember.daysOfWeek,
        startHour: staffMember.startHour,
        endHour: staffMember.endHour,
      });
    } else {
      form.reset(staffMemberDefaultValues);
    }
  }, [staffMember, form, open]);

  const createStaffMemberUseCase = staffMemberContainer.createStaffMemberUseCase();
  const updateStaffMemberUseCase = staffMemberContainer.updateStaffMemberUseCase();

  const mutation = useMutation({
    mutationFn: (data: StaffMemberValidationData) => {
      if (staffMember) {
        return updateStaffMemberUseCase.execute({
          ...data,
          id: staffMember.id,
          status: staffMember.status,
          createdAt: staffMember.createdAt,
          updatedAt: staffMember.updatedAt,
          qualifications: data.qualifications || [],
        });
      }
      return createStaffMemberUseCase.execute({
        id: data.id,
        shortName: data.shortName,
        email: data.email,
        phone: data.phone,
        qualifications: data.qualifications || [],
        daysOfWeek: data.daysOfWeek,
        startHour: data.startHour,
        endHour: data.endHour,
      });
    },
    onSuccess: async (_data, variables) => {
      await handleSuccess(isEditing ? 'updated' : 'created', variables.shortName);
    },
    onError: (error: any) => {
      handleError(error);
    },
  });

  const handleSubmit: SubmitHandler<StaffMemberValidationData> = (data) => {
    mutation.mutate(data);
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit),
    isSubmitting: mutation.isPending || isSubmitting,
    isEditing,
  };
};

