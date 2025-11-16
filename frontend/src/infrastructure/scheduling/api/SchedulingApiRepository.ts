import { ISchedulingRepository } from '@/domain/scheduling/repositories/ISchedulingRepository';
import { ScheduleRequest, ScheduleResponse } from '@/domain/scheduling/entities/ScheduleTask';
import axios from 'axios';

/**
 * API implementation of the scheduling repository
 * Uses the SchedulingService microservice on port 5182
 */
export class SchedulingApiRepository implements ISchedulingRepository {
  private readonly baseUrl = 'http://localhost:5182';

  async calculateDailySchedule(request: ScheduleRequest): Promise<ScheduleResponse> {
    // Determine endpoint based on algorithm
    const endpoint = this.getEndpointForAlgorithm(request.algorithm || 'default');

    const response = await axios.post<ScheduleResponse>(
      `${this.baseUrl}${endpoint}`,
      { date: request.date }
    );

    // Convert string dates to Date objects
    const result = response.data.result.map(task => ({
      ...task,
      start: new Date(task.start),
      end: new Date(task.end),
    }));

    return {
      ...response.data,
      result,
    };
  }

  private getEndpointForAlgorithm(algorithm: string): string {
    switch (algorithm) {
      case 'optimal':
        return '/schedule/optimal';
      case 'heuristic':
        return '/schedule/heuristic';
      case 'default':
      default:
        return '/schedule';
    }
  }
}

