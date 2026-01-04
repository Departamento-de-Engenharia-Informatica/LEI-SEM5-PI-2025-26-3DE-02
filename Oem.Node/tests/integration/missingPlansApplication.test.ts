/**
 * Integration Tests - US 4.1.5: Missing Plans Application Layer
 * SUT = Controller + Service + Model (Application Layer)
 *
 * Tests the application layer's ability to:
 * - Identify VVNs without Operation Plans
 * - Count existing plans for overwrite warning
 * - Regenerate plans with metadata recording
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
    getVvnsWithoutOperationPlan,
    getOperationPlanCountForDate,
    regenerateOperationPlans,
    createOperationPlan
} from '@/services/operationPlanService';
import { OperationPlanModel } from '@/models/OperationPlan';
import axios from 'axios';

// Mock axios for external API calls
vi.mock('axios');

describe('US 4.1.5 - Missing Plans Application - Integration Tests (SUT = Service + Model)', () => {
    const testDate = '2026-07-20';

    // Mock VVN data from backend
    const mockVvns = [
        { id: 'VVN-INT-001', imoNumber: 'IMO5555555', status: 'Approved', vesselName: 'Vessel One' },
        { id: 'VVN-INT-002', imoNumber: 'IMO6666666', status: 'Approved', vesselName: 'Vessel Two' },
        { id: 'VVN-INT-003', imoNumber: 'IMO7777777', status: 'Approved', vesselName: 'Vessel Three' }
    ];

    beforeEach(async () => {
        await OperationPlanModel.deleteMany({});
        vi.clearAllMocks();

        // Default mock
        const mockAxiosInstance = {
            get: vi.fn().mockResolvedValue({ data: mockVvns })
        };
        vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
    });

    afterEach(async () => {
        await OperationPlanModel.deleteMany({});
    });

    // =========================================================================
    // getVvnsWithoutOperationPlan - Service Layer
    // =========================================================================
    describe('getVvnsWithoutOperationPlan - Identify Missing Plans', () => {

        it('should return all VVNs when no plans exist', async () => {
            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            expect(result.date).toBe(testDate);
            expect(result.totalVvns).toBe(3);
            expect(result.vvnsWithPlan).toBe(0);
            expect(result.vvnsWithoutPlan).toBe(3);
            expect(result.missingPlans).toHaveLength(3);
        });

        it('should exclude VVNs that have plans by vvnId', async () => {
            // Arrange
            await createOperationPlan({
                vvnId: 'VVN-INT-001',
                targetDate: testDate,
                algorithm: 'auto',
                tasks: [],
                createdByUserId: 'test',
                createdByName: 'Test'
            });

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            expect(result.vvnsWithPlan).toBe(1);
            expect(result.vvnsWithoutPlan).toBe(2);
            expect(result.missingPlans.map(v => v.id)).not.toContain('VVN-INT-001');
        });

        it('should exclude VVNs that have plans by IMO number in tasks', async () => {
            // Arrange - Plan with IMO matching VVN-INT-002
            await createOperationPlan({
                vvnId: 'DIFFERENT-VVN',
                targetDate: testDate,
                algorithm: 'auto',
                tasks: [{
                    vvnId: 'TASK-VVN',
                    vesselId: 'IMO6666666', // Matches VVN-INT-002 by IMO
                    sequenceNo: 1,
                    operationType: 'Loading',
                    location: 'Dock-A',
                    startWindow: `${testDate}T08:00:00Z`,
                    endWindow: `${testDate}T12:00:00Z`,
                    resources: []
                }],
                createdByUserId: 'test',
                createdByName: 'Test'
            });

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - VVN-INT-002 matched by IMO
            expect(result.vvnsWithPlan).toBe(1);
            expect(result.vvnsWithoutPlan).toBe(2);
            expect(result.missingPlans.map(v => v.id)).not.toContain('VVN-INT-002');
        });

        it('should filter only Approved VVNs', async () => {
            // Arrange - Mixed status VVNs
            const mixedVvns = [
                ...mockVvns,
                { id: 'VVN-PENDING', imoNumber: 'IMO8888888', status: 'Pending', vesselName: 'Pending Vessel' }
            ];
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mixedVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - Only 3 approved VVNs
            expect(result.totalVvns).toBe(3);
        });

        it('should return hasOperationPlan=false for missing VVNs', async () => {
            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            result.missingPlans.forEach(vvn => {
                expect(vvn.hasOperationPlan).toBe(false);
            });
        });

        it('should handle API error gracefully', async () => {
            // Arrange
            const mockAxiosInstance = {
                get: vi.fn().mockRejectedValue(new Error('API Error'))
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - Empty result, not error
            expect(result.totalVvns).toBe(0);
            expect(result.missingPlans).toHaveLength(0);
        });
    });

    // =========================================================================
    // getOperationPlanCountForDate - For Warning Display
    // =========================================================================
    describe('getOperationPlanCountForDate - Count for Warning', () => {

        it('should return 0 when no plans exist', async () => {
            // Act
            const count = await getOperationPlanCountForDate(testDate);

            // Assert
            expect(count).toBe(0);
        });

        it('should return correct count of existing plans', async () => {
            // Arrange (use different userIds to create separate plans)
            await createOperationPlan({
                vvnId: 'VVN-COUNT-1',
                targetDate: testDate,
                algorithm: 'heuristic',
                tasks: [],
                createdByUserId: 'test-1',
                createdByName: 'Test 1'
            });
            await createOperationPlan({
                vvnId: 'VVN-COUNT-2',
                targetDate: testDate,
                algorithm: 'genetic',
                tasks: [],
                createdByUserId: 'test-2',
                createdByName: 'Test 2'
            });

            // Act
            const count = await getOperationPlanCountForDate(testDate);

            // Assert
            expect(count).toBe(2);
        });

        it('should only count plans for the specified date', async () => {
            // Arrange - Plans on different dates
            await createOperationPlan({
                vvnId: 'VVN-DATE-1',
                targetDate: testDate,
                algorithm: 'auto',
                tasks: [],
                createdByUserId: 'test',
                createdByName: 'Test'
            });
            await createOperationPlan({
                vvnId: 'VVN-DATE-2',
                targetDate: '2026-07-21', // Different date
                algorithm: 'auto',
                tasks: [],
                createdByUserId: 'test',
                createdByName: 'Test'
            });

            // Act
            const count = await getOperationPlanCountForDate(testDate);

            // Assert
            expect(count).toBe(1);
        });
    });

    // =========================================================================
    // regenerateOperationPlans - Full Regeneration
    // =========================================================================
    describe('regenerateOperationPlans - Regeneration with Metadata', () => {

        it('should require confirmOverwrite to proceed', async () => {
            // Act & Assert
            await expect(regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'auto',
                confirmOverwrite: false, // Not confirmed
                requestedByUserId: 'test',
                requestedByName: 'Test'
            })).rejects.toThrow('Overwrite confirmation required');
        });

        it('should delete existing plans when confirmed', async () => {
            // Arrange
            await createOperationPlan({
                vvnId: 'VVN-TO-DELETE',
                targetDate: testDate,
                algorithm: 'old',
                tasks: [],
                createdByUserId: 'old-user',
                createdByName: 'Old User'
            });

            const beforeCount = await OperationPlanModel.countDocuments({});
            expect(beforeCount).toBe(1);

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'new',
                confirmOverwrite: true,
                requestedByUserId: 'new-user',
                requestedByName: 'New User'
            });

            // Assert
            expect(result.overwrittenPlanCount).toBe(1);
        });

        it('should record regeneration metadata', async () => {
            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'genetic',
                confirmOverwrite: true,
                requestedByUserId: 'author-123',
                requestedByName: 'Author Name'
            });

            // Assert
            expect(result.regeneratedAt).toBeDefined();
            expect(result.regeneratedByUserId).toBe('author-123');
            expect(result.regeneratedByName).toBe('Author Name');
            expect(result.algorithm).toBe('genetic');
        });

        it('should use default algorithm when not specified', async () => {
            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                confirmOverwrite: true,
                requestedByUserId: 'test',
                requestedByName: 'Test'
            });

            // Assert
            expect(result.algorithm).toBe('auto');
        });

        it('should return success=true after regeneration', async () => {
            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'heuristic',
                confirmOverwrite: true,
                requestedByUserId: 'test',
                requestedByName: 'Test'
            });

            // Assert
            expect(result.success).toBe(true);
        });

        it('should only delete plans for the target date', async () => {
            // Arrange - Plans on different dates
            await createOperationPlan({
                vvnId: 'VVN-TARGET',
                targetDate: testDate,
                algorithm: 'auto',
                tasks: [],
                createdByUserId: 'test',
                createdByName: 'Test'
            });
            await createOperationPlan({
                vvnId: 'VVN-OTHER',
                targetDate: '2026-07-21',
                algorithm: 'auto',
                tasks: [],
                createdByUserId: 'test',
                createdByName: 'Test'
            });

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'auto',
                confirmOverwrite: true,
                requestedByUserId: 'test',
                requestedByName: 'Test'
            });

            // Assert
            expect(result.overwrittenPlanCount).toBe(1);

            // Other date plan should still exist
            const otherDateCount = await OperationPlanModel.countDocuments({
                targetDate: { $gte: new Date('2026-07-21') }
            });
            expect(otherDateCount).toBe(1);
        });
    });

    // =========================================================================
    // Integration Flow
    // =========================================================================
    describe('Integration Flow - Missing Plans Detection & Regeneration', () => {

        it('should correctly identify missing plans after partial plan creation', async () => {
            // Create plan for only one VVN
            await createOperationPlan({
                vvnId: 'VVN-INT-001',
                targetDate: testDate,
                algorithm: 'auto',
                tasks: [{
                    vvnId: 'VVN-INT-001',
                    vesselId: 'IMO5555555',
                    sequenceNo: 1,
                    operationType: 'Loading',
                    location: 'Dock-A',
                    startWindow: `${testDate}T08:00:00Z`,
                    endWindow: `${testDate}T12:00:00Z`,
                    resources: []
                }],
                createdByUserId: 'test',
                createdByName: 'Test'
            });

            // Check missing plans
            const missingResult = await getVvnsWithoutOperationPlan(testDate);
            expect(missingResult.vvnsWithoutPlan).toBe(2);

            // Check plan count (for warning)
            const count = await getOperationPlanCountForDate(testDate);
            expect(count).toBe(1);

            // Regenerate all
            const regenResult = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'genetic',
                confirmOverwrite: true,
                requestedByUserId: 'regen-user',
                requestedByName: 'Regen User'
            });

            expect(regenResult.overwrittenPlanCount).toBe(1);
            expect(regenResult.regeneratedByUserId).toBe('regen-user');
        });
    });
});
