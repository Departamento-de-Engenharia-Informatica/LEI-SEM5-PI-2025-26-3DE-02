import type { IDockRebalancingRepository } from '@/domain/dock-rebalancing/repositories/IDockRebalancingRepository';
import type {
  RebalanceDockRequest,
  RebalanceDockResponse,
  ApplyRebalanceRequest,
} from '@/domain/dock-rebalancing/entities/DockRebalancing';
import api from '@/infrastructure/api';

/**
 * API implementation of dock rebalancing repository
 */
export class DockRebalancingApiRepository implements IDockRebalancingRepository {
  private readonly basePath = '/vessel-visits/rebalance';

  async getRebalanceProposal(request: RebalanceDockRequest): Promise<RebalanceDockResponse> {
    const response = await api.post<RebalanceDockResponse>(
      `${this.basePath}/proposal`,
      request
    );

    return response.data;
  }

  async applyRebalancing(request: ApplyRebalanceRequest): Promise<any> {
    const response = await api.post(
      `${this.basePath}/apply`,
      request
    );

    return response.data;
  }
}

