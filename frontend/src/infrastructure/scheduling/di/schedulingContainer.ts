import { CalculateDailyScheduleUseCase } from '@/application/scheduling/use-cases/CalculateDailySchedule';
import { SchedulingApiRepository } from '../api/SchedulingApiRepository';

/**
 * Dependency injection container for scheduling module
 */
class SchedulingContainer {
  private static instance: SchedulingContainer;

  private readonly repository = new SchedulingApiRepository();

  readonly calculateDailyScheduleUseCase = new CalculateDailyScheduleUseCase(this.repository);

  private constructor() {}

  static getInstance(): SchedulingContainer {
    if (!SchedulingContainer.instance) {
      SchedulingContainer.instance = new SchedulingContainer();
    }
    return SchedulingContainer.instance;
  }
}

export const schedulingContainer = SchedulingContainer.getInstance();
