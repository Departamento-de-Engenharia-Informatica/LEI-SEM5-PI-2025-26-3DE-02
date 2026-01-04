/**
 * Repository Tests - US 4.1.14: ComplementaryTaskCategoryApiRepository
 * SUT = API Repository (Infrastructure Layer)
 * 
 * Tests the REST API integration for CRUD operations
 */

import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import axios from 'axios';
import { ComplementaryTaskCategoryApiRepository } from './ComplementaryTaskCategoryApiRepository';
import {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryData,
    CategoryType
} from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';

// Mock axios
vi.mock('axios', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn()
    }
}));

// Mock environment config
vi.mock('@/config/environment', () => ({
    getOemApiBaseUrl: () => 'http://localhost:3001/api'
}));

// Test data - US 4.1.14 examples
const mockCategories: ComplementaryTaskCategory[] = [
    {
        id: 'cat-1',
        code: 'CTC001',
        name: 'Onboard Security Check',
        description: 'Comprehensive security inspection of the vessel',
        categoryType: 'SafetyAndSecurity',
        defaultDurationMinutes: 60,
        expectedImpact: 'typically 1h delay',
        isActive: true,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    },
    {
        id: 'cat-2',
        code: 'CTC002',
        name: 'Hull Repair',
        description: 'Repair and maintenance work on vessel hull',
        categoryType: 'Maintenance',
        defaultDurationMinutes: 480,
        expectedImpact: 'may require extended berth time',
        isActive: true,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    },
    {
        id: 'cat-3',
        code: 'CTC003',
        name: 'Deck Cleaning',
        description: 'Thorough cleaning of all deck areas',
        categoryType: 'CleaningAndHousekeeping',
        defaultDurationMinutes: 45,
        isActive: false,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    }
];

describe('ComplementaryTaskCategoryApiRepository - US 4.1.14', () => {
    let repository: ComplementaryTaskCategoryApiRepository;

    beforeEach(() => {
        vi.clearAllMocks();
        repository = new ComplementaryTaskCategoryApiRepository();
    });

    /**
     * GET /api/complementary-task-categories - List All (US 4.1.14 - View)
     */
    describe('getAll - US 4.1.14 View Categories', () => {
        it('should fetch all categories', async () => {
            (axios.get as Mock).mockResolvedValue({ data: mockCategories });

            const result = await repository.getAll();

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories'
            );
            expect(result).toEqual(mockCategories);
        });

        it('should throw error on API failure', async () => {
            (axios.get as Mock).mockRejectedValue(new Error('Network error'));

            await expect(repository.getAll()).rejects.toThrow('Network error');
        });
    });

    /**
     * GET /api/complementary-task-categories/:id - Get by ID
     */
    describe('getById - US 4.1.14 View Single Category', () => {
        it('should fetch category by ID', async () => {
            (axios.get as Mock).mockResolvedValue({ data: mockCategories[0] });

            const result = await repository.getById('cat-1');

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories/cat-1'
            );
            expect(result).toEqual(mockCategories[0]);
        });

        it('should throw error for non-existent ID', async () => {
            (axios.get as Mock).mockRejectedValue({ response: { status: 404 } });

            await expect(repository.getById('non-existent')).rejects.toBeDefined();
        });
    });

    /**
     * GET /api/complementary-task-categories/code/:code - Get by Code
     */
    describe('getByCode - US 4.1.14 Unique Code Lookup', () => {
        it('should fetch category by code', async () => {
            (axios.get as Mock).mockResolvedValue({ data: mockCategories[0] });

            const result = await repository.getByCode('CTC001');

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories/code/CTC001'
            );
            expect(result).toEqual(mockCategories[0]);
        });

        it('should throw error for non-existent code', async () => {
            (axios.get as Mock).mockRejectedValue({ response: { status: 404 } });

            await expect(repository.getByCode('CTC999')).rejects.toBeDefined();
        });
    });

    /**
     * GET /api/complementary-task-categories?filters - Query with Filters (US 4.1.14 - Search)
     */
    describe('query - US 4.1.14 Search and Filter', () => {
        it('should query without filters', async () => {
            (axios.get as Mock).mockResolvedValue({ data: mockCategories });

            const result = await repository.query({});

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories',
                { params: {} }
            );
            expect(result).toEqual(mockCategories);
        });

        it('should query with categoryType filter', async () => {
            const securityCategories = mockCategories.filter(c => c.categoryType === 'SafetyAndSecurity');
            (axios.get as Mock).mockResolvedValue({ data: securityCategories });

            await repository.query({ categoryType: 'SafetyAndSecurity' });

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories',
                { params: { categoryType: 'SafetyAndSecurity' } }
            );
        });

        it('should query with isActive filter', async () => {
            const activeCategories = mockCategories.filter(c => c.isActive);
            (axios.get as Mock).mockResolvedValue({ data: activeCategories });

            await repository.query({ isActive: true });

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories',
                { params: { isActive: true } }
            );
        });

        it('should query with search filter', async () => {
            (axios.get as Mock).mockResolvedValue({ data: [mockCategories[0]] });

            await repository.query({ search: 'Security' });

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories',
                { params: { search: 'Security' } }
            );
        });

        it('should query with multiple filters', async () => {
            (axios.get as Mock).mockResolvedValue({ data: [mockCategories[0]] });

            await repository.query({
                categoryType: 'SafetyAndSecurity',
                isActive: true,
                search: 'Security'
            });

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories',
                {
                    params: {
                        categoryType: 'SafetyAndSecurity',
                        isActive: true,
                        search: 'Security'
                    }
                }
            );
        });
    });

    /**
     * POST /api/complementary-task-categories - Create (US 4.1.14 - CRUD)
     */
    describe('create - US 4.1.14 Create Category', () => {
        const newCategoryData: CreateComplementaryTaskCategoryData = {
            code: 'CTC004',
            name: 'Customs Inspection',
            description: 'Official customs cargo inspection',
            categoryType: 'SafetyAndSecurity',
            defaultDurationMinutes: 120,
            expectedImpact: '2h delay for full inspection'
        };

        it('should create category with all fields', async () => {
            const createdCategory = {
                id: 'cat-4',
                ...newCategoryData,
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };
            (axios.post as Mock).mockResolvedValue({ data: createdCategory });

            const result = await repository.create(newCategoryData);

            expect(axios.post).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories',
                newCategoryData
            );
            expect(result.code).toBe('CTC004');
            expect(result.isActive).toBe(true);
        });

        it('should create category with minimal fields', async () => {
            const minimalData: CreateComplementaryTaskCategoryData = {
                code: 'CTC005',
                name: 'Waste Removal',
                description: 'Vessel waste disposal',
                categoryType: 'CleaningAndHousekeeping'
            };

            const createdCategory = {
                id: 'cat-5',
                ...minimalData,
                defaultDurationMinutes: null,
                expectedImpact: null,
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };
            (axios.post as Mock).mockResolvedValue({ data: createdCategory });

            const result = await repository.create(minimalData);

            expect(result.code).toBe('CTC005');
        });

        it('should handle validation errors (duplicate code)', async () => {
            (axios.post as Mock).mockRejectedValue({
                response: { status: 400, data: { error: 'Code already exists' } }
            });

            await expect(repository.create(newCategoryData)).rejects.toBeDefined();
        });

        it('should handle validation errors (invalid code format)', async () => {
            (axios.post as Mock).mockRejectedValue({
                response: { status: 400, data: { error: 'Code must follow pattern CTC followed by 3 digits' } }
            });

            await expect(repository.create({ ...newCategoryData, code: 'INVALID' })).rejects.toBeDefined();
        });
    });

    /**
     * PUT /api/complementary-task-categories/:id - Update (US 4.1.14 - CRUD)
     */
    describe('update - US 4.1.14 Update Category', () => {
        it('should update category name', async () => {
            const updatedCategory = { ...mockCategories[0], name: 'Updated Name' };
            (axios.put as Mock).mockResolvedValue({ data: updatedCategory });

            const result = await repository.update('cat-1', { name: 'Updated Name' });

            expect(axios.put).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories/cat-1',
                { name: 'Updated Name' }
            );
            expect(result.name).toBe('Updated Name');
        });

        it('should update category description', async () => {
            const updatedCategory = { ...mockCategories[0], description: 'Updated description' };
            (axios.put as Mock).mockResolvedValue({ data: updatedCategory });

            const result = await repository.update('cat-1', { description: 'Updated description' });

            expect(result.description).toBe('Updated description');
        });

        it('should update category type', async () => {
            const updatedCategory = { ...mockCategories[0], categoryType: 'Maintenance' as CategoryType };
            (axios.put as Mock).mockResolvedValue({ data: updatedCategory });

            const result = await repository.update('cat-1', { categoryType: 'Maintenance' });

            expect(result.categoryType).toBe('Maintenance');
        });

        it('should update default duration', async () => {
            const updatedCategory = { ...mockCategories[0], defaultDurationMinutes: 120 };
            (axios.put as Mock).mockResolvedValue({ data: updatedCategory });

            const result = await repository.update('cat-1', { defaultDurationMinutes: 120 });

            expect(result.defaultDurationMinutes).toBe(120);
        });

        it('should update expected impact', async () => {
            const updatedCategory = { ...mockCategories[0], expectedImpact: '2h delay' };
            (axios.put as Mock).mockResolvedValue({ data: updatedCategory });

            const result = await repository.update('cat-1', { expectedImpact: '2h delay' });

            expect(result.expectedImpact).toBe('2h delay');
        });

        it('should deactivate category', async () => {
            const updatedCategory = { ...mockCategories[0], isActive: false };
            (axios.put as Mock).mockResolvedValue({ data: updatedCategory });

            const result = await repository.update('cat-1', { isActive: false });

            expect(result.isActive).toBe(false);
        });

        it('should handle 404 error', async () => {
            (axios.put as Mock).mockRejectedValue({ response: { status: 404 } });

            await expect(repository.update('non-existent', { name: 'New Name' })).rejects.toBeDefined();
        });

        it('should handle validation errors', async () => {
            (axios.put as Mock).mockRejectedValue({
                response: { status: 400, data: { error: 'Name already exists' } }
            });

            await expect(repository.update('cat-1', { name: 'Existing Name' })).rejects.toBeDefined();
        });
    });

    /**
     * DELETE /api/complementary-task-categories/:id - Delete (US 4.1.14 - CRUD)
     */
    describe('delete - US 4.1.14 Delete Category', () => {
        it('should delete category', async () => {
            (axios.delete as Mock).mockResolvedValue({ status: 204 });

            await repository.delete('cat-1');

            expect(axios.delete).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories/cat-1'
            );
        });

        it('should handle 404 error', async () => {
            (axios.delete as Mock).mockRejectedValue({ response: { status: 404 } });

            await expect(repository.delete('non-existent')).rejects.toBeDefined();
        });
    });

    /**
     * GET /api/complementary-task-categories/next-code - Auto-generate Code
     */
    describe('getNextCode - US 4.1.14 Generate Unique Code', () => {
        it('should get next available code', async () => {
            (axios.get as Mock).mockResolvedValue({ data: { code: 'CTC004' } });

            const result = await repository.getNextCode();

            expect(axios.get).toHaveBeenCalledWith(
                'http://localhost:3001/api/complementary-task-categories/next-code'
            );
            expect(result).toBe('CTC004');
        });

        it('should return CTC001 when no categories exist', async () => {
            (axios.get as Mock).mockResolvedValue({ data: { code: 'CTC001' } });

            const result = await repository.getNextCode();

            expect(result).toBe('CTC001');
        });
    });

    /**
     * US 4.1.14 Examples - Full CRUD Flow
     */
    describe('US 4.1.14 Examples - Category Types', () => {
        it('should create Safety and Security category', async () => {
            const securityCategory: CreateComplementaryTaskCategoryData = {
                code: 'CTC001',
                name: 'Onboard Security Check',
                description: 'Comprehensive security inspection of the vessel',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60,
                expectedImpact: 'typically 1h delay'
            };

            (axios.post as Mock).mockResolvedValue({
                data: { id: 'new-1', ...securityCategory, isActive: true, createdAt: new Date(), updatedAt: new Date() }
            });

            const result = await repository.create(securityCategory);

            expect(result.categoryType).toBe('SafetyAndSecurity');
        });

        it('should create Maintenance category', async () => {
            const maintenanceCategory: CreateComplementaryTaskCategoryData = {
                code: 'CTC002',
                name: 'Hull Repair',
                description: 'Repair and maintenance work on vessel hull',
                categoryType: 'Maintenance',
                defaultDurationMinutes: 480,
                expectedImpact: 'may require extended berth time'
            };

            (axios.post as Mock).mockResolvedValue({
                data: { id: 'new-2', ...maintenanceCategory, isActive: true, createdAt: new Date(), updatedAt: new Date() }
            });

            const result = await repository.create(maintenanceCategory);

            expect(result.categoryType).toBe('Maintenance');
        });

        it('should create Cleaning and Housekeeping category', async () => {
            const cleaningCategory: CreateComplementaryTaskCategoryData = {
                code: 'CTC003',
                name: 'Deck Cleaning',
                description: 'Thorough cleaning of all deck areas',
                categoryType: 'CleaningAndHousekeeping',
                defaultDurationMinutes: 45
            };

            (axios.post as Mock).mockResolvedValue({
                data: { id: 'new-3', ...cleaningCategory, isActive: true, createdAt: new Date(), updatedAt: new Date() }
            });

            const result = await repository.create(cleaningCategory);

            expect(result.categoryType).toBe('CleaningAndHousekeeping');
        });
    });
});

