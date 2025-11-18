import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateVesselRecordUseCase } from './CreateVesselRecord';
import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

describe('CreateVesselRecordUseCase', () => {
  let mockRepository: IVesselRecordRepository;
  let useCase: CreateVesselRecordUseCase;

  const sampleRecord: VesselRecord = {
    imoNumber: '123456',
    name: 'Ever Strong',
    vesselOwner: 'OwnerCo',
    vesselOperator: 'OperatorCo',
    length: 100,
    beam: 20,
    draft: 5,
    vesselTypeId: 1,
    vesselType: { id: 1, name: 'Container' },
  };

  beforeEach(() => {
    mockRepository = {
      findAll: vi.fn(),
      findByImo: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    useCase = new CreateVesselRecordUseCase(mockRepository);
  });

  it('calls repository.create and returns the created record', async () => {
    const expectedResult = { ...sampleRecord };

    (mockRepository.create as any).mockResolvedValue(expectedResult);

    const result = await useCase.execute(sampleRecord);

    expect(mockRepository.create).toHaveBeenCalledOnce();
    expect(mockRepository.create).toHaveBeenCalledWith(sampleRecord);
    expect(result).toEqual(expectedResult);
  });

  it('propagates errors from the repository', async () => {
    (mockRepository.create as any).mockRejectedValue(new Error('DB Error'));

    await expect(useCase.execute(sampleRecord)).rejects.toThrow('DB Error');

    expect(mockRepository.create).toHaveBeenCalledOnce();
  });
});