/**
 * Operation Plan Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer
export {
    OperationPlanStatus,
    getPlanStartTime,
    getPlanEndTime,
    getPlanVessels,
    getPlanDocks,
} from '@/domain/operation-plan/entities/OperationPlan';
export type {
    OperationPlan,
    OperationTask,
    AssignedResource,
    OperationPlanQueryParams,
} from '@/domain/operation-plan/entities/OperationPlan';
export type { IOperationPlanRepository } from '@/domain/operation-plan/repositories/IOperationPlanRepository';

// Infrastructure Layer
export { OperationPlanApiRepository } from '@/infrastructure/operation-plan/api/OperationPlanApiRepository';
export { operationPlanContainer } from '@/infrastructure/operation-plan/di/operationPlanContainer';

// Presentation Layer - Hooks
export { useOperationPlanList } from '@/presentation/hooks/operation-plan/useOperationPlanList';
export type { SortField, SortOrder } from '@/presentation/hooks/operation-plan/useOperationPlanList';
export { useUpdateOperationPlan, useUpdateOperationTask } from '@/presentation/hooks/operation-plan/useOperationPlanMutations';

// Presentation Layer - Components
export { OperationPlanTable } from '@/presentation/components/operation-plan/OperationPlanTable';
export { OperationPlanDetailsDialog } from '@/presentation/components/operation-plan/OperationPlanDetailsDialog';
export { EditOperationTaskDialog } from '@/presentation/components/operation-plan/EditOperationTaskDialog';

// Presentation Layer - Pages
export { OperationPlansPage } from '@/presentation/pages/operation-plan/OperationPlansPage';

// Default export for the page
export { default } from '@/presentation/pages/operation-plan/OperationPlansPage';
