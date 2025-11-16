import { ScheduleRequest, ScheduleResponse } from '../entities/ScheduleTask';

/**
 * Repository interface for scheduling operations
 */
export interface ISchedulingRepository {
  /**
   * Calculate daily schedule for a specific date
   */
  calculateDailySchedule(request: ScheduleRequest): Promise<ScheduleResponse>;
}

