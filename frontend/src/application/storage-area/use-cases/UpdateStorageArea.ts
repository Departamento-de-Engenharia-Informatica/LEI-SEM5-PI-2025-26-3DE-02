import { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';

export class UpdateStorageAreaUseCase {
  constructor(private repository: IStorageAreaRepository) {}

  async execute(storageArea: StorageArea): Promise<StorageArea> {
    return await this.repository.update(storageArea);
  }
}
