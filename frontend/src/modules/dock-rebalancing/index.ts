/**
 * Dock Rebalancing Module - Public API
 * Export all public interfaces and components for US 4.3.3
 */

// Domain Layer
export type {
  DockAllocation,
  DockReassignment,
  PerformanceMetrics,
  RebalanceDockRequest,
  RebalanceDockResponse,
  ApplyRebalanceRequest,
} from '@/domain/dock-rebalancing/entities/DockRebalancing';

export type { IDockRebalancingRepository } from '@/domain/dock-rebalancing/repositories/IDockRebalancingRepository';

// Application Layer
export { GetDockRebalanceProposalUseCase } from '@/application/dock-rebalancing/use-cases/GetDockRebalanceProposal';
export { ApplyDockRebalancingUseCase } from '@/application/dock-rebalancing/use-cases/ApplyDockRebalancing';

// Infrastructure Layer
export { DockRebalancingApiRepository } from '@/infrastructure/dock-rebalancing/api/DockRebalancingApiRepository';
export { dockRebalancingContainer } from '@/infrastructure/dock-rebalancing/di/dockRebalancingContainer';

// Presentation Layer - Hooks
export { useDockRebalancing } from '@/presentation/hooks/dock-rebalancing/useDockRebalancing';

// Presentation Layer - Components
export { DockAllocationTable } from '@/presentation/components/dock-rebalancing/DockAllocationTable';
export { MetricsComparison } from '@/presentation/components/dock-rebalancing/MetricsComparison';
export { ReassignmentsList } from '@/presentation/components/dock-rebalancing/ReassignmentsList';

// Presentation Layer - Pages
export { DockRebalancingPage } from '@/presentation/pages/dock-rebalancing/DockRebalancingPage';

// Default export for the page
export { default } from '@/presentation/pages/dock-rebalancing/DockRebalancingPage';

