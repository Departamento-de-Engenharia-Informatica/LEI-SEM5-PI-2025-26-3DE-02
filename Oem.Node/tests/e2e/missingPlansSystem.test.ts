/**
 * E2E Tests - US 4.1.5: Identify VVNs Without Operation Plans
 * SUT = System via HTTP (Express app + all layers)
 *
 * Tests the system's ability to:
 * - Identify VVNs without associated Operation Plans
 * - Display warning about existing plans before regeneration
 * - Regenerate Operation Plans with proper metadata
 * - Confirm overwrite of existing plans
 *
 * Acceptance Criteria (US 4.1.5):
 * - REST API endpoint returning VVNs without an associated Operation Plan
 * - SPA displays these VVNs in a "Missing Plans" section
 * - Operator can trigger regeneration of all Operation Plans for a day
 * - System records metadata (creation date, author, algorithm)
 * - Warning about overwriting existing plans when confirmed
 */

import { describe, it, expect, beforeAll, beforeEach, vi, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '@/app';
import { createOperationPlan } from '@/services/operationPlanService';
import { OperationPlanModel } from '@/models/OperationPlan';
import axios from 'axios';
import type { Express } from 'express';

// Mock axios for external API calls
vi.mock('axios');

describe('US 4.1.5 - Missing Plans System - E2E Tests (SUT = System via HTTP)', () => {
    let app: Express;
    const testDate = '2026-06-15';
    const nextDayDate = '2026-06-16';

    // Test VVNs data (simulating .NET backend response)
    const mockApprovedVvns = [
        {
            id: 'VVN-415-001',
            imoNumber: 'IMO1111111',
            status: 'Approved',
            vesselName: 'Test Vessel Alpha',
            eta: '2026-06-15T08:00:00Z',
            etd: '2026-06-15T18:00:00Z'
        },
        {
            id: 'VVN-415-002',
            imoNumber: 'IMO2222222',
            status: 'Approved',
            vesselName: 'Test Vessel Beta',
            eta: '2026-06-15T09:00:00Z',
            etd: '2026-06-15T20:00:00Z'
        },
        {
            id: 'VVN-415-003',
            imoNumber: 'IMO3333333',
            status: 'Approved',
            vesselName: 'Test Vessel Gamma',
            eta: '2026-06-15T10:00:00Z',
            etd: '2026-06-15T22:00:00Z'
        }
    ];

    beforeAll(() => {
        app = createApp();
    });

    beforeEach(async () => {
        // Clear operation plans before each test
        await OperationPlanModel.deleteMany({});

        // Reset mocks
        vi.clearAllMocks();

        // Default mock: Return VVNs from backend
        const mockAxiosInstance = {
            get: vi.fn().mockImplementation((url: string) => {
                if (url === '/vessel-visits') {
                    return Promise.resolve({ data: mockApprovedVvns });
                }
                return Promise.reject(new Error('Not found'));
            })
        };
        vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
    });

    afterEach(async () => {
        await OperationPlanModel.deleteMany({});
    });

    // =========================================================================
    // GET /api/operationplans/missing-plans - Identify VVNs without plans
    // =========================================================================
    describe('GET /api/operationplans/missing-plans - Identify VVNs without Operation Plans', () => {

        it('should return all VVNs as missing when no plans exist for the date', async () => {
            // Arrange - No operation plans exist

            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.date).toBe(testDate);
            expect(response.body.totalVvns).toBe(3);
            expect(response.body.vvnsWithPlan).toBe(0);
            expect(response.body.vvnsWithoutPlan).toBe(3);
            expect(response.body.missingPlans).toHaveLength(3);

            // Verify missing VVN details
            const missingIds = response.body.missingPlans.map((v: any) => v.id);
            expect(missingIds).toContain('VVN-415-001');
            expect(missingIds).toContain('VVN-415-002');
            expect(missingIds).toContain('VVN-415-003');
        });

        it('should return only VVNs without plans when some plans exist', async () => {
            // Arrange - Create plan for one VVN
            await createOperationPlan({
                vvnId: 'VVN-415-001',
                targetDate: testDate,
                algorithm: 'heuristic',
                tasks: [{
                    vvnId: 'VVN-415-001',
                    vesselId: 'IMO1111111',
                    sequenceNo: 1,
                    operationType: 'Loading',
                    location: 'Dock-A1',
                    startWindow: `${testDate}T08:00:00Z`,
                    endWindow: `${testDate}T12:00:00Z`,
                    resources: []
                }],
                createdByUserId: 'test-user',
                createdByName: 'Test User'
            });

            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.totalVvns).toBe(3);
            expect(response.body.vvnsWithPlan).toBe(1);
            expect(response.body.vvnsWithoutPlan).toBe(2);
            expect(response.body.missingPlans).toHaveLength(2);

            // VVN-415-001 should NOT be in missing list
            const missingIds = response.body.missingPlans.map((v: any) => v.id);
            expect(missingIds).not.toContain('VVN-415-001');
            expect(missingIds).toContain('VVN-415-002');
            expect(missingIds).toContain('VVN-415-003');
        });

        it('should return empty missing list when all VVNs have plans', async () => {
            // Arrange - Create plans for all VVNs
            for (const vvn of mockApprovedVvns) {
                await createOperationPlan({
                    vvnId: vvn.id,
                    targetDate: testDate,
                    algorithm: 'auto',
                    tasks: [{
                        vvnId: vvn.id,
                        vesselId: vvn.imoNumber,
                        sequenceNo: 1,
                        operationType: 'Loading',
                        location: 'Dock-A1',
                        startWindow: `${testDate}T08:00:00Z`,
                        endWindow: `${testDate}T12:00:00Z`,
                        resources: []
                    }],
                    createdByUserId: 'test-user',
                    createdByName: 'Test User'
                });
            }

            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.totalVvns).toBe(3);
            expect(response.body.vvnsWithPlan).toBe(3);
            expect(response.body.vvnsWithoutPlan).toBe(0);
            expect(response.body.missingPlans).toHaveLength(0);
        });

        it('should require date parameter', async () => {
            // Act - No date parameter
            const response = await request(app)
                .get('/api/operationplans/missing-plans');

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Date parameter is required');
        });

        it('should return VVN details in missing plans response', async () => {
            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert - Verify VVN details are returned
            expect(response.status).toBe(200);
            const firstMissing = response.body.missingPlans[0];
            expect(firstMissing.id).toBeDefined();
            expect(firstMissing.imoNumber).toBeDefined();
            expect(firstMissing.status).toBe('Approved');
            expect(firstMissing.hasOperationPlan).toBe(false);
        });

        it('should not include non-approved VVNs', async () => {
            // Arrange - Backend returns mix of approved and pending VVNs
            const mockMixedVvns = [
                ...mockApprovedVvns,
                {
                    id: 'VVN-415-PENDING',
                    imoNumber: 'IMO9999999',
                    status: 'Pending', // Not approved
                    vesselName: 'Pending Vessel',
                    eta: '2026-06-15T12:00:00Z',
                    etd: '2026-06-15T23:00:00Z'
                }
            ];

            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mockMixedVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert - Only approved VVNs should be counted
            expect(response.status).toBe(200);
            expect(response.body.totalVvns).toBe(3); // Only approved ones
        });
    });

    // =========================================================================
    // GET /api/operationplans/plan-count - Get count for warning display
    // =========================================================================
    describe('GET /api/operationplans/plan-count - Get existing plan count', () => {

        it('should return zero count when no plans exist', async () => {
            // Act
            const response = await request(app)
                .get('/api/operationplans/plan-count')
                .query({ date: testDate });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.date).toBe(testDate);
            expect(response.body.count).toBe(0);
        });

        it('should return correct count when plans exist', async () => {
            // Arrange - Create 2 plans (use different algorithms to avoid merging)
            await createOperationPlan({
                vvnId: 'VVN-COUNT-001',
                targetDate: testDate,
                algorithm: 'heuristic',
                tasks: [],
                createdByUserId: 'test-user-1',
                createdByName: 'Test User 1'
            });
            await createOperationPlan({
                vvnId: 'VVN-COUNT-002',
                targetDate: testDate,
                algorithm: 'genetic',
                tasks: [],
                createdByUserId: 'test-user-2',
                createdByName: 'Test User 2'
            });

            // Act
            const response = await request(app)
                .get('/api/operationplans/plan-count')
                .query({ date: testDate });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.count).toBe(2);
        });

        it('should require date parameter', async () => {
            // Act
            const response = await request(app)
                .get('/api/operationplans/plan-count');

            // Assert
            expect(response.status).toBe(400);
        });
    });

    // =========================================================================
    // POST /api/operationplans/regenerate - Regenerate plans with warning
    // =========================================================================
    describe('POST /api/operationplans/regenerate - Regenerate Operation Plans', () => {

        describe('Confirmation Check (confirmOverwrite = false)', () => {

            it('should return warning info when existing plans exist', async () => {
                // Arrange - Create existing plans (use different userIds to create separate plans)
                await createOperationPlan({
                    vvnId: 'VVN-REGEN-001',
                    targetDate: testDate,
                    algorithm: 'heuristic',
                    tasks: [],
                    createdByUserId: 'original-user-1',
                    createdByName: 'Original User 1'
                });
                await createOperationPlan({
                    vvnId: 'VVN-REGEN-002',
                    targetDate: testDate,
                    algorithm: 'genetic',
                    tasks: [],
                    createdByUserId: 'original-user-2',
                    createdByName: 'Original User 2'
                });

                // Act - Request without confirmation
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'regen-user')
                    .set('x-user-name', 'Regen User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'genetic',
                        confirmOverwrite: false
                    });

                // Assert - Should return confirmation info
                expect(response.status).toBe(200);
                expect(response.body.needsConfirmation).toBe(true);
                expect(response.body.existingPlanCount).toBe(2);
                expect(response.body.date).toBe(testDate);
                expect(response.body.message).toContain('2 existing operation plan');
                expect(response.body.message).toContain('overwritten');
            });

            it('should indicate no confirmation needed when no existing plans', async () => {
                // Act - Request without existing plans
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'regen-user')
                    .set('x-user-name', 'Regen User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'auto',
                        confirmOverwrite: false
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.needsConfirmation).toBe(false);
                expect(response.body.existingPlanCount).toBe(0);
                expect(response.body.message).toContain('No existing plans');
            });
        });

        describe('Regeneration Execution (confirmOverwrite = true)', () => {

            it('should delete existing plans and record metadata', async () => {
                // Arrange - Create existing plan
                await createOperationPlan({
                    vvnId: 'VVN-EXISTING',
                    targetDate: testDate,
                    algorithm: 'old-algorithm',
                    tasks: [],
                    createdByUserId: 'old-user',
                    createdByName: 'Old User'
                });

                // Verify plan exists
                const beforeCount = await OperationPlanModel.countDocuments({});
                expect(beforeCount).toBe(1);

                // Act - Regenerate with confirmation
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'regen-user-456')
                    .set('x-user-name', 'Regeneration User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'genetic',
                        confirmOverwrite: true
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.success).toBe(true);
                expect(response.body.overwrittenPlanCount).toBe(1);
                expect(response.body.regeneratedByUserId).toBe('regen-user-456');
                expect(response.body.regeneratedByName).toBe('Regeneration User');
                expect(response.body.algorithm).toBe('genetic');
                expect(response.body.regeneratedAt).toBeDefined();
            });

            it('should record regeneration metadata (creation date, author, algorithm)', async () => {
                // Arrange - Create existing plan
                await createOperationPlan({
                    vvnId: 'VVN-META-TEST',
                    targetDate: testDate,
                    algorithm: 'auto',
                    tasks: [],
                    createdByUserId: 'meta-user',
                    createdByName: 'Meta User'
                });

                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'new-author-789')
                    .set('x-user-name', 'New Author Name')
                    .send({
                        targetDate: testDate,
                        algorithm: 'heuristic',
                        confirmOverwrite: true
                    });

                // Assert - Verify metadata in response
                expect(response.status).toBe(200);
                expect(response.body.regeneratedAt).toBeDefined();
                expect(new Date(response.body.regeneratedAt)).toBeInstanceOf(Date);
                expect(response.body.regeneratedByUserId).toBe('new-author-789');
                expect(response.body.regeneratedByName).toBe('New Author Name');
                expect(response.body.algorithm).toBe('heuristic');
            });

            it('should use JWT token for user identification', async () => {
                // Arrange - Create fake JWT
                const payload = { sub: 'jwt-regen-user', name: 'JWT Regen User' };
                const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
                const fakeToken = `header.${base64Payload}.signature`;

                await createOperationPlan({
                    vvnId: 'VVN-JWT-REGEN',
                    targetDate: testDate,
                    algorithm: 'auto',
                    tasks: [],
                    createdByUserId: 'old-jwt-user',
                    createdByName: 'Old JWT User'
                });

                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('Authorization', `Bearer ${fakeToken}`)
                    .send({
                        targetDate: testDate,
                        algorithm: 'auto',
                        confirmOverwrite: true
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.regeneratedByUserId).toBe('jwt-regen-user');
                expect(response.body.regeneratedByName).toBe('JWT Regen User');
            });

            it('should require targetDate parameter', async () => {
                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'test-user')
                    .set('x-user-name', 'Test User')
                    .send({
                        algorithm: 'auto',
                        confirmOverwrite: true
                    });

                // Assert
                expect(response.status).toBe(400);
                expect(response.body.error).toContain('targetDate is required');
            });

            it('should return overwritten plan count in response', async () => {
                // Arrange - Create multiple existing plans (use different userIds to create separate plans)
                const algorithms = ['heuristic', 'genetic', 'auto'];
                for (let i = 1; i <= 3; i++) {
                    await createOperationPlan({
                        vvnId: `VVN-MULTI-${i}`,
                        targetDate: testDate,
                        algorithm: algorithms[i - 1],
                        tasks: [],
                        createdByUserId: `multi-user-${i}`,
                        createdByName: `Multi User ${i}`
                    });
                }

                // Verify plans exist
                const beforeCount = await OperationPlanModel.countDocuments({});
                expect(beforeCount).toBe(3);

                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'overwrite-user')
                    .set('x-user-name', 'Overwrite User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'genetic',
                        confirmOverwrite: true
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.overwrittenPlanCount).toBe(3);
            });

            it('should delete existing plans for the target date only', async () => {
                // Arrange - Create plans for different dates
                await createOperationPlan({
                    vvnId: 'VVN-DATE-TEST',
                    targetDate: testDate,
                    algorithm: 'auto',
                    tasks: [],
                    createdByUserId: 'test-user',
                    createdByName: 'Test User'
                });
                await createOperationPlan({
                    vvnId: 'VVN-OTHER-DATE',
                    targetDate: nextDayDate, // Different date
                    algorithm: 'auto',
                    tasks: [],
                    createdByUserId: 'test-user',
                    createdByName: 'Test User'
                });

                // Verify both exist
                const beforeCount = await OperationPlanModel.countDocuments({});
                expect(beforeCount).toBe(2);

                // Act - Regenerate only for testDate
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'date-test-user')
                    .set('x-user-name', 'Date Test User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'auto',
                        confirmOverwrite: true
                    });

                // Assert - Only testDate plan should be deleted
                expect(response.status).toBe(200);
                expect(response.body.overwrittenPlanCount).toBe(1);

                // Verify other date's plan still exists
                const afterCount = await OperationPlanModel.countDocuments({
                    targetDate: { $gte: new Date(nextDayDate) }
                });
                expect(afterCount).toBe(1);
            });
        });

        describe('Algorithm Selection', () => {

            it('should accept genetic algorithm', async () => {
                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'algo-user')
                    .set('x-user-name', 'Algo User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'genetic',
                        confirmOverwrite: true
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.algorithm).toBe('genetic');
            });

            it('should accept heuristic algorithm', async () => {
                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'algo-user')
                    .set('x-user-name', 'Algo User')
                    .send({
                        targetDate: testDate,
                        algorithm: 'heuristic',
                        confirmOverwrite: true
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.algorithm).toBe('heuristic');
            });

            it('should default to auto when algorithm not specified', async () => {
                // Act
                const response = await request(app)
                    .post('/api/operationplans/regenerate')
                    .set('x-user-id', 'algo-user')
                    .set('x-user-name', 'Algo User')
                    .send({
                        targetDate: testDate,
                        confirmOverwrite: true
                        // No algorithm specified
                    });

                // Assert
                expect(response.status).toBe(200);
                expect(response.body.algorithm).toBe('auto');
            });
        });
    });

    // =========================================================================
    // Integration Scenarios - Full Flow
    // =========================================================================
    describe('Integration Scenarios - Full Missing Plans Flow', () => {

        it('should support complete flow: identify missing → check confirmation → regenerate', async () => {
            // Step 1: Create some existing plans (not all VVNs covered)
            await createOperationPlan({
                vvnId: 'VVN-415-001',
                targetDate: testDate,
                algorithm: 'old',
                tasks: [{
                    vvnId: 'VVN-415-001',
                    vesselId: 'IMO1111111',
                    sequenceNo: 1,
                    operationType: 'Loading',
                    location: 'Dock-A1',
                    startWindow: `${testDate}T08:00:00Z`,
                    endWindow: `${testDate}T12:00:00Z`,
                    resources: []
                }],
                createdByUserId: 'original',
                createdByName: 'Original User'
            });

            // Step 2: Identify missing plans
            const missingResponse = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            expect(missingResponse.status).toBe(200);
            expect(missingResponse.body.vvnsWithoutPlan).toBe(2); // 2 VVNs still need plans

            // Step 3: Request regeneration without confirmation (get warning)
            const confirmationResponse = await request(app)
                .post('/api/operationplans/regenerate')
                .set('x-user-id', 'operator-123')
                .set('x-user-name', 'Operator Name')
                .send({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: false
                });

            expect(confirmationResponse.status).toBe(200);
            expect(confirmationResponse.body.needsConfirmation).toBe(true);
            expect(confirmationResponse.body.existingPlanCount).toBe(1);
            expect(confirmationResponse.body.message).toContain('overwritten');

            // Step 4: Confirm and regenerate
            const regenResponse = await request(app)
                .post('/api/operationplans/regenerate')
                .set('x-user-id', 'operator-123')
                .set('x-user-name', 'Operator Name')
                .send({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: true
                });

            expect(regenResponse.status).toBe(200);
            expect(regenResponse.body.success).toBe(true);
            expect(regenResponse.body.overwrittenPlanCount).toBe(1);
            expect(regenResponse.body.regeneratedByUserId).toBe('operator-123');
            expect(regenResponse.body.regeneratedByName).toBe('Operator Name');
        });

        it('should handle date with no VVNs gracefully', async () => {
            // Arrange - Mock empty VVN list
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: '2026-12-25' }); // Date with no VVNs

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.totalVvns).toBe(0);
            expect(response.body.vvnsWithoutPlan).toBe(0);
            expect(response.body.missingPlans).toHaveLength(0);
        });

        it('should handle backend API unavailability gracefully', async () => {
            // Arrange - Mock API failure
            const mockAxiosInstance = {
                get: vi.fn().mockRejectedValue(new Error('Backend API unavailable'))
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert - Should return empty result, not error
            expect(response.status).toBe(200);
            expect(response.body.totalVvns).toBe(0);
            expect(response.body.missingPlans).toHaveLength(0);
        });
    });

    // =========================================================================
    // Security & Authorization
    // =========================================================================
    describe('Security & Authorization', () => {

        it('should allow unauthenticated read of missing plans', async () => {
            // Act - No auth headers
            const response = await request(app)
                .get('/api/operationplans/missing-plans')
                .query({ date: testDate });

            // Assert - Read operations should work
            expect(response.status).toBe(200);
        });

        it('should track user in regeneration even with anonymous request', async () => {
            // Act - No user headers
            const response = await request(app)
                .post('/api/operationplans/regenerate')
                .send({
                    targetDate: testDate,
                    algorithm: 'auto',
                    confirmOverwrite: true
                });

            // Assert - Should use anonymous user
            expect(response.status).toBe(200);
            expect(response.body.regeneratedByUserId).toBeDefined();
        });
    });
});
