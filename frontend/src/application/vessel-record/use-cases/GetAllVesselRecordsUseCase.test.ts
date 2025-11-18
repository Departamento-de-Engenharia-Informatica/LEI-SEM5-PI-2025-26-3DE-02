import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetAllVesselRecordsUseCase } from './GetAllVesselRecords';
import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

describe('GetAllVesselRecordsUseCase', () => {
  let mockRepository: IVesselRecordRepository;
  let useCase: GetAllVesselRecordsUseCase;

  const sampleRecords: VesselRecord[] = [
    {
      imoNumber: '123456',
      name: 'Ever Strong',
      vesselOwner: 'OwnerCo',
      vesselOperator: 'OperatorCo',
      length: 100,
      beam: 20,
      draft: 5,
      vesselTypeId: 1,
      vesselType: { id: 1, name: 'Container' },
    },
    {
      imoNumber: '654321',
      name: 'Ocean King',
      vesselOwner: 'Owner2',
      vesselOperator: 'Operator2',
      length: 80,
      beam: 18,
      draft: 4,
      vesselTypeId: 2,
      vesselType: { id: 2, name: 'Bulk' },
    },
  ];

  beforeEach(() => {
    mockRepository = {
      findAll: vi.fn(),
      findByImo: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    useCase = new GetAllVesselRecordsUseCase(mockRepository);
  });

  it('should call repository.findAll and return all vessel records', async () => {
    (mockRepository.findAll as any).mockResolvedValue(sampleRecords);

    const result = await useCase.execute();

    expect(mockRepository.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual(sampleRecords);
  });

  it('should propagate errors from the repository', async () => {
    (mockRepository.findAll as any).mockRejectedValue(new Error('DB Error'));

    await expect(useCase.execute()).rejects.toThrow('DB Error');

    expect(mockRepository.findAll).toHaveBeenCalledOnce();
  });
});
