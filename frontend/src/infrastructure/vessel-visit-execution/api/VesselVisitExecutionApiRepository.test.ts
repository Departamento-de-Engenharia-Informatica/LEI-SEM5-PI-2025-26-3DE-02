import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VesselVisitExecutionApiRepository } from './VesselVisitExecutionApiRepository';
import { VveStatus } from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';

/**
 * Integration Tests - SUT = Aplicação (VesselVisitExecutionApiRepository)
 * 
 * Tests for US4.1.7: Create a Vessel Visit Execution (VVE) record
 * 
 * Acceptance Criteria:
 * - The REST API must allow creating a new VVE referencing an existing VVN
 * - Recorded fields: vessel identifier, actual arrival time, creator user ID
 * - Auto-generated VVE identifier
 * - VVE must be marked as "In Progress"
 */

// --- Mocks ---
const mockCreateVesselVisitExecution = vi.fn();
const mockGetVesselVisitExecutions = vi.fn();
const mockGetVesselVisitExecutionById = vi.fn();
const mockUpdateVesselVisitExecution = vi.fn();
const mockDeleteVesselVisitExecution = vi.fn();
const mockGetAvailableVvns = vi.fn();

vi.mock('@/infrastructure/oem/VesselVisitExecutionApi', () => ({
    createVesselVisitExecution: (data: any) => mockCreateVesselVisitExecution(data),
    getVesselVisitExecutions: (params: any) => mockGetVesselVisitExecutions(params),
    getVesselVisitExecutionById: (id: string) => mockGetVesselVisitExecutionById(id),
    updateVesselVisitExecution: (id: string, data: any) => mockUpdateVesselVisitExecution(id, data),
    deleteVesselVisitExecution: (id: string) => mockDeleteVesselVisitExecution(id),
    getAvailableVvns: () => mockGetAvailableVvns(),
}));

describe('VesselVisitExecutionApiRepository (SUT = Aplicação)', () => {
    let repository: VesselVisitExecutionApiRepository;

    beforeEach(() => {
        repository = new VesselVisitExecutionApiRepository();
        vi.clearAllMocks();
    });

    const mockVve = {
        id: 'VVE-0001',
        vvnId: 1001,
        vesselIdentifier: 'IMO9876543',
        actualArrivalTime: '2026-01-05T08:30:00Z',
        status: VveStatus.InProgress,
        createdByUserId: 'user-001',
        createdByName: 'Test Operator',
        createdAt: '2026-01-05T08:00:00Z',
    };

    describe('create - US4.1.7', () => {
        it('should create VVE with required fields', async () => {
            mockCreateVesselVisitExecution.mockResolvedValue(mockVve);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
            });

            expect(result).toEqual(mockVve);
            expect(mockCreateVesselVisitExecution).toHaveBeenCalledWith({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
            });
        });

        it('should return VVE with auto-generated ID (US4.1.7)', async () => {
            mockCreateVesselVisitExecution.mockResolvedValue(mockVve);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
            });

            // Verify auto-generated ID with VVE pattern
            expect(result.id).toMatch(/^VVE-\d{4}$/);
        });

        it('should return VVE with InProgress status (US4.1.7)', async () => {
            mockCreateVesselVisitExecution.mockResolvedValue(mockVve);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
            });

            expect(result.status).toBe(VveStatus.InProgress);
        });

        it('should create VVE with optional notes', async () => {
            const vveWithNotes = { ...mockVve, notes: 'Vessel arrived early' };
            mockCreateVesselVisitExecution.mockResolvedValue(vveWithNotes);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
                notes: 'Vessel arrived early',
            });

            expect(result.notes).toBe('Vessel arrived early');
        });

        it('should create VVE with estimated arrival for metrics', async () => {
            const vveWithEstimate = { ...mockVve, estimatedArrival: '2026-01-05T08:00:00Z' };
            mockCreateVesselVisitExecution.mockResolvedValue(vveWithEstimate);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
                estimatedArrival: '2026-01-05T08:00:00Z',
            });

            expect(result.estimatedArrival).toBe('2026-01-05T08:00:00Z');
        });
    });

    describe('getAvailableVvns - US4.1.7 SPA ease of use', () => {
        const mockAvailableVvns = [
            {
                vvnId: 2001,
                vesselName: 'MV Test Vessel',
                vesselIdentifier: 'IMO2222222',
                estimatedArrival: '2026-01-10T08:00:00Z',
                assignedDockId: 5,
            },
        ];

        it('should get available VVNs for VVE creation', async () => {
            mockGetAvailableVvns.mockResolvedValue(mockAvailableVvns);

            const result = await repository.getAvailableVvns();

            expect(result).toEqual(mockAvailableVvns);
            expect(mockGetAvailableVvns).toHaveBeenCalled();
        });

        it('should return VVNs with info needed for VVE creation', async () => {
            mockGetAvailableVvns.mockResolvedValue(mockAvailableVvns);

            const result = await repository.getAvailableVvns();

            const vvn = result[0];
            expect(vvn.vvnId).toBeDefined();
            expect(vvn.vesselIdentifier).toBeDefined();
            expect(vvn.estimatedArrival).toBeDefined();
        });
    });

    describe('getAll', () => {
        it('should get all VVEs', async () => {
            mockGetVesselVisitExecutions.mockResolvedValue([mockVve]);

            const result = await repository.getAll();

            expect(result).toEqual([mockVve]);
        });

        it('should get VVEs with status filter', async () => {
            mockGetVesselVisitExecutions.mockResolvedValue([mockVve]);

            await repository.getAll({ status: VveStatus.InProgress });

            expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                status: VveStatus.InProgress,
            });
        });

        it('should get VVEs with date range filter', async () => {
            mockGetVesselVisitExecutions.mockResolvedValue([mockVve]);

            await repository.getAll({
                fromDate: '2026-01-01',
                toDate: '2026-01-31',
            });

            expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                fromDate: '2026-01-01',
                toDate: '2026-01-31',
            });
        });

        it('should get VVEs with vessel identifier filter', async () => {
            mockGetVesselVisitExecutions.mockResolvedValue([mockVve]);

            await repository.getAll({ vesselIdentifier: 'IMO9876543' });

            expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                vesselIdentifier: 'IMO9876543',
            });
        });
    });

    describe('getById', () => {
        it('should get VVE by ID', async () => {
            mockGetVesselVisitExecutionById.mockResolvedValue(mockVve);

            const result = await repository.getById('VVE-0001');

            expect(result).toEqual(mockVve);
            expect(mockGetVesselVisitExecutionById).toHaveBeenCalledWith('VVE-0001');
        });
    });

    describe('update', () => {
        it('should update VVE', async () => {
            const updatedVve = { ...mockVve, berthingTime: '2026-01-05T09:00:00Z' };
            mockUpdateVesselVisitExecution.mockResolvedValue(updatedVve);

            const result = await repository.update('VVE-0001', {
                berthingTime: '2026-01-05T09:00:00Z',
                userId: 'user-001',
                userName: 'Test Operator',
            });

            expect(result.berthingTime).toBe('2026-01-05T09:00:00Z');
            expect(mockUpdateVesselVisitExecution).toHaveBeenCalledWith('VVE-0001', {
                berthingTime: '2026-01-05T09:00:00Z',
                userId: 'user-001',
                userName: 'Test Operator',
            });
        });
    });

    describe('delete', () => {
        it('should delete VVE', async () => {
            mockDeleteVesselVisitExecution.mockResolvedValue(undefined);

            await repository.delete('VVE-0001');

            expect(mockDeleteVesselVisitExecution).toHaveBeenCalledWith('VVE-0001');
        });
    });
});
