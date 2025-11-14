import { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';

export class CreateStorageAreaUseCase {
  constructor(private repository: IStorageAreaRepository) {}

  async execute(storageArea: Omit<StorageArea, 'id'>): Promise<StorageArea> {
    return await this.repository.create(storageArea as StorageArea);
  }
}

