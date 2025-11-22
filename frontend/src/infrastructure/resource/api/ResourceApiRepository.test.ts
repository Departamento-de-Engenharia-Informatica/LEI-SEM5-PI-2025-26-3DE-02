import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ResourceApiRepository } from './ResourceApiRepository';
import api from '@/infrastructure/api';
import { ResourceStatus } from '@/domain/resource/entities/Resource';

// Mock api
vi.mock('@/infrastructure/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}));

describe('ResourceApiRepository', () => {
    let repository: ResourceApiRepository;

    beforeEach(() => {
        repository = new ResourceApiRepository();
        vi.clearAllMocks();
    });

    describe('findAll', () => {
        it('should call api.get with correct URL', async () => {
            const response = { data: [] };
            // @ts-ignore
            api.get.mockResolvedValue(response);

            const result = await repository.findAll();
            expect(api.get).toHaveBeenCalledWith('/resources');
            expect(result).toEqual(response.data);
        });
    });

    describe('findById', () => {
        it('should call api.get with correct URL', async () => {
            const id = 1;
            const response = { data: { id } };
            // @ts-ignore
            api.get.mockResolvedValue(response);

            const result = await repository.findById(id);
            expect(api.get).toHaveBeenCalledWith(`/resources/${id}`);
            expect(result).toEqual(response.data);
        });
    });

    describe('create', () => {
        it('should call api.post with correct URL and data', async () => {
            const data = {
                code: 'C001',
                description: 'Crane 1',
                kind: 'Crane_Fixed' as const,
                setupTimeMinutes: 60,
                capacity: 100,
                location: 'Dock A'
            };
            const response = { data: { id: 1, ...data } };
            // @ts-ignore
            api.post.mockResolvedValue(response);

            const result = await repository.create(data);
            expect(api.post).toHaveBeenCalledWith('/resources', data);
            expect(result).toEqual(response.data);
        });
    });

    describe('update', () => {
        it('should call api.put with correct URL and data', async () => {
            const id = 1;
            const data = {
                id,
                description: 'Crane 1 Updated',
                kind: 'Crane_Fixed' as const,
                setupTimeMinutes: 60
            };
            const response = { data: { ...data } };
            // @ts-ignore
            api.put.mockResolvedValue(response);

            const result = await repository.update(data);
            expect(api.put).toHaveBeenCalledWith(`/resources/${id}`, {
                description: 'Crane 1 Updated',
                kind: 'Crane_Fixed',
                setupTimeMinutes: 60
            });
            expect(result).toEqual(response.data);
        });

        it('should throw error if id is missing', async () => {
            const data = {
                description: 'Crane 1 Updated',
                kind: 'Crane_Fixed' as const,
                setupTimeMinutes: 60
            };
            // @ts-ignore
            await expect(repository.update(data)).rejects.toThrow('Resource ID is required for update');
        });
    });

    describe('delete', () => {
        it('should call api.delete with correct URL', async () => {
            const id = 1;
            // @ts-ignore
            api.delete.mockResolvedValue({});

            await repository.delete(id);
            expect(api.delete).toHaveBeenCalledWith(`/resources/${id}`);
        });
    });

    describe('changeStatus', () => {
        it('should call api.patch with correct URL and data', async () => {
            const id = 1;
            const status: ResourceStatus = 'UnderMaintenance';
            const response = { data: { id, status } };
            // @ts-ignore
            api.patch.mockResolvedValue(response);

            const result = await repository.changeStatus(id, status);
            expect(api.patch).toHaveBeenCalledWith(`/resources/${id}/status`, { status });
            expect(result).toEqual(response.data);
        });
    });
});
