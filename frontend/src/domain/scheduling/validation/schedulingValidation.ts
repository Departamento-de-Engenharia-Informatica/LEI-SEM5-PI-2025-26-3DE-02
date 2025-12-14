import { z } from 'zod';

/**
 * Zod validation schema for scheduling request
 */
export const schedulingValidationSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
  algorithm: z.enum(['heuristic', 'optimal', 'genetic']).default('heuristic'),
});

/**
 * Type for scheduling validation data
 */
export type SchedulingValidationData = z.infer<typeof schedulingValidationSchema>;

/**
 * Default values for scheduling form
 */
export const schedulingDefaultValues: SchedulingValidationData = {
  date: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD format
  algorithm: 'heuristic',
};
/**
 * Represents a scheduled task for a vessel
 */
export interface ScheduleTask {
  vesselId: string;
  start: Date;
  end: Date;
  crane: string;
  staff: string[];
}

/**
 * Represents the scheduling request
 */
export interface ScheduleRequest {
  date: string; // ISO date string (YYYY-MM-DD)
}

/**
 * Represents the scheduling response
 */
export interface ScheduleResponse {
  status: string;
  message: string;
  result: ScheduleTask[];
}

