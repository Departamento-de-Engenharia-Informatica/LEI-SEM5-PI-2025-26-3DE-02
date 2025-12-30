import { ISchedulingRepository } from '@/domain/scheduling/repositories/ISchedulingRepository';
import { ScheduleRequest, ScheduleResponse } from '@/domain/scheduling/entities/ScheduleTask';
import axios from 'axios';
import { getTokenData } from '@/infrastructure/api';

/**
 * API implementation of the scheduling repository
 * Uses the SchedulingService microservice on port 5182
 */
export class SchedulingApiRepository implements ISchedulingRepository {
  private readonly baseUrl = 'http://localhost:5182';

  async calculateDailySchedule(request: ScheduleRequest): Promise<ScheduleResponse> {
    // Determine endpoint based on algorithm
    const endpoint = this.getEndpointForAlgorithm(request.algorithm || 'heuristic');

    // Try to obtain the current JWT (same helper used by other API modules)
    const tokenData = typeof window !== 'undefined' ? getTokenData() : null;

    const axiosConfig = tokenData?.accessToken
      ? { headers: { Authorization: `Bearer ${tokenData.accessToken}` } }
      : undefined;

    const response = await axios.post<ScheduleResponse>(
      `${this.baseUrl}${endpoint}`,
      { date: request.date, multiCrane: request.multiCrane || false },
      axiosConfig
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
    if (algorithm === 'optimal') return '/schedule/optimal';
    if (algorithm === 'genetic') return '/schedule/genetic';
    if (algorithm === 'auto') return '/schedule/auto';
    return '/schedule/heuristic';
  }
}

