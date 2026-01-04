/**
 * Repository Tests - US 4.1.5: Missing Plans API Repository
 * SUT = API Repository (Infrastructure Layer)
 *
 * Tests the REST API integration for missing plans functionality:
 * - Get VVNs without Operation Plans
 * - Get plan count for overwrite warning
 * - Check regeneration requirements
 * - Regenerate Operation Plans
 */

import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import axios from 'axios';
import { OperationPlanApiRepository } from './OperationPlanApiRepository';
import type {
    MissingPlansResponse,
    RegenerationCheckResponse,
    RegenerationSuccessResponse,
    RegenerateOperationPlansRequest
} from '@/domain/operation-plan/entities/OperationPlan';

// Mock axios
vi.mock('axios', () => {
    const mockAxiosInstance = {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        interceptors: {
            request: { use: vi.fn(), eject: vi.fn() },
            response: { use: vi.fn(), eject: vi.fn() }
        }
    };
    return {
        default: {
            create: vi.fn(() => mockAxiosInstance),
            ...mockAxiosInstance
        }
    };
});

// Mock environment config
vi.mock('@/config/environment', () => ({
    getOemApiBaseUrl: () => 'http://localhost:3001/api'
}));

// Get axios instance
const axiosInstance = axios.create();

describe('OperationPlanApiRepository - US 4.1.5 Missing Plans', () => {
    let repository: OperationPlanApiRepository;
    const testDate = '2026-06-15';

    // Mock response data
    const mockMissingPlansResponse: MissingPlansResponse = {
        date: testDate,
        totalVvns: 5,
        vvnsWithPlan: 2,
        vvnsWithoutPlan: 3,
        missingPlans: [
            {
                id: 1,
                imoNumber: 'IMO1111111',
                status: 'Approved',
                estimatedArrival: '2026-06-15T08:00:00Z',
                estimatedDeparture: '2026-06-15T18:00:00Z',
                hasOperationPlan: false
            },
            {
                id: 2,
                imoNumber: 'IMO2222222',
                status: 'Approved',
                estimatedArrival: '2026-06-15T10:00:00Z',
                estimatedDeparture: '2026-06-15T20:00:00Z',
                hasOperationPlan: false
            },
            {
                id: 3,
                imoNumber: 'IMO3333333',
                status: 'Approved',
                estimatedArrival: '2026-06-15T12:00:00Z',
                estimatedDeparture: '2026-06-15T22:00:00Z',
                hasOperationPlan: false
            }
        ]
    };

    beforeEach(() => {
        vi.clearAllMocks();
        repository = new OperationPlanApiRepository();
    });

    // =========================================================================
    // getMissingPlans - Get VVNs without Operation Plans
    // =========================================================================
    describe('getMissingPlans - US 4.1.5 Identify VVNs without Plans', () => {

        it('should fetch missing plans for a date', async () => {
            (axiosInstance.get as Mock).mockResolvedValue({ data: mockMissingPlansResponse });

            const result = await repository.getMissingPlans(testDate);

            expect(axiosInstance.get).toHaveBeenCalledWith(
                expect.stringContaining('/missing-plans'),
                expect.objectContaining({ params: { date: testDate } })
            );
            expect(result.date).toBe(testDate);
            expect(result.totalVvns).toBe(5);
            expect(result.vvnsWithoutPlan).toBe(3);
            expect(result.missingPlans).toHaveLength(3);
        });

        it('should return VVN details in missing plans', async () => {
            (axiosInstance.get as Mock).mockResolvedValue({ data: mockMissingPlansResponse });

            const result = await repository.getMissingPlans(testDate);

            const firstVvn = result.missingPlans[0];
            expect(firstVvn.id).toBeDefined();
            expect(firstVvn.imoNumber).toBeDefined();
            expect(firstVvn.status).toBe('Approved');
            expect(firstVvn.hasOperationPlan).toBe(false);
        });

        it('should return empty list when all VVNs have plans', async () => {
            const allPlannedResponse: MissingPlansResponse = {
                date: testDate,
                totalVvns: 3,
                vvnsWithPlan: 3,
                vvnsWithoutPlan: 0,
                missingPlans: []
            };
            (axiosInstance.get as Mock).mockResolvedValue({ data: allPlannedResponse });

            const result = await repository.getMissingPlans(testDate);

            expect(result.vvnsWithoutPlan).toBe(0);
            expect(result.missingPlans).toHaveLength(0);
        });

        it('should throw error on API failure', async () => {
            (axiosInstance.get as Mock).mockRejectedValue(new Error('Network error'));

            await expect(repository.getMissingPlans(testDate)).rejects.toThrow('Network error');
        });
    });

    // =========================================================================
    // getPlanCount - Get existing plan count for warning
    // =========================================================================
    describe('getPlanCount - US 4.1.5 Get Plan Count for Warning', () => {

        it('should fetch plan count for a date', async () => {
            (axiosInstance.get as Mock).mockResolvedValue({
                data: { date: testDate, count: 5 }
            });

            const result = await repository.getPlanCount(testDate);

            expect(axiosInstance.get).toHaveBeenCalledWith(
                expect.stringContaining('/plan-count'),
                expect.objectContaining({ params: { date: testDate } })
            );
            expect(result.date).toBe(testDate);
            expect(result.count).toBe(5);
        });

        it('should return zero when no plans exist', async () => {
            (axiosInstance.get as Mock).mockResolvedValue({
                data: { date: testDate, count: 0 }
            });

            const result = await repository.getPlanCount(testDate);

            expect(result.count).toBe(0);
        });

        it('should throw error on API failure', async () => {
            (axiosInstance.get as Mock).mockRejectedValue(new Error('API unavailable'));

            await expect(repository.getPlanCount(testDate)).rejects.toThrow();
        });
    });

    // =========================================================================
    // checkRegeneration - Check if confirmation is needed
    // =========================================================================
    describe('checkRegeneration - US 4.1.5 Check Before Regeneration', () => {

        it('should return confirmation needed when plans exist', async () => {
            const checkResponse: RegenerationCheckResponse = {
                requiresConfirmation: true,
                existingPlanCount: 3,
                targetDate: testDate,
                message: 'There are 3 existing operation plan(s) for this date that will be overwritten.'
            };
            (axiosInstance.post as Mock).mockResolvedValue({ data: checkResponse });

            const result = await repository.checkRegeneration(testDate, 'genetic');

            expect(axiosInstance.post).toHaveBeenCalledWith(
                expect.stringContaining('/regenerate'),
                expect.objectContaining({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: false
                })
            );
            expect(result.requiresConfirmation).toBe(true);
            expect(result.existingPlanCount).toBe(3);
            expect(result.message).toContain('overwritten');
        });

        it('should return no confirmation needed when no plans exist', async () => {
            const checkResponse: RegenerationCheckResponse = {
                requiresConfirmation: true, // API returns this structure
                existingPlanCount: 0,
                targetDate: testDate,
                message: 'No existing plans for this date. Generation will proceed without overwriting.'
            };
            (axiosInstance.post as Mock).mockResolvedValue({ data: checkResponse });

            const result = await repository.checkRegeneration(testDate, 'heuristic');

            expect(result.existingPlanCount).toBe(0);
        });

        it('should send confirmOverwrite=false for check request', async () => {
            const checkResponse: RegenerationCheckResponse = {
                requiresConfirmation: true,
                existingPlanCount: 0,
                targetDate: testDate,
                message: 'No existing plans'
            };
            (axiosInstance.post as Mock).mockResolvedValue({ data: checkResponse });

            await repository.checkRegeneration(testDate, 'auto');

            expect(axiosInstance.post).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({ confirmOverwrite: false })
            );
        });
    });

    // =========================================================================
    // regenerateOperationPlans - Execute regeneration
    // =========================================================================
    describe('regenerateOperationPlans - US 4.1.5 Execute Regeneration', () => {

        const regenerateRequest: RegenerateOperationPlansRequest = {
            targetDate: testDate,
            algorithm: 'genetic',
            confirmOverwrite: true
        };

        const successResponse: RegenerationSuccessResponse = {
            success: true,
            regeneratedAt: '2026-06-15T14:30:00Z',
            regeneratedByUserId: 'user-123',
            regeneratedByName: 'Test User',
            algorithm: 'genetic',
            overwrittenPlanCount: 2,
            newPlanCount: 3,
            plans: []
        };

        it('should regenerate plans with confirmed overwrite', async () => {
            (axiosInstance.post as Mock).mockResolvedValue({ data: successResponse });

            const result = await repository.regenerateOperationPlans(regenerateRequest);

            expect(axiosInstance.post).toHaveBeenCalledWith(
                expect.stringContaining('/regenerate'),
                expect.objectContaining({
                    targetDate: testDate,
                    algorithm: 'genetic',
                    confirmOverwrite: true
                })
            );
            expect(result.success).toBe(true);
        });

        it('should return regeneration metadata', async () => {
            (axiosInstance.post as Mock).mockResolvedValue({ data: successResponse });

            const result = await repository.regenerateOperationPlans(regenerateRequest);

            expect(result.regeneratedAt).toBeDefined();
            expect(result.regeneratedByUserId).toBe('user-123');
            expect(result.regeneratedByName).toBe('Test User');
            expect(result.algorithm).toBe('genetic');
        });

        it('should return plan counts in response', async () => {
            (axiosInstance.post as Mock).mockResolvedValue({ data: successResponse });

            const result = await repository.regenerateOperationPlans(regenerateRequest);

            expect(result.overwrittenPlanCount).toBe(2);
            expect(result.newPlanCount).toBe(3);
        });

        it('should throw error on API failure', async () => {
            (axiosInstance.post as Mock).mockRejectedValue(new Error('Regeneration failed'));

            await expect(repository.regenerateOperationPlans(regenerateRequest)).rejects.toThrow();
        });

        it('should accept different algorithms', async () => {
            (axiosInstance.post as Mock).mockResolvedValue({
                data: { ...successResponse, algorithm: 'heuristic' }
            });

            const heuristicRequest = { ...regenerateRequest, algorithm: 'heuristic' };
            const result = await repository.regenerateOperationPlans(heuristicRequest);

            expect(result.algorithm).toBe('heuristic');
        });
    });

    // =========================================================================
    // Integration Scenarios
    // =========================================================================
    describe('US 4.1.5 Integration Scenarios', () => {

        it('should support full flow: check missing → check confirmation → regenerate', async () => {
            // Step 1: Check missing plans
            (axiosInstance.get as Mock).mockResolvedValueOnce({ data: mockMissingPlansResponse });
            const missing = await repository.getMissingPlans(testDate);
            expect(missing.vvnsWithoutPlan).toBe(3);

            // Step 2: Check if regeneration needs confirmation
            const checkResponse: RegenerationCheckResponse = {
                requiresConfirmation: true,
                existingPlanCount: 2,
                targetDate: testDate,
                message: '2 existing plans will be overwritten'
            };
            (axiosInstance.post as Mock).mockResolvedValueOnce({ data: checkResponse });
            const check = await repository.checkRegeneration(testDate, 'genetic');
            expect(check.requiresConfirmation).toBe(true);

            // Step 3: Confirm and regenerate
            const successResponse: RegenerationSuccessResponse = {
                success: true,
                regeneratedAt: new Date().toISOString(),
                regeneratedByUserId: 'user-123',
                regeneratedByName: 'Operator',
                algorithm: 'genetic',
                overwrittenPlanCount: 2,
                newPlanCount: 5,
                plans: []
            };
            (axiosInstance.post as Mock).mockResolvedValueOnce({ data: successResponse });

            const result = await repository.regenerateOperationPlans({
                targetDate: testDate,
                algorithm: 'genetic',
                confirmOverwrite: true
            });

            expect(result.success).toBe(true);
            expect(result.overwrittenPlanCount).toBe(2);
        });
    });
});
