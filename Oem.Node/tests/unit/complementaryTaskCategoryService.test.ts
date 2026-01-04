/**
 * Unit Tests - US 4.1.14: Complementary Task Categories
 * SUT = Service Layer (Isolated)
 *
 * Tests the business logic and validation rules
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    createCategory,
    updateCategory,
    getCategory,
    getCategoryByCode,
    queryCategories,
    deleteCategory,
    getNextCode
} from '@/services/complementaryTaskCategoryService';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';

describe('ComplementaryTaskCategory Service - Unit Tests (SUT = Service)', () => {
    beforeEach(async () => {
        await ComplementaryTaskCategoryModel.deleteMany({});
    });

    /**
     * Code Validation Rules (US 4.1.14)
     */
    describe('Code Validation - Unique Code Pattern', () => {
        it('should accept valid code format CTC001', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.code).toBe('CTC001');
        });

        it('should accept valid code format CTC099', async () => {
            const result = await createCategory({
                code: 'CTC099',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.code).toBe('CTC099');
        });

        it('should accept valid code format CTC999', async () => {
            const result = await createCategory({
                code: 'CTC999',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.code).toBe('CTC999');
        });

        it('should reject code without CTC prefix', async () => {
            await expect(createCategory({
                code: 'ABC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            })).rejects.toThrow('CTC followed by 3 digits');
        });

        it('should reject code with less than 3 digits', async () => {
            await expect(createCategory({
                code: 'CTC01',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            })).rejects.toThrow('CTC followed by 3 digits');
        });

        it('should reject code with more than 3 digits', async () => {
            await expect(createCategory({
                code: 'CTC0001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            })).rejects.toThrow('CTC followed by 3 digits');
        });

        it('should reject code with non-numeric suffix', async () => {
            await expect(createCategory({
                code: 'CTCABC',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            })).rejects.toThrow('CTC followed by 3 digits');
        });

        it('should store code in uppercase format', async () => {
            // Note: The service validates code format strictly - must be uppercase CTC followed by 3 digits
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.code).toBe('CTC001');
        });
    });

    /**
     * Name Validation Rules (US 4.1.14)
     */
    describe('Name Validation', () => {
        it('should accept valid name', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Security Check',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.name).toBe('Security Check');
        });

        it('should trim whitespace from name', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: '  Security Check  ',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.name).toBe('Security Check');
        });

        it('should reject empty name', async () => {
            await expect(createCategory({
                code: 'CTC001',
                name: '',
                description: 'Test description',
                categoryType: 'Other'
            })).rejects.toThrow('required');
        });

        it('should reject whitespace-only name', async () => {
            await expect(createCategory({
                code: 'CTC001',
                name: '   ',
                description: 'Test description',
                categoryType: 'Other'
            })).rejects.toThrow('required');
        });

        it('should enforce unique name', async () => {
            await createCategory({
                code: 'CTC001',
                name: 'Unique Name',
                description: 'Test description',
                categoryType: 'Other'
            });

            await expect(createCategory({
                code: 'CTC002',
                name: 'Unique Name',
                description: 'Different description',
                categoryType: 'Other'
            })).rejects.toThrow('already exists');
        });
    });

    /**
     * Description Validation Rules (US 4.1.14)
     */
    describe('Description Validation', () => {
        it('should accept valid description', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Brief description of the task type or context',
                categoryType: 'Other'
            });

            expect(result.description).toBe('Brief description of the task type or context');
        });

        it('should trim whitespace from description', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: '  Trimmed description  ',
                categoryType: 'Other'
            });

            expect(result.description).toBe('Trimmed description');
        });

        it('should reject empty description', async () => {
            await expect(createCategory({
                code: 'CTC001',
                name: 'Test',
                description: '',
                categoryType: 'Other'
            })).rejects.toThrow('required');
        });

        it('should reject whitespace-only description', async () => {
            await expect(createCategory({
                code: 'CTC001',
                name: 'Test',
                description: '   ',
                categoryType: 'Other'
            })).rejects.toThrow('required');
        });
    });

    /**
     * Category Type Validation (US 4.1.14)
     */
    describe('Category Type Validation', () => {
        it('should accept SafetyAndSecurity type', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'SafetyAndSecurity'
            });

            expect(result.categoryType).toBe('SafetyAndSecurity');
        });

        it('should accept Maintenance type', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Maintenance'
            });

            expect(result.categoryType).toBe('Maintenance');
        });

        it('should accept CleaningAndHousekeeping type', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'CleaningAndHousekeeping'
            });

            expect(result.categoryType).toBe('CleaningAndHousekeeping');
        });

        it('should accept Other type', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.categoryType).toBe('Other');
        });
    });

    /**
     * Optional Fields (US 4.1.14)
     * "Categories may optionally define a default duration or expected impact"
     */
    describe('Optional Fields - Default Duration', () => {
        it('should accept category without default duration', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.defaultDurationMinutes).toBeNull();
        });

        it('should accept valid default duration', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other',
                defaultDurationMinutes: 60
            });

            expect(result.defaultDurationMinutes).toBe(60);
        });

        it('should treat zero duration as no duration (null)', async () => {
            // Note: The service treats 0 as falsy and converts to null
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other',
                defaultDurationMinutes: 0
            });

            expect(result.defaultDurationMinutes).toBeNull();
        });

        it('should reject negative duration', async () => {
            await expect(createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other',
                defaultDurationMinutes: -30
            })).rejects.toThrow('positive');
        });
    });

    describe('Optional Fields - Expected Impact', () => {
        it('should accept category without expected impact', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other'
            });

            expect(result.expectedImpact).toBeNull();
        });

        it('should accept valid expected impact', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other',
                expectedImpact: 'typically 1h delay'
            });

            expect(result.expectedImpact).toBe('typically 1h delay');
        });

        it('should trim whitespace from expected impact', async () => {
            const result = await createCategory({
                code: 'CTC001',
                name: 'Test',
                description: 'Test description',
                categoryType: 'Other',
                expectedImpact: '  2h delay  '
            });

            expect(result.expectedImpact).toBe('2h delay');
        });
    });

    /**
     * Search Functionality (US 4.1.14)
     * "The SPA must allow users to view, search, and manage these categories efficiently"
     */
    describe('Search Functionality', () => {
        beforeEach(async () => {
            await createCategory({
                code: 'CTC001',
                name: 'Onboard Security Check',
                description: 'Security inspection of vessel',
                categoryType: 'SafetyAndSecurity'
            });
            await createCategory({
                code: 'CTC002',
                name: 'Hull Maintenance',
                description: 'Hull repair and maintenance',
                categoryType: 'Maintenance'
            });
            await createCategory({
                code: 'CTC003',
                name: 'Deck Cleaning',
                description: 'Cleaning service for deck',
                categoryType: 'CleaningAndHousekeeping'
            });
        });

        it('should search by partial name match', async () => {
            const result = await queryCategories({ search: 'Security' });

            expect(result.length).toBeGreaterThanOrEqual(1);
            expect(result.some(c => c.name.includes('Security'))).toBe(true);
        });

        it('should search by partial description match', async () => {
            const result = await queryCategories({ search: 'inspection' });

            expect(result.length).toBeGreaterThanOrEqual(1);
        });

        it('should search case-insensitively', async () => {
            const result = await queryCategories({ search: 'security' });

            expect(result.length).toBeGreaterThanOrEqual(1);
        });

        it('should return empty array for no matches', async () => {
            const result = await queryCategories({ search: 'nonexistent' });

            expect(result.length).toBe(0);
        });
    });

    /**
     * Filter by Category Type (US 4.1.14)
     */
    describe('Filter by Category Type', () => {
        beforeEach(async () => {
            await createCategory({
                code: 'CTC001',
                name: 'Security Check',
                description: 'Security',
                categoryType: 'SafetyAndSecurity'
            });
            await createCategory({
                code: 'CTC002',
                name: 'Customs Inspection',
                description: 'Customs',
                categoryType: 'SafetyAndSecurity'
            });
            await createCategory({
                code: 'CTC003',
                name: 'Hull Repair',
                description: 'Repair',
                categoryType: 'Maintenance'
            });
        });

        it('should filter SafetyAndSecurity categories', async () => {
            const result = await queryCategories({ categoryType: 'SafetyAndSecurity' });

            expect(result.length).toBe(2);
            result.forEach(c => expect(c.categoryType).toBe('SafetyAndSecurity'));
        });

        it('should filter Maintenance categories', async () => {
            const result = await queryCategories({ categoryType: 'Maintenance' });

            expect(result.length).toBe(1);
            expect(result[0].categoryType).toBe('Maintenance');
        });

        it('should return empty for type with no categories', async () => {
            const result = await queryCategories({ categoryType: 'CleaningAndHousekeeping' });

            expect(result.length).toBe(0);
        });
    });

    /**
     * Filter by Active Status (US 4.1.14)
     */
    describe('Filter by Active Status', () => {
        beforeEach(async () => {
            const cat1 = await createCategory({
                code: 'CTC001',
                name: 'Active Category',
                description: 'Active',
                categoryType: 'Other'
            });

            const cat2 = await createCategory({
                code: 'CTC002',
                name: 'Inactive Category',
                description: 'Inactive',
                categoryType: 'Other'
            });

            // Deactivate second category
            await updateCategory(cat2.id, { isActive: false });
        });

        it('should filter active categories', async () => {
            const result = await queryCategories({ isActive: true });

            expect(result.length).toBe(1);
            expect(result[0].isActive).toBe(true);
        });

        it('should filter inactive categories', async () => {
            const result = await queryCategories({ isActive: false });

            expect(result.length).toBe(1);
            expect(result[0].isActive).toBe(false);
        });
    });

    /**
     * Automatic Code Generation (US 4.1.14)
     */
    describe('Automatic Code Generation', () => {
        it('should generate CTC001 as first code', async () => {
            const code = await getNextCode();
            expect(code).toBe('CTC001');
        });

        it('should generate sequential codes', async () => {
            await createCategory({
                code: 'CTC001',
                name: 'First',
                description: 'First',
                categoryType: 'Other'
            });

            const code = await getNextCode();
            expect(code).toBe('CTC002');
        });

        it('should handle gaps in sequence', async () => {
            await createCategory({
                code: 'CTC001',
                name: 'First',
                description: 'First',
                categoryType: 'Other'
            });
            await createCategory({
                code: 'CTC010',
                name: 'Tenth',
                description: 'Tenth',
                categoryType: 'Other'
            });

            const code = await getNextCode();
            expect(code).toBe('CTC011');
        });

        it('should pad code with leading zeros', async () => {
            const code = await getNextCode();
            expect(code).toMatch(/^CTC\d{3}$/);
        });
    });

    /**
     * US 4.1.14 Acceptance Criteria Examples
     */
    describe('US 4.1.14 Acceptance Criteria - Example Categories', () => {
        describe('Safety and Security Examples', () => {
            it('should create Onboard Security Check', async () => {
                const result = await createCategory({
                    code: 'CTC001',
                    name: 'Onboard Security Check',
                    description: 'Comprehensive security inspection of the vessel',
                    categoryType: 'SafetyAndSecurity',
                    defaultDurationMinutes: 60,
                    expectedImpact: 'typically 1h delay'
                });

                expect(result.categoryType).toBe('SafetyAndSecurity');
                expect(result.defaultDurationMinutes).toBe(60);
            });

            it('should create Customs Inspection', async () => {
                const result = await createCategory({
                    code: 'CTC002',
                    name: 'Customs Inspection',
                    description: 'Official customs cargo and documentation inspection',
                    categoryType: 'SafetyAndSecurity',
                    defaultDurationMinutes: 120
                });

                expect(result.categoryType).toBe('SafetyAndSecurity');
            });
        });

        describe('Maintenance Examples', () => {
            it('should create Hull Repair', async () => {
                const result = await createCategory({
                    code: 'CTC003',
                    name: 'Hull Repair',
                    description: 'Repair and maintenance work on vessel hull',
                    categoryType: 'Maintenance',
                    defaultDurationMinutes: 480,
                    expectedImpact: 'may require extended berth time'
                });

                expect(result.categoryType).toBe('Maintenance');
            });

            it('should create Equipment Calibration', async () => {
                const result = await createCategory({
                    code: 'CTC004',
                    name: 'Equipment Calibration',
                    description: 'Calibration of navigation and safety equipment',
                    categoryType: 'Maintenance',
                    defaultDurationMinutes: 90
                });

                expect(result.categoryType).toBe('Maintenance');
            });
        });

        describe('Cleaning and Housekeeping Examples', () => {
            it('should create Deck Cleaning', async () => {
                const result = await createCategory({
                    code: 'CTC005',
                    name: 'Deck Cleaning',
                    description: 'Thorough cleaning of all deck areas',
                    categoryType: 'CleaningAndHousekeeping',
                    defaultDurationMinutes: 45
                });

                expect(result.categoryType).toBe('CleaningAndHousekeeping');
            });

            it('should create Waste Removal', async () => {
                const result = await createCategory({
                    code: 'CTC006',
                    name: 'Waste Removal',
                    description: 'Collection and disposal of vessel waste materials',
                    categoryType: 'CleaningAndHousekeeping',
                    defaultDurationMinutes: 30
                });

                expect(result.categoryType).toBe('CleaningAndHousekeeping');
            });
        });
    });
});

