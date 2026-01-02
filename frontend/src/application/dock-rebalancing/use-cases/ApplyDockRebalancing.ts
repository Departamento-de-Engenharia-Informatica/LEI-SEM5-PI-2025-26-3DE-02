import type {
  ApplyRebalanceRequest,
} from '@/domain/dock-rebalancing/entities/DockRebalancing';
import type { IDockRebalancingRepository } from '@/domain/dock-rebalancing/repositories/IDockRebalancingRepository';

export class ApplyDockRebalancingUseCase {
  constructor(private repository: IDockRebalancingRepository) {}

  async execute(request: ApplyRebalanceRequest): Promise<any> {
    // Validate reason
    if (!request.reason || request.reason.trim().length < 10) {
      throw new Error('Reason must be at least 10 characters long.');
    }

    // Validate reassignments
    if (!request.reassignments || request.reassignments.length === 0) {
      throw new Error('At least one reassignment is required.');
    }

    return await this.repository.applyRebalancing(request);
  }
}

