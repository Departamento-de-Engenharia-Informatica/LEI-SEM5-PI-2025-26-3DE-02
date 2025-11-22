import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateResourceUseCase } from './CreateResource';
import { GetAllResourcesUseCase } from './GetAllResources';
import { ChangeResourceStatusUseCase } from './ChangeResourceStatus';
import { IResourceRepository } from '@/domain/resource/repositories/IResourceRepository';
import { ResourceStatus } from '@/domain/resource/entities/Resource';

describe('Resource Use Cases (SUT = class - functional black-box)', () => {
    let mockRepository: IResourceRepository;

    beforeEach(() => {
        mockRepository = {
            create: vi.fn(),
            findAll: vi.fn(),
            findById: vi.fn(),
            update: vi.fn(),
            changeStatus: vi.fn(),
            delete: vi.fn(),
        };
    });

    describe('CreateResourceUseCase', () => {
        it('should call repository create with correct data', async () => {
            const useCase = new CreateResourceUseCase(mockRepository);
            const data = {
                code: 'C001',
                description: 'Crane 1',
                kind: 'Crane_Fixed' as const,
                setupTimeMinutes: 60,
                capacity: 100,
                location: 'Dock A'
            };
            const expectedResource = { id: 1, ...data, status: 'Active' as ResourceStatus };

            // @ts-ignore
            mockRepository.create.mockResolvedValue(expectedResource);

            const result = await useCase.execute(data);
            expect(mockRepository.create).toHaveBeenCalledWith(data);
            expect(result).toEqual(expectedResource);
        });
    });

    describe('GetAllResourcesUseCase', () => {
        it('should call repository findAll', async () => {
            const useCase = new GetAllResourcesUseCase(mockRepository);
            const expectedResources = [{ id: 1, name: 'Crane 1', status: 'Active' as ResourceStatus }];

            // @ts-ignore
            mockRepository.findAll.mockResolvedValue(expectedResources);

            const result = await useCase.execute();
            expect(mockRepository.findAll).toHaveBeenCalled();
            expect(result).toEqual(expectedResources);
        });
    });

    describe('ChangeResourceStatusUseCase', () => {
        it('should call repository changeStatus with correct id and status', async () => {
            const useCase = new ChangeResourceStatusUseCase(mockRepository);
            const id = 1;
            const status: ResourceStatus = 'UnderMaintenance';
            const expectedResource = { id, status };

            // @ts-ignore
            mockRepository.changeStatus.mockResolvedValue(expectedResource);

            const result = await useCase.execute(id, status);
            expect(mockRepository.changeStatus).toHaveBeenCalledWith(id, status);
            expect(result).toEqual(expectedResource);
        });

        it('should throw error if id is invalid', async () => {
            const useCase = new ChangeResourceStatusUseCase(mockRepository);
            await expect(useCase.execute(0, 'UnderMaintenance')).rejects.toThrow('Valid Resource ID is required');
        });

        it('should throw error if status is invalid', async () => {
            const useCase = new ChangeResourceStatusUseCase(mockRepository);
            // @ts-ignore
            await expect(useCase.execute(1, null)).rejects.toThrow('Valid Resource Status is required');
        });
    });
});
