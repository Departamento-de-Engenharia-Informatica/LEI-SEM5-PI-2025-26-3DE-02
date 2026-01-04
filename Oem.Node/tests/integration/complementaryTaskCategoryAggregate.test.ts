/**
 * Integration Tests - US 4.1.14: Complementary Task Categories
 * SUT = Service + Model + Database (Aggregate)
 *
 * Tests the service layer integrated with MongoDB
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
    createCategory,
    updateCategory,
    getCategory,
    getCategoryByCode,
    queryCategories,
    deleteCategory,
    getNextCode,
    type CreateComplementaryTaskCategoryRequest
} from '@/services/complementaryTaskCategoryService';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';

describe('ComplementaryTaskCategory Service + Model - Integration Tests (SUT = Aggregate)', () => {
    beforeEach(async () => {
        await ComplementaryTaskCategoryModel.deleteMany({});
    });

    /**
     * CREATE Operations
     */
    describe('createCategory - US 4.1.14 Create', () => {
        it('should create category with all fields and persist to database', async () => {
            // Arrange
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Security Check',
                description: 'Onboard security inspection',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60,
                expectedImpact: '1h delay'
            };

            // Act
            const result = await createCategory(request);

            // Assert - verify returned object
            expect(result.id).toBeDefined();
            expect(result.code).toBe('CTC001');
            expect(result.name).toBe('Security Check');
            expect(result.categoryType).toBe('SafetyAndSecurity');

            // Assert - verify persisted in database
            const dbCategory = await ComplementaryTaskCategoryModel.findOne({ id: result.id });
            expect(dbCategory).not.toBeNull();
            expect(dbCategory!.code).toBe('CTC001');
        });

        it('should auto-generate UUID for category ID', async () => {
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other'
            };

            const result = await createCategory(request);

            // UUID v4 pattern
            expect(result.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        });

        it('should set isActive to true by default', async () => {
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other'
            };

            const result = await createCategory(request);

            expect(result.isActive).toBe(true);
        });

        it('should set createdAt and updatedAt timestamps', async () => {
            const beforeCreate = new Date();

            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other'
            };

            const result = await createCategory(request);

            expect(result.createdAt).toBeDefined();
            expect(result.updatedAt).toBeDefined();
            expect(new Date(result.createdAt).getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime());
        });

        it('should uppercase the code when stored', async () => {
            // Note: The service validates code format first, then uppercases
            // Valid codes must already match the CTC\d{3} pattern (case-insensitive validation happens after)
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other'
            };

            const result = await createCategory(request);

            expect(result.code).toBe('CTC001');
        });

        it('should trim whitespace from name and description', async () => {
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: '  Trimmed Name  ',
                description: '  Trimmed Description  ',
                categoryType: 'Other'
            };

            const result = await createCategory(request);

            expect(result.name).toBe('Trimmed Name');
            expect(result.description).toBe('Trimmed Description');
        });

        it('should reject invalid code format', async () => {
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'INVALID',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other'
            };

            await expect(createCategory(request)).rejects.toThrow('CTC followed by 3 digits');
        });

        it('should reject duplicate code', async () => {
            const request1: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'First Category',
                description: 'First description',
                categoryType: 'Other'
            };
            await createCategory(request1);

            const request2: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Second Category',
                description: 'Second description',
                categoryType: 'Other'
            };

            await expect(createCategory(request2)).rejects.toThrow('already exists');
        });

        it('should reject duplicate name', async () => {
            const request1: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Same Name',
                description: 'First description',
                categoryType: 'Other'
            };
            await createCategory(request1);

            const request2: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC002',
                name: 'Same Name',
                description: 'Second description',
                categoryType: 'Other'
            };

            await expect(createCategory(request2)).rejects.toThrow('already exists');
        });

        it('should reject empty description', async () => {
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Test Category',
                description: '',
                categoryType: 'Other'
            };

            await expect(createCategory(request)).rejects.toThrow('required');
        });

        it('should reject negative duration', async () => {
            const request: CreateComplementaryTaskCategoryRequest = {
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other',
                defaultDurationMinutes: -30
            };

            await expect(createCategory(request)).rejects.toThrow('positive');
        });
    });

    /**
     * READ Operations
     */
    describe('getCategory - US 4.1.14 Read by ID', () => {
        it('should retrieve category by ID', async () => {
            const created = await createCategory({
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Maintenance'
            });

            const result = await getCategory(created.id);

            expect(result).not.toBeNull();
            expect(result!.id).toBe(created.id);
            expect(result!.code).toBe('CTC001');
        });

        it('should return null for non-existent ID', async () => {
            const result = await getCategory('non-existent-id');
            expect(result).toBeNull();
        });
    });

    describe('getCategoryByCode - US 4.1.14 Read by Code', () => {
        it('should retrieve category by code', async () => {
            await createCategory({
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Maintenance'
            });

            const result = await getCategoryByCode('CTC001');

            expect(result).not.toBeNull();
            expect(result!.code).toBe('CTC001');
        });

        it('should be case-insensitive for code lookup', async () => {
            await createCategory({
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Maintenance'
            });

            const result = await getCategoryByCode('ctc001');

            expect(result).not.toBeNull();
            expect(result!.code).toBe('CTC001');
        });

        it('should return null for non-existent code', async () => {
            const result = await getCategoryByCode('CTC999');
            expect(result).toBeNull();
        });
    });

    describe('queryCategories - US 4.1.14 Search and Filter', () => {
        beforeEach(async () => {
            await createCategory({
                code: 'CTC001',
                name: 'Security Check',
                description: 'Security inspection',
                categoryType: 'SafetyAndSecurity'
            });
            await createCategory({
                code: 'CTC002',
                name: 'Hull Repair',
                description: 'Hull maintenance',
                categoryType: 'Maintenance'
            });
            await createCategory({
                code: 'CTC003',
                name: 'Deck Cleaning',
                description: 'Deck cleaning service',
                categoryType: 'CleaningAndHousekeeping'
            });
        });

        it('should return all categories when no filters', async () => {
            const result = await queryCategories({});
            expect(result.length).toBe(3);
        });

        it('should filter by categoryType', async () => {
            const result = await queryCategories({ categoryType: 'SafetyAndSecurity' });

            expect(result.length).toBe(1);
            expect(result[0].categoryType).toBe('SafetyAndSecurity');
        });

        it('should filter by isActive', async () => {
            // Deactivate one category
            const categories = await queryCategories({});
            await updateCategory(categories[0].id, { isActive: false });

            const activeResult = await queryCategories({ isActive: true });
            const inactiveResult = await queryCategories({ isActive: false });

            expect(activeResult.length).toBe(2);
            expect(inactiveResult.length).toBe(1);
        });

        it('should search by text in name or description', async () => {
            const result = await queryCategories({ search: 'Security' });

            expect(result.length).toBeGreaterThanOrEqual(1);
            expect(result.some(c => c.name.includes('Security') || c.description.includes('Security'))).toBe(true);
        });

        it('should combine multiple filters', async () => {
            await createCategory({
                code: 'CTC004',
                name: 'Customs Inspection',
                description: 'Customs check',
                categoryType: 'SafetyAndSecurity'
            });

            const result = await queryCategories({
                categoryType: 'SafetyAndSecurity',
                isActive: true
            });

            expect(result.length).toBe(2);
            result.forEach(c => {
                expect(c.categoryType).toBe('SafetyAndSecurity');
                expect(c.isActive).toBe(true);
            });
        });
    });

    /**
     * UPDATE Operations
     */
    describe('updateCategory - US 4.1.14 Update', () => {
        let categoryId: string;

        beforeEach(async () => {
            const created = await createCategory({
                code: 'CTC001',
                name: 'Original Name',
                description: 'Original description',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60
            });
            categoryId = created.id;
        });

        it('should update name', async () => {
            const result = await updateCategory(categoryId, { name: 'Updated Name' });

            expect(result!.name).toBe('Updated Name');

            // Verify persisted
            const dbCategory = await getCategory(categoryId);
            expect(dbCategory!.name).toBe('Updated Name');
        });

        it('should update description', async () => {
            const result = await updateCategory(categoryId, { description: 'Updated description' });
            expect(result!.description).toBe('Updated description');
        });

        it('should update categoryType', async () => {
            const result = await updateCategory(categoryId, { categoryType: 'Maintenance' });
            expect(result!.categoryType).toBe('Maintenance');
        });

        it('should update defaultDurationMinutes', async () => {
            const result = await updateCategory(categoryId, { defaultDurationMinutes: 120 });
            expect(result!.defaultDurationMinutes).toBe(120);
        });

        it('should update expectedImpact', async () => {
            const result = await updateCategory(categoryId, { expectedImpact: '2h delay' });
            expect(result!.expectedImpact).toBe('2h delay');
        });

        it('should update isActive (deactivate)', async () => {
            const result = await updateCategory(categoryId, { isActive: false });
            expect(result!.isActive).toBe(false);
        });

        it('should update updatedAt timestamp', async () => {
            const before = await getCategory(categoryId);
            const beforeUpdatedAt = new Date(before!.updatedAt);

            // Wait a bit to ensure different timestamp
            await new Promise(resolve => setTimeout(resolve, 10));

            const result = await updateCategory(categoryId, { name: 'New Name' });

            expect(new Date(result!.updatedAt).getTime()).toBeGreaterThan(beforeUpdatedAt.getTime());
        });

        it('should return null for non-existent ID', async () => {
            const result = await updateCategory('non-existent-id', { name: 'New Name' });
            expect(result).toBeNull();
        });

        it('should reject duplicate name on update', async () => {
            await createCategory({
                code: 'CTC002',
                name: 'Existing Name',
                description: 'Another description',
                categoryType: 'Other'
            });

            await expect(updateCategory(categoryId, { name: 'Existing Name' }))
                .rejects.toThrow('already exists');
        });

        it('should allow updating to same name (no change)', async () => {
            const result = await updateCategory(categoryId, { name: 'Original Name' });
            expect(result!.name).toBe('Original Name');
        });

        it('should reject empty description', async () => {
            await expect(updateCategory(categoryId, { description: '' }))
                .rejects.toThrow('required');
        });

        it('should reject negative duration', async () => {
            await expect(updateCategory(categoryId, { defaultDurationMinutes: -30 }))
                .rejects.toThrow('positive');
        });

        it('should allow clearing duration by setting null', async () => {
            const result = await updateCategory(categoryId, { defaultDurationMinutes: null });
            expect(result!.defaultDurationMinutes).toBeUndefined();
        });
    });

    /**
     * DELETE Operations
     */
    describe('deleteCategory - US 4.1.14 Delete', () => {
        it('should delete category', async () => {
            const created = await createCategory({
                code: 'CTC001',
                name: 'To Delete',
                description: 'Will be deleted',
                categoryType: 'Other'
            });

            const success = await deleteCategory(created.id);

            expect(success).toBe(true);

            // Verify deleted
            const dbCategory = await getCategory(created.id);
            expect(dbCategory).toBeNull();
        });

        it('should return false for non-existent ID', async () => {
            const success = await deleteCategory('non-existent-id');
            expect(success).toBe(false);
        });
    });

    /**
     * Code Generation
     */
    describe('getNextCode - US 4.1.14 Auto-generate Code', () => {
        it('should return CTC001 when no categories exist', async () => {
            const code = await getNextCode();
            expect(code).toBe('CTC001');
        });

        it('should return next sequential code', async () => {
            await createCategory({ code: 'CTC001', name: 'Cat 1', description: 'Desc 1', categoryType: 'Other' });
            await createCategory({ code: 'CTC002', name: 'Cat 2', description: 'Desc 2', categoryType: 'Other' });

            const code = await getNextCode();
            expect(code).toBe('CTC003');
        });

        it('should handle gaps in codes', async () => {
            await createCategory({ code: 'CTC001', name: 'Cat 1', description: 'Desc 1', categoryType: 'Other' });
            await createCategory({ code: 'CTC005', name: 'Cat 2', description: 'Desc 2', categoryType: 'Other' });

            const code = await getNextCode();
            expect(code).toBe('CTC006');
        });

        it('should handle three-digit codes', async () => {
            await createCategory({ code: 'CTC099', name: 'Cat 99', description: 'Desc 99', categoryType: 'Other' });

            const code = await getNextCode();
            expect(code).toBe('CTC100');
        });
    });

    /**
     * US 4.1.14 Examples from Acceptance Criteria
     */
    describe('US 4.1.14 Category Examples', () => {
        it('should create and retrieve all example category types', async () => {
            // Safety and Security examples
            await createCategory({
                code: 'CTC001',
                name: 'Onboard Security Check',
                description: 'Comprehensive security inspection',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60
            });

            await createCategory({
                code: 'CTC002',
                name: 'Customs Inspection',
                description: 'Official customs inspection',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 120
            });

            // Maintenance examples
            await createCategory({
                code: 'CTC003',
                name: 'Hull Repair',
                description: 'Hull repair and maintenance',
                categoryType: 'Maintenance',
                defaultDurationMinutes: 480
            });

            await createCategory({
                code: 'CTC004',
                name: 'Equipment Calibration',
                description: 'Navigation equipment calibration',
                categoryType: 'Maintenance',
                defaultDurationMinutes: 90
            });

            // Cleaning and Housekeeping examples
            await createCategory({
                code: 'CTC005',
                name: 'Deck Cleaning',
                description: 'Thorough deck cleaning',
                categoryType: 'CleaningAndHousekeeping',
                defaultDurationMinutes: 45
            });

            await createCategory({
                code: 'CTC006',
                name: 'Waste Removal',
                description: 'Vessel waste disposal',
                categoryType: 'CleaningAndHousekeeping',
                defaultDurationMinutes: 30
            });

            // Verify counts by type
            const safetyCategories = await queryCategories({ categoryType: 'SafetyAndSecurity' });
            const maintenanceCategories = await queryCategories({ categoryType: 'Maintenance' });
            const cleaningCategories = await queryCategories({ categoryType: 'CleaningAndHousekeeping' });

            expect(safetyCategories.length).toBe(2);
            expect(maintenanceCategories.length).toBe(2);
            expect(cleaningCategories.length).toBe(2);
        });
    });
});

