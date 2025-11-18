import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetVesselRecordByImoUseCase } from './GetVesselRecordByImo';
import { IVesselRecordRepository } from '@/domain/vessel-record/repositories/IVesselRecordRepository';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

describe('GetVesselRecordByImoUseCase', () => {
    let mockRepository: IVesselRecordRepository;
    let useCase: GetVesselRecordByImoUseCase;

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

        useCase = new GetVesselRecordByImoUseCase(mockRepository);
    });

    it('should throw if IMO number is empty', async () => {
        await expect(useCase.execute('')).rejects.toThrow(
            'Valid Vessel Record IMO Number is required'
        );

        await expect(useCase.execute('   ')).rejects.toThrow(
            'Valid Vessel Record IMO Number is required'
        );

        expect(mockRepository.findByImo).not.toHaveBeenCalled();
    });

    it('should call repository.findByImo with valid IMO number and return record', async () => {
        (mockRepository.findByImo as any).mockResolvedValue(sampleRecord);

        const result = await useCase.execute('123456');

        expect(mockRepository.findByImo).toHaveBeenCalledOnce();
        expect(mockRepository.findByImo).toHaveBeenCalledWith('123456');
        expect(result).toEqual(sampleRecord);
    });

    it('should propagate errors from the repository', async () => {
        (mockRepository.findByImo as any).mockRejectedValue(new Error('DB Error'));

        await expect(useCase.execute('123456')).rejects.toThrow('DB Error');

        expect(mockRepository.findByImo).toHaveBeenCalledOnce();
    });
});
