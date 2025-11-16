/**
 * Scheduling Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export type {
  ScheduleTask,
  ScheduleRequest,
  ScheduleResponse,
  SchedulingAlgorithm,
} from '@/domain/scheduling/entities/ScheduleTask';
export type { ISchedulingRepository } from '@/domain/scheduling/repositories/ISchedulingRepository';
export {
  schedulingValidationSchema,
  schedulingDefaultValues,
} from '@/domain/scheduling/validation/schedulingValidation';
export type { SchedulingValidationData } from '@/domain/scheduling/validation/schedulingValidation';

// Application Layer
export { CalculateDailyScheduleUseCase } from '@/application/scheduling/use-cases/CalculateDailySchedule';

// Infrastructure Layer
export { SchedulingApiRepository } from '@/infrastructure/scheduling/api/SchedulingApiRepository';
export { schedulingContainer } from '@/infrastructure/scheduling/di/schedulingContainer';

// Presentation Layer - Hooks
export { useScheduling } from '@/presentation/hooks/scheduling/useScheduling';

// Presentation Layer - Components
export { SchedulingHeader } from '@/presentation/components/scheduling/SchedulingHeader';
export { SchedulingFormFields } from '@/presentation/components/scheduling/SchedulingFormFields';
export { SchedulingResultTable } from '@/presentation/components/scheduling/SchedulingResultTable';
export { SchedulingTimeline } from '@/presentation/components/scheduling/SchedulingTimeline';
export { SchedulingLoadingState } from '@/presentation/components/scheduling/SchedulingLoadingState';
export { SchedulingErrorState } from '@/presentation/components/scheduling/SchedulingErrorState';
export { SchedulingStatusFeedback } from '@/presentation/components/scheduling/SchedulingStatusFeedback';

// Presentation Layer - Pages
export { SchedulingPage } from '@/presentation/pages/scheduling/SchedulingPage';

// Default export for the page
export { default } from '@/presentation/pages/scheduling/SchedulingPage';



