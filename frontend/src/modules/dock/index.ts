export type {
  Dock,
  DockLocation,
  DockSpecifications,
} from '@/domain/dock/entities/Dock';
export type { IDockRepository } from '@/domain/dock/repositories/IDockRepository';
export {
  dockValidationSchema,
  dockDefaultValues,
} from '@/domain/dock/validation/dockValidation';
export type { DockValidationData } from '@/domain/dock/validation/dockValidation';

// Application Layer
export { GetAllDocksUseCase } from '@/application/dock/use-cases/GetAllDocks';
export { GetDockByIdUseCase } from '@/application/dock/use-cases/GetDockById';
export { CreateDockUseCase } from '@/application/dock/use-cases/CreateDock';
export { UpdateDockUseCase } from '@/application/dock/use-cases/UpdateDock';

// Infrastructure Layer
export { DockApiRepository } from '@/infrastructure/dock/api/DockApiRepository';
export { dockContainer } from '@/infrastructure/dock/di/dockContainer';

// Presentation Layer - Hooks
export { useDockList } from '@/presentation/hooks/dock/useDockList';
export { useDockForm } from '@/presentation/hooks/dock/useDockForm';

// Presentation Layer - Components
export { DockListHeader } from '@/presentation/components/dock/DockListHeader';
export { DockTable } from '@/presentation/components/dock/DockTable';
export { DockFormDialog } from '@/presentation/components/dock/DockFormDialog';
export { DockFormFields } from '@/presentation/components/dock/DockFormFields';
export { DockLoadingState } from '@/presentation/components/dock/DockLoadingState';
export { DockErrorState } from '@/presentation/components/dock/DockErrorState';

// Presentation Layer - Pages
export { DocksPage } from '@/presentation/pages/dock/DocksPage';

// Default export for the page
export { default } from '@/presentation/pages/dock/DocksPage';

