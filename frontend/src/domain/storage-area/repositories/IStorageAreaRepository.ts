import { StorageArea } from '../entities/StorageArea';

export interface IStorageAreaRepository {
    findAll(): Promise<StorageArea[]>;
    findById(id: string): Promise<StorageArea>;
    create(storageArea: StorageArea): Promise<StorageArea>;
    update(storageArea: StorageArea): Promise<StorageArea>;
    delete(id: string): Promise<void>;
}