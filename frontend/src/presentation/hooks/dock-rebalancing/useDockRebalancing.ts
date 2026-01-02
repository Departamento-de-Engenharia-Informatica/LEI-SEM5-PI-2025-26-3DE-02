import { useState } from 'react';
import type {
  RebalanceDockRequest,
  RebalanceDockResponse,
  ApplyRebalanceRequest,
} from '@/domain/dock-rebalancing/entities/DockRebalancing';
import { dockRebalancingContainer } from '@/infrastructure/dock-rebalancing/di/dockRebalancingContainer';

export const useDockRebalancing = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<RebalanceDockResponse | null>(null);

  const getProposal = async (request: RebalanceDockRequest) => {
    setLoading(true);
    setError(null);
    try {
      const result = await dockRebalancingContainer.getProposalUseCase.execute(request);
      setProposal(result);
      return result;
    } catch (err: any) {
      // Extract error message from ProblemDetails response (backend uses 'detail' field)
      const errorMessage = err?.response?.data?.detail || err?.response?.data?.message || err.message || 'Failed to get rebalancing proposal';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const applyRebalancing = async (request: ApplyRebalanceRequest) => {
    setLoading(true);
    setError(null);
    try {
      const result = await dockRebalancingContainer.applyRebalancingUseCase.execute(request);
      setProposal(null); // Clear proposal after applying
      return result;
    } catch (err: any) {
      // Extract error message from ProblemDetails response (backend uses 'detail' field)
      const errorMessage = err?.response?.data?.detail || err?.response?.data?.message || err.message || 'Failed to apply rebalancing';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearProposal = () => {
    setProposal(null);
    setError(null);
  };

  return {
    loading,
    error,
    proposal,
    getProposal,
    applyRebalancing,
    clearProposal,
  };
};

