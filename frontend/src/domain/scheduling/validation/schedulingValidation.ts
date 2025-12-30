import { z } from 'zod';

/**
 * Zod validation schema for scheduling request
 */
export const schedulingValidationSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
  algorithm: z.enum(['auto', 'heuristic', 'optimal', 'genetic']).default('auto'), 
    multiCrane: z.boolean().default(false),  // ← ADD THIS LINE

});

/**
 * Type for scheduling validation data
 */
export type SchedulingValidationData = z.infer<typeof schedulingValidationSchema>;

/**
 * Default values for scheduling form
 * US 4.3.2: 'auto' is now the default algorithm for automatic selection
 */
export const schedulingDefaultValues: SchedulingValidationData = {
  date: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD format
  algorithm: 'auto', 
    multiCrane: false,  // ← ADD THIS LINE
};

