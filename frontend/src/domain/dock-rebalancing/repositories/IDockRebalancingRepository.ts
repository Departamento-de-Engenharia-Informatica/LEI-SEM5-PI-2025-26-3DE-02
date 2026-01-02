import type {
  RebalanceDockRequest,
  RebalanceDockResponse,
  ApplyRebalanceRequest,
} from '../entities/DockRebalancing';

export interface IDockRebalancingRepository {
  /**
   * Get dock rebalancing proposal for a specific date
   */
  getRebalanceProposal(request: RebalanceDockRequest): Promise<RebalanceDockResponse>;

  /**
   * Apply confirmed dock rebalancing reassignments
   */
  applyRebalancing(request: ApplyRebalanceRequest): Promise<any>;
}

