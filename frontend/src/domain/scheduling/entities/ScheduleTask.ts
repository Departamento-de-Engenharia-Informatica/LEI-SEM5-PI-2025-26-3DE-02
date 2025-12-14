/**
 * Represents a scheduled task for a vessel
 */
export interface ScheduleTask {
  vesselId: string;
  start: Date;
  end: Date;
  dock: string;
  crane: string;
  staff: string[];
  storageArea: string;
}

/**
 * Scheduling algorithm types
 */
export type SchedulingAlgorithm = 'heuristic' | 'optimal' | 'genetic';

/**
 * Represents the scheduling request
 */
export interface ScheduleRequest {
  date: string; // ISO date string (YYYY-MM-DD)
  algorithm?: SchedulingAlgorithm; // Algorithm to use
}

/**
 * Represents the scheduling response
 */
export interface ScheduleResponse {
  status: string;
  message: string;
  result: ScheduleTask[];
  mockData?: boolean;
  mockSources?: string[];
}



