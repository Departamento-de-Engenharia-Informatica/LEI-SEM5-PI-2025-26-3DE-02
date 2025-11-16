import { ISchedulingRepository } from '@/domain/scheduling/repositories/ISchedulingRepository';
import { ScheduleRequest, ScheduleResponse } from '@/domain/scheduling/entities/ScheduleTask';

/**
 * Use case for calculating daily schedule
 */
export class CalculateDailyScheduleUseCase {
  constructor(private repository: ISchedulingRepository) {}

  async execute(request: ScheduleRequest): Promise<ScheduleResponse> {
    return await this.repository.calculateDailySchedule(request);
  }
}