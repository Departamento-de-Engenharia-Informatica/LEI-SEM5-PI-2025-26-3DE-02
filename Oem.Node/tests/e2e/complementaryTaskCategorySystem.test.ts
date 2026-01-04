/**
 * E2E Tests - US 4.1.14: Manage Complementary Task Categories
 * SUT = System via HTTP
 *
 * As a Port Operations Supervisor, I want to manage the catalog of
 * Complementary Task Categories so that non-cargo-related activities are
 * consistently classified and can be properly recorded during vessel visits.
 *
 * Acceptance Criteria:
 * - CRUD operations for Complementary Task Categories must be available via the REST API.
 * - Each category must include a unique code (e.g., CTC001), a name, and a description.
 * - Categories may optionally define a default duration or expected impact.
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '@/app';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';

describe('Complementary Task Categories System - E2E Tests (SUT = System via HTTP)', () => {
    let app: Express;
    let createdCategoryId: string;

    beforeAll(() => {
        app = createApp();
    });

    beforeEach(async () => {
        // Clean up before each test
        await ComplementaryTaskCategoryModel.deleteMany({});
    });

    /**
     * CREATE Operations (US 4.1.14)
     */
    describe('POST /api/complementary-task-categories - Create Category', () => {
        it('should create a Safety & Security category with unique code', async () => {
            // Arrange
            const categoryData = {
                code: 'CTC001',
                name: 'Onboard Security Check',
                description: 'Routine security inspection of vessel',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60,
                expectedImpact: 'typically 1h delay'
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(201);

            // Assert
            expect(response.body).toMatchObject({
                code: 'CTC001',
                name: 'Onboard Security Check',
                description: 'Routine security inspection of vessel',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60,
                expectedImpact: 'typically 1h delay',
                isActive: true
            });
            expect(response.body.id).toBeDefined();
            createdCategoryId = response.body.id;
        });

        it('should create a Maintenance category', async () => {
            // Arrange
            const categoryData = {
                code: 'CTC002',
                name: 'Hull Repair',
                description: 'Repair work on vessel hull',
                categoryType: 'Maintenance',
                defaultDurationMinutes: 240
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(201);

            // Assert
            expect(response.body.categoryType).toBe('Maintenance');
            expect(response.body.defaultDurationMinutes).toBe(240);
        });

        it('should create a Cleaning & Housekeeping category', async () => {
            // Arrange
            const categoryData = {
                code: 'CTC003',
                name: 'Deck Cleaning',
                description: 'Cleaning of vessel deck area',
                categoryType: 'CleaningAndHousekeeping'
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(201);

            // Assert
            expect(response.body.categoryType).toBe('CleaningAndHousekeeping');
        });

        it('should create category without optional fields', async () => {
            // Arrange - minimal required fields only
            const categoryData = {
                code: 'CTC004',
                name: 'Equipment Calibration',
                description: 'Calibration of vessel equipment',
                categoryType: 'Maintenance'
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(201);

            // Assert - optional fields should be null
            expect(response.body.defaultDurationMinutes).toBeNull();
            expect(response.body.expectedImpact).toBeNull();
        });

        it('should reject duplicate code', async () => {
            // Arrange - create first category
            await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC001',
                    name: 'Security Check',
                    description: 'Security inspection',
                    categoryType: 'SafetyAndSecurity'
                })
                .expect(201);

            // Act - try to create with same code
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC001',
                    name: 'Different Name',
                    description: 'Different description',
                    categoryType: 'Maintenance'
                })
                .expect(400);

            // Assert
            expect(response.body.error).toContain('already exists');
        });

        it('should reject invalid code format', async () => {
            // Arrange - invalid code format
            const categoryData = {
                code: 'INVALID',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other'
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(400);

            // Assert
            expect(response.body.error).toContain('CTC followed by 3 digits');
        });

        it('should reject duplicate name', async () => {
            // Arrange - create first category
            await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC001',
                    name: 'Security Check',
                    description: 'Security inspection',
                    categoryType: 'SafetyAndSecurity'
                })
                .expect(201);

            // Act - try to create with same name
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC002',
                    name: 'Security Check',
                    description: 'Different description',
                    categoryType: 'SafetyAndSecurity'
                })
                .expect(400);

            // Assert
            expect(response.body.error).toContain('already exists');
        });

        it('should reject missing required fields', async () => {
            // Arrange - missing description
            const categoryData = {
                code: 'CTC001',
                name: 'Test Category',
                categoryType: 'Other'
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(400);

            // Assert
            expect(response.body.error).toContain('required');
        });

        it('should reject negative duration', async () => {
            // Arrange
            const categoryData = {
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other',
                defaultDurationMinutes: -30
            };

            // Act
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send(categoryData)
                .expect(400);

            // Assert
            expect(response.body.error).toContain('positive');
        });
    });

    /**
     * READ Operations (US 4.1.14)
     */
    describe('GET /api/complementary-task-categories - List Categories', () => {
        beforeEach(async () => {
            // Create test categories
            await ComplementaryTaskCategoryModel.create([
                {
                    id: 'cat-1',
                    code: 'CTC001',
                    name: 'Security Check',
                    description: 'Security inspection',
                    categoryType: 'SafetyAndSecurity',
                    defaultDurationMinutes: 60,
                    expectedImpact: '1h delay',
                    isActive: true
                },
                {
                    id: 'cat-2',
                    code: 'CTC002',
                    name: 'Hull Maintenance',
                    description: 'Hull repair work',
                    categoryType: 'Maintenance',
                    defaultDurationMinutes: 240,
                    isActive: true
                },
                {
                    id: 'cat-3',
                    code: 'CTC003',
                    name: 'Deck Cleaning',
                    description: 'Deck cleaning service',
                    categoryType: 'CleaningAndHousekeeping',
                    isActive: false
                },
                {
                    id: 'cat-4',
                    code: 'CTC004',
                    name: 'Customs Inspection',
                    description: 'Customs cargo inspection',
                    categoryType: 'SafetyAndSecurity',
                    defaultDurationMinutes: 120,
                    isActive: true
                }
            ]);
        });

        it('should list all categories', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .expect(200);

            // Assert
            expect(response.body.length).toBe(4);
        });

        it('should filter by category type', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .query({ categoryType: 'SafetyAndSecurity' })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((cat: any) => {
                expect(cat.categoryType).toBe('SafetyAndSecurity');
            });
        });

        it('should filter by active status', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .query({ isActive: 'true' })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(3);
            response.body.forEach((cat: any) => {
                expect(cat.isActive).toBe(true);
            });
        });

        it('should filter by inactive status', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .query({ isActive: 'false' })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(1);
            expect(response.body[0].name).toBe('Deck Cleaning');
        });

        it('should search by name', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .query({ search: 'Security' })
                .expect(200);

            // Assert
            expect(response.body.length).toBeGreaterThanOrEqual(1);
            expect(response.body.some((cat: any) => cat.name.includes('Security'))).toBe(true);
        });

        it('should search by code', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .query({ search: 'CTC002' })
                .expect(200);

            // Assert
            expect(response.body.length).toBeGreaterThanOrEqual(1);
            expect(response.body.some((cat: any) => cat.code === 'CTC002')).toBe(true);
        });

        it('should combine filters', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories')
                .query({ categoryType: 'SafetyAndSecurity', isActive: 'true' })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((cat: any) => {
                expect(cat.categoryType).toBe('SafetyAndSecurity');
                expect(cat.isActive).toBe(true);
            });
        });
    });

    describe('GET /api/complementary-task-categories/:id - Get Category by ID', () => {
        let categoryId: string;

        beforeEach(async () => {
            const cat = await ComplementaryTaskCategoryModel.create({
                id: 'test-cat-id',
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other',
                isActive: true
            });
            categoryId = cat.id;
        });

        it('should get category by ID', async () => {
            // Act
            const response = await request(app)
                .get(`/api/complementary-task-categories/${categoryId}`)
                .expect(200);

            // Assert
            expect(response.body.id).toBe(categoryId);
            expect(response.body.code).toBe('CTC001');
        });

        it('should return 404 for non-existent ID', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories/non-existent-id')
                .expect(404);

            // Assert
            expect(response.body.error).toContain('not found');
        });
    });

    describe('GET /api/complementary-task-categories/code/:code - Get Category by Code', () => {
        beforeEach(async () => {
            await ComplementaryTaskCategoryModel.create({
                id: 'test-cat-id',
                code: 'CTC001',
                name: 'Test Category',
                description: 'Test description',
                categoryType: 'Other',
                isActive: true
            });
        });

        it('should get category by code', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories/code/CTC001')
                .expect(200);

            // Assert
            expect(response.body.code).toBe('CTC001');
            expect(response.body.name).toBe('Test Category');
        });

        it('should return 404 for non-existent code', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories/code/CTC999')
                .expect(404);

            // Assert
            expect(response.body.error).toContain('not found');
        });
    });

    /**
     * UPDATE Operations (US 4.1.14)
     */
    describe('PUT /api/complementary-task-categories/:id - Update Category', () => {
        let categoryId: string;

        beforeEach(async () => {
            const cat = await ComplementaryTaskCategoryModel.create({
                id: 'update-test-id',
                code: 'CTC001',
                name: 'Original Name',
                description: 'Original description',
                categoryType: 'SafetyAndSecurity',
                defaultDurationMinutes: 60,
                isActive: true
            });
            categoryId = cat.id;
        });

        it('should update category name', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ name: 'Updated Name' })
                .expect(200);

            // Assert
            expect(response.body.name).toBe('Updated Name');
            expect(response.body.code).toBe('CTC001'); // Code unchanged
        });

        it('should update category description', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ description: 'Updated description' })
                .expect(200);

            // Assert
            expect(response.body.description).toBe('Updated description');
        });

        it('should update category type', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ categoryType: 'Maintenance' })
                .expect(200);

            // Assert
            expect(response.body.categoryType).toBe('Maintenance');
        });

        it('should update default duration', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ defaultDurationMinutes: 120 })
                .expect(200);

            // Assert
            expect(response.body.defaultDurationMinutes).toBe(120);
        });

        it('should update expected impact', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ expectedImpact: '2h delay expected' })
                .expect(200);

            // Assert
            expect(response.body.expectedImpact).toBe('2h delay expected');
        });

        it('should deactivate category', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ isActive: false })
                .expect(200);

            // Assert
            expect(response.body.isActive).toBe(false);
        });

        it('should update multiple fields at once', async () => {
            // Act
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({
                    name: 'Comprehensive Update',
                    description: 'New description',
                    defaultDurationMinutes: 180,
                    expectedImpact: '3h delay'
                })
                .expect(200);

            // Assert
            expect(response.body.name).toBe('Comprehensive Update');
            expect(response.body.description).toBe('New description');
            expect(response.body.defaultDurationMinutes).toBe(180);
            expect(response.body.expectedImpact).toBe('3h delay');
        });

        it('should return 404 for non-existent ID', async () => {
            // Act
            const response = await request(app)
                .put('/api/complementary-task-categories/non-existent-id')
                .send({ name: 'New Name' })
                .expect(404);

            // Assert
            expect(response.body.error).toContain('not found');
        });

        it('should reject duplicate name on update', async () => {
            // Arrange - create another category
            await ComplementaryTaskCategoryModel.create({
                id: 'another-cat-id',
                code: 'CTC002',
                name: 'Existing Name',
                description: 'Another description',
                categoryType: 'Other',
                isActive: true
            });

            // Act - try to update to existing name
            const response = await request(app)
                .put(`/api/complementary-task-categories/${categoryId}`)
                .send({ name: 'Existing Name' })
                .expect(400);

            // Assert
            expect(response.body.error).toContain('already exists');
        });
    });

    /**
     * DELETE Operations (US 4.1.14)
     */
    describe('DELETE /api/complementary-task-categories/:id - Delete Category', () => {
        let categoryId: string;

        beforeEach(async () => {
            const cat = await ComplementaryTaskCategoryModel.create({
                id: 'delete-test-id',
                code: 'CTC001',
                name: 'Category to Delete',
                description: 'Will be deleted',
                categoryType: 'Other',
                isActive: true
            });
            categoryId = cat.id;
        });

        it('should delete category', async () => {
            // Act
            await request(app)
                .delete(`/api/complementary-task-categories/${categoryId}`)
                .expect(204);

            // Assert - verify deletion
            const response = await request(app)
                .get(`/api/complementary-task-categories/${categoryId}`)
                .expect(404);
        });

        it('should return 404 for non-existent ID', async () => {
            // Act
            const response = await request(app)
                .delete('/api/complementary-task-categories/non-existent-id')
                .expect(404);

            // Assert
            expect(response.body.error).toContain('not found');
        });
    });

    /**
     * Next Code Generation (US 4.1.14)
     */
    describe('GET /api/complementary-task-categories/next-code - Generate Next Code', () => {
        it('should return CTC001 when no categories exist', async () => {
            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories/next-code')
                .expect(200);

            // Assert
            expect(response.body.code).toBe('CTC001');
        });

        it('should return next sequential code', async () => {
            // Arrange - create some categories
            await ComplementaryTaskCategoryModel.create([
                { id: '1', code: 'CTC001', name: 'Cat 1', description: 'Desc 1', categoryType: 'Other' },
                { id: '2', code: 'CTC002', name: 'Cat 2', description: 'Desc 2', categoryType: 'Other' },
                { id: '3', code: 'CTC005', name: 'Cat 3', description: 'Desc 3', categoryType: 'Other' }
            ]);

            // Act
            const response = await request(app)
                .get('/api/complementary-task-categories/next-code')
                .expect(200);

            // Assert - should return next after highest (CTC006)
            expect(response.body.code).toBe('CTC006');
        });
    });

    /**
     * Examples from US 4.1.14 Acceptance Criteria
     */
    describe('US 4.1.14 Examples - Category Types', () => {
        it('should create Safety and Security category: Onboard Security Check', async () => {
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC001',
                    name: 'Onboard Security Check',
                    description: 'Comprehensive security inspection of vessel',
                    categoryType: 'SafetyAndSecurity',
                    defaultDurationMinutes: 60,
                    expectedImpact: 'typically 1h delay'
                })
                .expect(201);

            expect(response.body.categoryType).toBe('SafetyAndSecurity');
        });

        it('should create Safety and Security category: Customs Inspection', async () => {
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC002',
                    name: 'Customs Inspection',
                    description: 'Official customs cargo and documentation inspection',
                    categoryType: 'SafetyAndSecurity',
                    defaultDurationMinutes: 120,
                    expectedImpact: '2h delay for full inspection'
                })
                .expect(201);

            expect(response.body.categoryType).toBe('SafetyAndSecurity');
        });

        it('should create Maintenance category: Hull Repair', async () => {
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC003',
                    name: 'Hull Repair',
                    description: 'Repair and maintenance work on vessel hull',
                    categoryType: 'Maintenance',
                    defaultDurationMinutes: 480,
                    expectedImpact: 'may require extended berth time'
                })
                .expect(201);

            expect(response.body.categoryType).toBe('Maintenance');
        });

        it('should create Maintenance category: Equipment Calibration', async () => {
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC004',
                    name: 'Equipment Calibration',
                    description: 'Calibration of navigation and safety equipment',
                    categoryType: 'Maintenance',
                    defaultDurationMinutes: 90
                })
                .expect(201);

            expect(response.body.categoryType).toBe('Maintenance');
        });

        it('should create Cleaning & Housekeeping category: Deck Cleaning', async () => {
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC005',
                    name: 'Deck Cleaning',
                    description: 'Thorough cleaning of all deck areas',
                    categoryType: 'CleaningAndHousekeeping',
                    defaultDurationMinutes: 45
                })
                .expect(201);

            expect(response.body.categoryType).toBe('CleaningAndHousekeeping');
        });

        it('should create Cleaning & Housekeeping category: Waste Removal', async () => {
            const response = await request(app)
                .post('/api/complementary-task-categories')
                .send({
                    code: 'CTC006',
                    name: 'Waste Removal',
                    description: 'Collection and disposal of vessel waste materials',
                    categoryType: 'CleaningAndHousekeeping',
                    defaultDurationMinutes: 30
                })
                .expect(201);

            expect(response.body.categoryType).toBe('CleaningAndHousekeeping');
        });
    });
});

