import { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';

export class GetStorageAreaByIdUseCase {
  constructor(private repository: IStorageAreaRepository) {}

  async execute(id: string): Promise<StorageArea> {
    return await this.repository.findById(id);
  }
}

