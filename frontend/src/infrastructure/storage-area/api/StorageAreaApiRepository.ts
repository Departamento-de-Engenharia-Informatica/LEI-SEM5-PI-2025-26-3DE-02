import api from "@/infrastructure/api";
import { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';

export class StorageAreaApiRepository implements IStorageAreaRepository {
  private readonly basePath = "/storage-areas";

  async findAll(): Promise<StorageArea[]> {
    const response = await api.get(this.basePath);
    return response.data;
  }

  async findById(id: string): Promise<StorageArea> {
    const response = await api.get(`${this.basePath}/${id}`);
    return response.data;
  }

  async create(storageArea: StorageArea): Promise<StorageArea> {
    const response = await api.post(this.basePath, storageArea);
    return response.data;
  }

  async update(storageArea: StorageArea): Promise<StorageArea> {
    if (!storageArea.id) throw new Error("Storage Area ID is required for update");
    const response = await api.put(`${this.basePath}/${storageArea.id}`, storageArea);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }
}

