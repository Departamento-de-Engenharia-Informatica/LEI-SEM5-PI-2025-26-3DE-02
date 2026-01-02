import type {
  RebalanceDockRequest,
  RebalanceDockResponse,
} from '@/domain/dock-rebalancing/entities/DockRebalancing';
import type { IDockRebalancingRepository } from '@/domain/dock-rebalancing/repositories/IDockRebalancingRepository';

export class GetDockRebalanceProposalUseCase {
  constructor(private repository: IDockRebalancingRepository) {}

  async execute(request: RebalanceDockRequest): Promise<RebalanceDockResponse> {
    // Validate date format
    if (!request.date || !request.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      throw new Error('Invalid date format. Use YYYY-MM-DD.');
    }

    return await this.repository.getRebalanceProposal(request);
  }
}

