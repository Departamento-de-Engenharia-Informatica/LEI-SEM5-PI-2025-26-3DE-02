import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateVesselVisitUseCase } from './CreateVesselVisit';
import { GetAllVesselVisitsUseCase } from './GetAllVesselVisits';
import { SubmitVesselVisitUseCase } from './SubmitVesselVisit';
import { ApproveVesselVisitUseCase } from './ApproveVesselVisit';
import { IVesselVisitRepository } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';

describe('Vessel Visit Use Cases (SUT = class - functional black-box)', () => {
    let mockRepository: IVesselVisitRepository;

    beforeEach(() => {
        mockRepository = {
            create: vi.fn(),
            getAll: vi.fn(),
            getById: vi.fn(),
            update: vi.fn(),
            submit: vi.fn(),
            approve: vi.fn(),
            reject: vi.fn(),
            addCrewMembers: vi.fn(),
            addCargoManifest: vi.fn(),
            removeCargoManifest: vi.fn(),
            getDecisionLog: vi.fn(),
            getByImoNumber: vi.fn(),
            getByStatus: vi.fn(),
            getByTime: vi.fn(),
        };
    });

    describe('CreateVesselVisitUseCase', () => {
        it('should call repository create with correct data', async () => {
            const useCase = new CreateVesselVisitUseCase(mockRepository);
            const data = {
                imoNumber: '1234567',
                estimatedArrival: '2023-01-01',
                estimatedDeparture: '2023-01-02'
            };
            const expectedVisit = { id: 1, ...data, status: VesselVisitStatus.InProgress };

            // @ts-ignore
            mockRepository.create.mockResolvedValue(expectedVisit);

            const result = await useCase.execute(data);
            expect(mockRepository.create).toHaveBeenCalledWith(data);
            expect(result).toEqual(expectedVisit);
        });
    });

    describe('GetAllVesselVisitsUseCase', () => {
        it('should call repository getAll', async () => {
            const useCase = new GetAllVesselVisitsUseCase(mockRepository);
            const expectedVisits = [{ id: 1, status: VesselVisitStatus.InProgress }];

            // @ts-ignore
            mockRepository.getAll.mockResolvedValue(expectedVisits);

            const result = await useCase.execute();
            expect(mockRepository.getAll).toHaveBeenCalled();
            expect(result).toEqual(expectedVisits);
        });
    });

    describe('SubmitVesselVisitUseCase', () => {
        it('should call repository submit with correct id', async () => {
            const useCase = new SubmitVesselVisitUseCase(mockRepository);
            const id = 1;
            const expectedVisit = { id, status: VesselVisitStatus.Submitted };

            // @ts-ignore
            mockRepository.submit.mockResolvedValue(expectedVisit);

            const result = await useCase.execute(id);
            expect(mockRepository.submit).toHaveBeenCalledWith(id);
            expect(result).toEqual(expectedVisit);
        });
    });

    describe('ApproveVesselVisitUseCase', () => {
        it('should call repository approve with correct id and data', async () => {
            const useCase = new ApproveVesselVisitUseCase(mockRepository);
            const id = 1;
            const data = { dockId: 101 };
            const expectedVisit = { id, status: VesselVisitStatus.Approved };

            // @ts-ignore
            mockRepository.approve.mockResolvedValue(expectedVisit);

            const result = await useCase.execute(id, data);
            expect(mockRepository.approve).toHaveBeenCalledWith(id, data);
            expect(result).toEqual(expectedVisit);
        });
    });
});
