import { DockRebalancingApiRepository } from '../api/DockRebalancingApiRepository';
import { GetDockRebalanceProposalUseCase } from '@/application/dock-rebalancing/use-cases/GetDockRebalanceProposal';
import { ApplyDockRebalancingUseCase } from '@/application/dock-rebalancing/use-cases/ApplyDockRebalancing';

/**
 * Dependency injection container for dock rebalancing
 */
class DockRebalancingContainer {
  private _repository: DockRebalancingApiRepository | null = null;
  private _getProposalUseCase: GetDockRebalanceProposalUseCase | null = null;
  private _applyRebalancingUseCase: ApplyDockRebalancingUseCase | null = null;

  get repository(): DockRebalancingApiRepository {
    if (!this._repository) {
      this._repository = new DockRebalancingApiRepository();
    }
    return this._repository;
  }

  get getProposalUseCase(): GetDockRebalanceProposalUseCase {
    if (!this._getProposalUseCase) {
      this._getProposalUseCase = new GetDockRebalanceProposalUseCase(this.repository);
    }
    return this._getProposalUseCase;
  }

  get applyRebalancingUseCase(): ApplyDockRebalancingUseCase {
    if (!this._applyRebalancingUseCase) {
      this._applyRebalancingUseCase = new ApplyDockRebalancingUseCase(this.repository);
    }
    return this._applyRebalancingUseCase;
  }
}

export const dockRebalancingContainer = new DockRebalancingContainer();

