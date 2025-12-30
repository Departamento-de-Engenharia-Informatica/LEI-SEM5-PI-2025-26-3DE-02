import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schedulingContainer } from '@/infrastructure/scheduling/di/schedulingContainer';
import {
  schedulingValidationSchema,
  schedulingDefaultValues,
  type SchedulingValidationData,
} from '@/domain/scheduling/validation/schedulingValidation';
import { ScheduleResponse } from '@/domain/scheduling/entities/ScheduleTask';

/**
 * Hook for managing the scheduling form and calculation
 */
export function useScheduling() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [scheduleResult, setScheduleResult] = useState<ScheduleResponse | null>(null);

  const form = useForm<SchedulingValidationData>({
    resolver: zodResolver(schedulingValidationSchema) as any,
    defaultValues: schedulingDefaultValues,
  });

  const calculateSchedule = async (data: SchedulingValidationData) => {
    setIsLoading(true);
    setError(null);
    setScheduleResult(null);

    try {
      const result = await schedulingContainer.calculateDailyScheduleUseCase.execute({
        date: data.date,
        algorithm: data.algorithm,
        multiCrane: data.multiCrane,
      });
      setScheduleResult(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to calculate schedule');
      setError(error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetSchedule = () => {
    setScheduleResult(null);
    setError(null);
    form.reset(schedulingDefaultValues);
  };

  return {
    form,
    isLoading,
    error,
    scheduleResult,
    calculateSchedule,
    resetSchedule,
  };
}

