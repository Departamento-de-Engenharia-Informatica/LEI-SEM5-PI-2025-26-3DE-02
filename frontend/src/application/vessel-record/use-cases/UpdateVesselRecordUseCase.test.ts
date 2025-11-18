import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UpdateVesselRecordUseCase } from './UpdateVesselRecord';
import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

describe('UpdateVesselRecordUseCase', () => {
  let mockRepository: IVesselRecordRepository;
  let useCase: UpdateVesselRecordUseCase;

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

    useCase = new UpdateVesselRecordUseCase(mockRepository);
  });

  it('should throw if IMO number is missing', async () => {
    const invalidRecord = { ...sampleRecord, imoNumber: '' };

    await expect(useCase.execute(invalidRecord)).rejects.toThrow(
      'Vessel Record IMO Number is required for update'
    );

    expect(mockRepository.update).not.toHaveBeenCalled();
  });

  it('should call repository.update with valid vessel record and return updated record', async () => {
    (mockRepository.update as any).mockResolvedValue(sampleRecord);

    const result = await useCase.execute(sampleRecord);

    expect(mockRepository.update).toHaveBeenCalledOnce();
    expect(mockRepository.update).toHaveBeenCalledWith(sampleRecord);
    expect(result).toEqual(sampleRecord);
  });

  it('should propagate errors from the repository', async () => {
    (mockRepository.update as any).mockRejectedValue(new Error('DB Error'));

    await expect(useCase.execute(sampleRecord)).rejects.toThrow('DB Error');

    expect(mockRepository.update).toHaveBeenCalledOnce();
  });
});
