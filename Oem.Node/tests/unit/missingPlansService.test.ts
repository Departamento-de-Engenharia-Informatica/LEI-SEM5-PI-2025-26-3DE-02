/**
 * Unit Tests - US 4.1.5: Missing Plans Service
 * SUT = Service Layer (isolated business logic)
 *
 * Tests the service layer's business logic for:
 * - Identifying VVNs without Operation Plans
 * - Counting existing plans for overwrite warning
 * - Validating regeneration parameters
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OperationPlanModel } from '@/models/OperationPlan';
import {
    getVvnsWithoutOperationPlan,
    getOperationPlanCountForDate,
    regenerateOperationPlans
} from '@/services/operationPlanService';
import axios from 'axios';

// Mock axios
vi.mock('axios');

// Mock the model
vi.mock('@/models/OperationPlan');

describe('US 4.1.5 - Missing Plans Service - Unit Tests (SUT = Service)', () => {
    const testDate = '2026-08-10';

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================================================
    // getVvnsWithoutOperationPlan - Business Logic
    // =========================================================================
    describe('getVvnsWithoutOperationPlan - Business Logic', () => {

        it('should return correct structure with all required fields', async () => {
            // Arrange
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue([])
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            expect(result).toHaveProperty('date');
            expect(result).toHaveProperty('totalVvns');
            expect(result).toHaveProperty('vvnsWithPlan');
            expect(result).toHaveProperty('vvnsWithoutPlan');
            expect(result).toHaveProperty('missingPlans');
            expect(result.date).toBe(testDate);
        });

        it('should calculate vvnsWithPlan correctly', async () => {
            // Arrange - 3 VVNs, 1 plan
            const mockVvns = [
                { id: 'VVN-1', imoNumber: 'IMO1', status: 'Approved' },
                { id: 'VVN-2', imoNumber: 'IMO2', status: 'Approved' },
                { id: 'VVN-3', imoNumber: 'IMO3', status: 'Approved' }
            ];
            const mockPlans = [
                { id: 'plan-1', vvnId: 'VVN-1', tasks: [] }
            ];

            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mockVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue(mockPlans)
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            expect(result.totalVvns).toBe(3);
            expect(result.vvnsWithPlan).toBe(1);
            expect(result.vvnsWithoutPlan).toBe(2);
        });

        it('should match VVNs by IMO in task vesselExternalId', async () => {
            // Arrange - VVN matched by IMO in task
            const mockVvns = [
                { id: 'VVN-A', imoNumber: 'IMO-MATCH', status: 'Approved' },
                { id: 'VVN-B', imoNumber: 'IMO-NOMATCH', status: 'Approved' }
            ];
            const mockPlans = [
                {
                    id: 'plan-1',
                    vvnId: 'DIFFERENT-VVN',
                    tasks: [{ vesselExternalId: 'IMO-MATCH' }] // Matches VVN-A by IMO
                }
            ];

            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mockVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue(mockPlans)
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - VVN-A matched by IMO
            expect(result.vvnsWithPlan).toBe(1);
            expect(result.missingPlans.map(v => v.id)).not.toContain('VVN-A');
            expect(result.missingPlans.map(v => v.id)).toContain('VVN-B');
        });

        it('should be case-insensitive for IMO matching', async () => {
            // Arrange
            const mockVvns = [
                { id: 'VVN-CASE', imoNumber: 'imo1234567', status: 'Approved' } // lowercase
            ];
            const mockPlans = [
                {
                    id: 'plan-1',
                    vvnId: 'OTHER',
                    tasks: [{ vesselExternalId: 'IMO1234567' }] // UPPERCASE
                }
            ];

            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mockVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue(mockPlans)
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - Should match despite case difference
            expect(result.vvnsWithPlan).toBe(1);
            expect(result.vvnsWithoutPlan).toBe(0);
        });

        it('should filter out non-Approved VVNs', async () => {
            // Arrange
            const mockVvns = [
                { id: 'VVN-APPROVED', imoNumber: 'IMO1', status: 'Approved' },
                { id: 'VVN-PENDING', imoNumber: 'IMO2', status: 'Pending' },
                { id: 'VVN-REJECTED', imoNumber: 'IMO3', status: 'Rejected' }
            ];

            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mockVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue([])
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - Only Approved VVN counted
            expect(result.totalVvns).toBe(1);
        });

        it('should mark all missing VVNs with hasOperationPlan=false', async () => {
            // Arrange
            const mockVvns = [
                { id: 'VVN-1', imoNumber: 'IMO1', status: 'Approved' },
                { id: 'VVN-2', imoNumber: 'IMO2', status: 'Approved' }
            ];

            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: mockVvns })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue([])
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            result.missingPlans.forEach(vvn => {
                expect(vvn.hasOperationPlan).toBe(false);
            });
        });

        it('should handle empty VVN list from backend', async () => {
            // Arrange
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);
            vi.mocked(OperationPlanModel.find).mockReturnValue({
                lean: vi.fn().mockResolvedValue([])
            } as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert
            expect(result.totalVvns).toBe(0);
            expect(result.missingPlans).toHaveLength(0);
        });

        it('should handle backend API failure gracefully', async () => {
            // Arrange
            const mockAxiosInstance = {
                get: vi.fn().mockRejectedValue(new Error('Network error'))
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await getVvnsWithoutOperationPlan(testDate);

            // Assert - Should return empty, not throw
            expect(result.totalVvns).toBe(0);
            expect(result.missingPlans).toHaveLength(0);
        });
    });

    // =========================================================================
    // getOperationPlanCountForDate - Count Logic
    // =========================================================================
    describe('getOperationPlanCountForDate - Count Logic', () => {

        it('should query with correct date range', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(5);

            // Act
            await getOperationPlanCountForDate(testDate);

            // Assert - Should query for the full day
            expect(OperationPlanModel.countDocuments).toHaveBeenCalledWith(
                expect.objectContaining({
                    targetDate: expect.objectContaining({
                        $gte: expect.any(Date),
                        $lt: expect.any(Date)
                    })
                })
            );
        });

        it('should return count from database', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(7);

            // Act
            const count = await getOperationPlanCountForDate(testDate);

            // Assert
            expect(count).toBe(7);
        });
    });

    // =========================================================================
    // regenerateOperationPlans - Validation & Metadata
    // =========================================================================
    describe('regenerateOperationPlans - Validation & Metadata', () => {

        it('should reject when confirmOverwrite is false', async () => {
            // Act & Assert
            await expect(regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'auto',
                confirmOverwrite: false,
                requestedByUserId: 'user',
                requestedByName: 'User'
            })).rejects.toThrow('Overwrite confirmation required');
        });

        it('should use default algorithm when not provided', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(0);
            vi.mocked(OperationPlanModel.deleteMany).mockResolvedValue({ deletedCount: 0 } as any);
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                confirmOverwrite: true,
                requestedByUserId: 'user',
                requestedByName: 'User'
                // No algorithm specified
            });

            // Assert
            expect(result.algorithm).toBe('auto');
        });

        it('should include regeneratedAt timestamp in response', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(0);
            vi.mocked(OperationPlanModel.deleteMany).mockResolvedValue({ deletedCount: 0 } as any);
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'genetic',
                confirmOverwrite: true,
                requestedByUserId: 'user',
                requestedByName: 'User'
            });

            // Assert
            expect(result.regeneratedAt).toBeDefined();
            expect(new Date(result.regeneratedAt)).toBeInstanceOf(Date);
        });

        it('should include user info in response', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(0);
            vi.mocked(OperationPlanModel.deleteMany).mockResolvedValue({ deletedCount: 0 } as any);
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'heuristic',
                confirmOverwrite: true,
                requestedByUserId: 'user-id-123',
                requestedByName: 'Test User Name'
            });

            // Assert
            expect(result.regeneratedByUserId).toBe('user-id-123');
            expect(result.regeneratedByName).toBe('Test User Name');
        });

        it('should set success=true in response', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(0);
            vi.mocked(OperationPlanModel.deleteMany).mockResolvedValue({ deletedCount: 0 } as any);
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                confirmOverwrite: true,
                requestedByUserId: 'user',
                requestedByName: 'User'
            });

            // Assert
            expect(result.success).toBe(true);
        });

        it('should include algorithm in response', async () => {
            // Arrange
            vi.mocked(OperationPlanModel.countDocuments).mockResolvedValue(0);
            vi.mocked(OperationPlanModel.deleteMany).mockResolvedValue({ deletedCount: 0 } as any);
            const mockAxiosInstance = {
                get: vi.fn().mockResolvedValue({ data: [] })
            };
            vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

            // Act
            const result = await regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'genetic',
                confirmOverwrite: true,
                requestedByUserId: 'user',
                requestedByName: 'User'
            });

            // Assert
            expect(result.algorithm).toBe('genetic');
        });
    });
});
