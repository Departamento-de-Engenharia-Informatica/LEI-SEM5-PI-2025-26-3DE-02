import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QualificationApiRepository } from '@/infrastructure/qualification/api/QualificationApiRepository';
import type { Qualification } from '@/domain/qualification/entities/Qualification';

// Mock the API module
vi.mock('@/infrastructure/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    },
}));

import api from '@/infrastructure/api';

describe('QualificationApiRepository', () => {
    let repository: QualificationApiRepository;

    beforeEach(() => {
        repository = new QualificationApiRepository();
        vi.clearAllMocks();
    });

    describe('findAll', () => {
        it('should fetch and map all qualifications', async () => {
            const mockResponseData = [
                {
                    id: { value: 'qual-1' },
                    code: 'CRANE-01',
                    name: 'Crane Operator',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z',
                },
                {
                    id: { value: 'qual-2' },
                    code: 'FORK-01',
                    name: 'Forklift Operator',
                    createdAt: '2024-01-02T00:00:00Z',
                    updatedAt: '2024-01-02T00:00:00Z',
                },
            ];

            vi.mocked(api.get).mockResolvedValue({ data: mockResponseData });

            const result = await repository.findAll();

            expect(api.get).toHaveBeenCalledWith('/Qualifications');
            expect(result).toEqual([
                {
                    id: 'qual-1',
                    code: 'CRANE-01',
                    name: 'Crane Operator',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z',
                },
                {
                    id: 'qual-2',
                    code: 'FORK-01',
                    name: 'Forklift Operator',
                    createdAt: '2024-01-02T00:00:00Z',
                    updatedAt: '2024-01-02T00:00:00Z',
                },
            ]);
        });

        it('should return empty array when no qualifications exist', async () => {
            vi.mocked(api.get).mockResolvedValue({ data: [] });

            const result = await repository.findAll();

            expect(result).toEqual([]);
        });

        it('should handle API errors', async () => {
            vi.mocked(api.get).mockRejectedValue(new Error('Network error'));

            await expect(repository.findAll()).rejects.toThrow('Network error');
        });
    });

    describe('findById', () => {
        it('should fetch and map a single qualification by id', async () => {
            const mockResponseData = {
                id: { value: 'qual-1' },
                code: 'CRANE-01',
                name: 'Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
            };

            vi.mocked(api.get).mockResolvedValue({ data: mockResponseData });

            const result = await repository.findById('qual-1');

            expect(api.get).toHaveBeenCalledWith('/Qualifications/qual-1');
            expect(result).toEqual({
                id: 'qual-1',
                code: 'CRANE-01',
                name: 'Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
            });
        });

        it('should handle not found errors', async () => {
            vi.mocked(api.get).mockRejectedValue(new Error('Not found'));

            await expect(repository.findById('nonexistent')).rejects.toThrow('Not found');
        });
    });

    describe('create', () => {
        it('should create a qualification and return the created entity', async () => {
            const newQualification = {
                code: 'CRANE-01',
                name: 'Crane Operator',
            };

            const mockResponseData = {
                id: { value: 'qual-new' },
                code: 'CRANE-01',
                name: 'Crane Operator',
                createdAt: '2024-01-03T00:00:00Z',
                updatedAt: '2024-01-03T00:00:00Z',
            };

            vi.mocked(api.post).mockResolvedValue({ data: mockResponseData });

            const result = await repository.create(newQualification);

            expect(api.post).toHaveBeenCalledWith('/Qualifications', {
                code: 'CRANE-01',
                name: 'Crane Operator',
            });
            expect(result).toEqual({
                id: 'qual-new',
                code: 'CRANE-01',
                name: 'Crane Operator',
                createdAt: '2024-01-03T00:00:00Z',
                updatedAt: '2024-01-03T00:00:00Z',
            });
        });

        it('should handle validation errors from API', async () => {
            const newQualification = {
                code: '',
                name: 'Invalid Qualification',
            };

            vi.mocked(api.post).mockRejectedValue(new Error('Validation failed'));

            await expect(repository.create(newQualification)).rejects.toThrow('Validation failed');
        });
    });

    describe('update', () => {
        it('should update a qualification and return the updated entity', async () => {
            const updatedQualification: Qualification = {
                id: 'qual-1',
                code: 'CRANE-02',
                name: 'Senior Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-04T00:00:00Z',
            };

            const mockResponseData = {
                id: { value: 'qual-1' },
                code: 'CRANE-02',
                name: 'Senior Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-04T00:00:00Z',
            };

            vi.mocked(api.put).mockResolvedValue({ data: mockResponseData });

            const result = await repository.update(updatedQualification);

            expect(api.put).toHaveBeenCalledWith('/Qualifications/qual-1', {
                id: 'qual-1',
                code: 'CRANE-02',
                name: 'Senior Crane Operator',
            });
            expect(result).toEqual({
                id: 'qual-1',
                code: 'CRANE-02',
                name: 'Senior Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-04T00:00:00Z',
            });
        });

        it('should throw error when updating qualification without id', async () => {
            const invalidQualification = {
                id: '',
                code: 'CRANE-01',
                name: 'Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
            };

            await expect(repository.update(invalidQualification)).rejects.toThrow(
                'Qualification ID is required for update'
            );
            expect(api.put).not.toHaveBeenCalled();
        });

        it('should handle update errors from API', async () => {
            const updatedQualification: Qualification = {
                id: 'qual-1',
                code: 'CRANE-02',
                name: 'Senior Crane Operator',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-04T00:00:00Z',
            };

            vi.mocked(api.put).mockRejectedValue(new Error('Update failed'));

            await expect(repository.update(updatedQualification)).rejects.toThrow('Update failed');
        });
    });

    describe('delete', () => {
        it('should delete a qualification by id', async () => {
            vi.mocked(api.delete).mockResolvedValue({ data: null });

            await repository.delete('qual-1');

            expect(api.delete).toHaveBeenCalledWith('/Qualifications/qual-1');
        });

        it('should handle delete errors from API', async () => {
            vi.mocked(api.delete).mockRejectedValue(new Error('Delete failed'));

            await expect(repository.delete('qual-1')).rejects.toThrow('Delete failed');
        });

        it('should handle deleting non-existent qualification', async () => {
            vi.mocked(api.delete).mockRejectedValue(new Error('Not found'));

            await expect(repository.delete('nonexistent')).rejects.toThrow('Not found');
        });
    });

    describe('DTO mapping', () => {
        it('should correctly map nested id object to flat id string', async () => {
            const mockResponseData = {
                id: { value: 'nested-id-123' },
                code: 'TEST-01',
                name: 'Test Qualification',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
            };

            vi.mocked(api.get).mockResolvedValue({ data: mockResponseData });

            const result = await repository.findById('nested-id-123');

            expect(result.id).toBe('nested-id-123');
            expect(typeof result.id).toBe('string');
        });

        it('should preserve all fields during mapping', async () => {
            const mockResponseData = {
                id: { value: 'qual-preserve' },
                code: 'PRESERVE-01',
                name: 'Preservation Test',
                createdAt: '2024-01-01T12:00:00Z',
                updatedAt: '2024-01-02T14:30:00Z',
            };

            vi.mocked(api.get).mockResolvedValue({ data: mockResponseData });

            const result = await repository.findById('qual-preserve');

            expect(result).toEqual({
                id: 'qual-preserve',
                code: 'PRESERVE-01',
                name: 'Preservation Test',
                createdAt: '2024-01-01T12:00:00Z',
                updatedAt: '2024-01-02T14:30:00Z',
            });
        });
    });
});
