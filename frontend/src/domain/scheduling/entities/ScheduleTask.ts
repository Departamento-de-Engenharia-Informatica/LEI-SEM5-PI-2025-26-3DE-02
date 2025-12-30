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
 * US 4.3.2: Added 'auto' for automatic algorithm selection
 */
export type SchedulingAlgorithm = 'auto' | 'heuristic' | 'optimal' | 'genetic';

/**
 * Represents the scheduling request
 */
export interface ScheduleRequest {
  date: string; // ISO date string (YYYY-MM-DD)
  algorithm?: SchedulingAlgorithm; // Algorithm to use
    multiCrane?:  boolean;  // ← ADD THIS IF NOT PRESENT
}

/**
 * Represents the scheduling response
 * US 4.3.2: Added selectedAlgorithm and selectionReason for traceability
 */
export interface ScheduleResponse {
  status: string;
  message: string;
  result: ScheduleTask[];
  mockData?: boolean;
  mockSources?: string[];
  /** The algorithm that was actually used (relevant when 'auto' was requested) */
  selectedAlgorithm?: string;
  /** Explanation of why this algorithm was selected (only present for 'auto') */
  selectionReason?: string;
}



