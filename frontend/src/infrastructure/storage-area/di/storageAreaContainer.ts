import { StorageAreaApiRepository } from '@/infrastructure/storage-area/api/StorageAreaApiRepository';
import { GetStorageAreaByIdUseCase } from '@/application/storage-area/use-cases/GetStorageAreaById';
import { GetAllStorageAreasUseCase } from '@/application/storage-area/use-cases/GetAllStorageAreas';
import { CreateStorageAreaUseCase } from '@/application/storage-area/use-cases/CreateStorageArea';
import { UpdateStorageAreaUseCase } from '@/application/storage-area/use-cases/UpdateStorageArea';

// Singleton instances
const storageAreaRepository = new StorageAreaApiRepository();

// Use case factories
export const storageAreaContainer = {
  getAllStorageAreasUseCase: () => new GetAllStorageAreasUseCase(storageAreaRepository),
  createStorageAreaUseCase: () => new CreateStorageAreaUseCase(storageAreaRepository),
  updateStorageAreaUseCase: () => new UpdateStorageAreaUseCase(storageAreaRepository),
  getStorageAreaByIdUseCase: () => new GetStorageAreaByIdUseCase(storageAreaRepository),
};

