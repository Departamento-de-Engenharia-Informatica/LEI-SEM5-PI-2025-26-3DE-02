import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetStorageAreaByIdUseCase } from '../GetStorageAreaById';
import { CreateStorageAreaUseCase } from '../CreateStorageArea';
import { GetAllStorageAreasUseCase } from '../GetAllStorageAreas';
import { UpdateStorageAreaUseCase } from '../UpdateStorageArea';
import type { IStorageAreaRepository } from '@/domain/storage-area/repositories/IStorageAreaRepository';
import type { StorageArea } from '@/domain/storage-area/entities/StorageArea';

function createRepositoryMock(): IStorageAreaRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

describe('Storage area use cases (class-level black-box tests)', () => {
  let repository: IStorageAreaRepository;
  let storageArea: StorageArea;

  beforeEach(() => {
    repository = createRepositoryMock();
    storageArea = {
      id: 'storage-1',
      type: 'Yard',
      location: 'South Gate',
      maxCapacityTEU: 1000,
      currentOccupancyTEU: 250,
      servesAllDocks: true,
      associatedDocks: [1, 2],
      distanceToDock: { 1: 200, 2: 400 },
    };
  });

  it('fetches a storage area by id', async () => {
    vi.mocked(repository.findById).mockResolvedValue(storageArea);
    const sut = new GetStorageAreaByIdUseCase(repository);

    const result = await sut.execute('storage-1');

    expect(repository.findById).toHaveBeenCalledWith('storage-1');
    expect(result).toEqual(storageArea);
  });

  it('creates a new storage area forwarding the payload to the repository', async () => {
    const dto = {
      type: 'Warehouse' as const,
      location: 'North Wing',
      maxCapacityTEU: 500,
      currentOccupancyTEU: 0,
      servesAllDocks: false,
      associatedDocks: [3],
      distanceToDock: { 3: 150 },
    };
    vi.mocked(repository.create).mockResolvedValue({ ...dto, id: 'generated-id' });
    const sut = new CreateStorageAreaUseCase(repository);

    const result = await sut.execute(dto);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining(dto));
    expect(result.id).toBe('generated-id');
  });

  it('returns every storage area provided by the repository', async () => {
    vi.mocked(repository.findAll).mockResolvedValue([storageArea]);
    const sut = new GetAllStorageAreasUseCase(repository);

    const result = await sut.execute();

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(result).toHaveLength(1);
  });

  it('propagates error when repository fails to create', async () => {
    const dto = {
      type: 'Yard' as const,
      location: 'Error Zone',
      maxCapacityTEU: 100,
      currentOccupancyTEU: 0,
      servesAllDocks: false,
      associatedDocks: [],
      distanceToDock: {},
    };
    const error = new Error('Database error');
    vi.mocked(repository.create).mockRejectedValue(error);
    const sut = new CreateStorageAreaUseCase(repository);

    await expect(sut.execute(dto)).rejects.toThrow('Database error');
  });

  it('updates a storage area', async () => {
    const updatedStorageArea = { ...storageArea, maxCapacityTEU: 2000 };
    vi.mocked(repository.update).mockResolvedValue(updatedStorageArea);
    const sut = new UpdateStorageAreaUseCase(repository);

    const result = await sut.execute(updatedStorageArea);

    expect(repository.update).toHaveBeenCalledWith(updatedStorageArea);
    expect(result).toEqual(updatedStorageArea);
  });
});
