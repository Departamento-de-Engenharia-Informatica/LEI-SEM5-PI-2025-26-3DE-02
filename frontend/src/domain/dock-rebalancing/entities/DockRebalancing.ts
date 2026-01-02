/**
 * Domain entities for Dock Rebalancing (US 4.3.3)
 */

export interface DockAllocation {
  dockId: number;
  dockName: string;
  vesselVisitIds: number[];
  totalContainers: number;
  utilizationPercentage: number;
}

export interface DockReassignment {
  vesselVisitId: number;
  originalDockId: number;
  newDockId: number;
  reason: string;
}

export interface PerformanceMetrics {
  totalExpectedDelay: number;
  averageUtilization: number;
  overloadedDocks: number;
  underutilizedDocks: number;
}

export interface RebalanceDockRequest {
  date: string; // YYYY-MM-DD format
}

export interface RebalanceDockResponse {
  originalAllocations: DockAllocation[];
  proposedAllocations: DockAllocation[];
  reassignments: DockReassignment[];
  originalMetrics: PerformanceMetrics;
  proposedMetrics: PerformanceMetrics;
  improvementPercentage: number;
  message?: string;
}

export interface ApplyRebalanceRequest {
  reassignments: DockReassignment[];
  reason: string;
}

