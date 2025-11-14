import { DockApiRepository } from '@/infrastructure/dock/api/DockApiRepository';
import { GetDockByIdUseCase } from '@/application/dock/use-cases/GetDockById';
import { GetAllDocksUseCase } from '@/application/dock/use-cases/GetAllDocks';
import { CreateDockUseCase } from '@/application/dock/use-cases/CreateDock';
import { UpdateDockUseCase } from '@/application/dock/use-cases/UpdateDock';

// Singleton instances
const dockRepository = new DockApiRepository();

// Use case factories
export const dockContainer = {
  getAllDocksUseCase: () => new GetAllDocksUseCase(dockRepository),
  createDockUseCase: () => new CreateDockUseCase(dockRepository),
  updateDockUseCase: () => new UpdateDockUseCase(dockRepository),
  getDockByIdUseCase: () => new GetDockByIdUseCase(dockRepository),
};

