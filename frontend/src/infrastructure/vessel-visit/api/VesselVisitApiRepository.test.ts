import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VesselVisitApiRepository } from './VesselVisitApiRepository';
import api from '@/infrastructure/api';
import { VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';

// Mock api
vi.mock('@/infrastructure/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}));

describe('VesselVisitApiRepository', () => {
    let repository: VesselVisitApiRepository;

    beforeEach(() => {
        repository = new VesselVisitApiRepository();
        vi.clearAllMocks();
    });

    describe('getAll', () => {
        it('should call api.get with correct URL', async () => {
            const response = { data: [] };
            // @ts-ignore
            api.get.mockResolvedValue(response);

            const result = await repository.getAll();
            expect(api.get).toHaveBeenCalledWith('/vessel-visits');
            expect(result).toEqual(response.data);
        });
    });

    describe('getById', () => {
        it('should call api.get with correct URL', async () => {
            const id = 1;
            const response = { data: { id } };
            // @ts-ignore
            api.get.mockResolvedValue(response);

            const result = await repository.getById(id);
            expect(api.get).toHaveBeenCalledWith(`/vessel-visits/${id}`);
            expect(result).toEqual(response.data);
        });
    });

    describe('create', () => {
        it('should call api.post with correct URL and data', async () => {
            const data = {
                imoNumber: '1234567',
                estimatedArrival: '2023-01-01',
                estimatedDeparture: '2023-01-02'
            };
            const response = { data: { id: 1, ...data } };
            // @ts-ignore
            api.post.mockResolvedValue(response);

            const result = await repository.create(data);
            expect(api.post).toHaveBeenCalledWith('/vessel-visits', data);
            expect(result).toEqual(response.data);
        });
    });

    describe('update', () => {
        it('should call api.patch with correct URL and data', async () => {
            const id = 1;
            const data = { estimatedArrival: '2023-01-03' };
            const response = { data: { id, ...data } };
            // @ts-ignore
            api.patch.mockResolvedValue(response);

            const result = await repository.update(id, data);
            expect(api.patch).toHaveBeenCalledWith(`/vessel-visits/${id}`, data);
            expect(result).toEqual(response.data);
        });
    });

    describe('submit', () => {
        it('should call api.post with correct URL', async () => {
            const id = 1;
            const response = { data: { id, status: VesselVisitStatus.Submitted } };
            // @ts-ignore
            api.post.mockResolvedValue(response);

            const result = await repository.submit(id);
            expect(api.post).toHaveBeenCalledWith(`/vessel-visits/${id}/submit`);
            expect(result).toEqual(response.data);
        });
    });
});
