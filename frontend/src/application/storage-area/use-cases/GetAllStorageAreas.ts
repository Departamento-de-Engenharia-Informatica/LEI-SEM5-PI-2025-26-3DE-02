import { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';

export class GetAllStorageAreasUseCase {
  constructor(private repository: IStorageAreaRepository) {}

  async execute(): Promise<StorageArea[]> {
    return await this.repository.findAll();
  }
}

