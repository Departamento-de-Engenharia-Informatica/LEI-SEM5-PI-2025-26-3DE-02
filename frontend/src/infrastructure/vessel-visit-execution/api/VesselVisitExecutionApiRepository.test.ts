import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VesselVisitExecutionApiRepository } from './VesselVisitExecutionApiRepository';
import { VveStatus } from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';

/**
 * Integration Tests - SUT = Aplicação (VesselVisitExecutionApiRepository)
 * 
 * Tests for:
 * - US4.1.7: Create a Vessel Visit Execution (VVE) record
 * - US4.1.10: Search and list VVEs over a given period or for a specific vessel
 *
 * US 4.1.7 Acceptance Criteria:
 * - The REST API must allow creating a new VVE referencing an existing VVN
 * - Recorded fields: vessel identifier, actual arrival time, creator user ID
 * - Auto-generated VVE identifier
 * - VVE must be marked as "In Progress"
 *
 * US 4.1.10 Acceptance Criteria:
 * - The REST API must support filtering VVEs by date range, vessel, or execution status.
 * - Results must include key execution metrics (e.g., total turnaround time, berth
 *   occupancy time, waiting time for berthing, delays in arrival, departures and operations).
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
            });

            expect(result).toEqual(mockVve);
            expect(mockCreateVesselVisitExecution).toHaveBeenCalledWith({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
            });
        });

        it('should return VVE with auto-generated ID (US4.1.7)', async () => {
            mockCreateVesselVisitExecution.mockResolvedValue(mockVve);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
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
                notes: 'Vessel arrived early',
            });

            expect(result.notes).toBe('Vessel arrived early');
        });

        it('should create VVE referencing an existing VVN', async () => {
            const vveWithEstimate = { ...mockVve, estimatedArrival: '2026-01-05T08:00:00Z' };
            mockCreateVesselVisitExecution.mockResolvedValue(vveWithEstimate);

            const result = await repository.create({
                vvnId: 1001,
                vesselIdentifier: 'IMO9876543',
                actualArrivalTime: '2026-01-05T08:30:00Z',
            });

            expect(result.vvnId).toBe(1001);
        });
    });

    describe('getAvailableVvns - US4.1.7 SPA ease of use', () => {
        const mockAvailableVvns = [
            {
                id: 2001,
                imoNumber: 'IMO2222222',
                estimatedArrival: '2026-01-10T08:00:00Z',
                estimatedDeparture: '2026-01-10T18:00:00Z',
                status: 'Approved',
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
            expect(vvn.id).toBeDefined();
            expect(vvn.imoNumber).toBeDefined();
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
            });

            expect(result.berthingTime).toBe('2026-01-05T09:00:00Z');
            expect(mockUpdateVesselVisitExecution).toHaveBeenCalledWith('VVE-0001', {
                berthingTime: '2026-01-05T09:00:00Z',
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

    /**
     * US 4.1.10: Search and list VVEs over a given period or for a specific vessel
     */
    describe('getAll - US 4.1.10 Search and Filtering', () => {
        const mockVvesWithMetrics = [
            {
                ...mockVve,
                id: 'VVE-4101',
                vvnId: 4101,
                vesselIdentifier: 'IMO-ALPHA-001',
                actualArrivalTime: '2026-02-10T08:00:00Z',
                status: VveStatus.Completed,
                metrics: {
                    turnaroundTimeMinutes: 540,
                    arrivalDelayMinutes: 30,
                    departureDelayMinutes: 15,
                    waitingForBerthingMinutes: 30,
                    berthOccupancyMinutes: 450,
                },
            },
            {
                ...mockVve,
                id: 'VVE-4102',
                vvnId: 4102,
                vesselIdentifier: 'IMO-BETA-001',
                actualArrivalTime: '2026-02-15T10:00:00Z',
                status: VveStatus.InProgress,
                metrics: {
                    turnaroundTimeMinutes: null,
                    arrivalDelayMinutes: 0,
                    departureDelayMinutes: null,
                    waitingForBerthingMinutes: 45,
                    berthOccupancyMinutes: null,
                },
            },
        ];

        describe('Date range filtering', () => {
            it('should get VVEs with fromDate filter', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                await repository.getAll({ fromDate: '2026-02-10' });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    fromDate: '2026-02-10',
                });
            });

            it('should get VVEs with toDate filter', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                await repository.getAll({ toDate: '2026-02-20' });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    toDate: '2026-02-20',
                });
            });

            it('should get VVEs with date range (both fromDate and toDate)', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                await repository.getAll({
                    fromDate: '2026-02-01',
                    toDate: '2026-02-28',
                });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    fromDate: '2026-02-01',
                    toDate: '2026-02-28',
                });
            });
        });

        describe('Vessel filtering', () => {
            it('should get VVEs with exact vessel identifier filter', async () => {
                const alphaVves = mockVvesWithMetrics.filter(v =>
                    v.vesselIdentifier === 'IMO-ALPHA-001'
                );
                mockGetVesselVisitExecutions.mockResolvedValue(alphaVves);

                const result = await repository.getAll({ vesselIdentifier: 'IMO-ALPHA-001' });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    vesselIdentifier: 'IMO-ALPHA-001',
                });
                expect(result).toHaveLength(1);
                expect(result[0].vesselIdentifier).toBe('IMO-ALPHA-001');
            });

            it('should get VVEs with partial vessel identifier filter', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                await repository.getAll({ vesselIdentifier: 'ALPHA' });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    vesselIdentifier: 'ALPHA',
                });
            });
        });

        describe('Status filtering', () => {
            it('should get VVEs with InProgress status filter', async () => {
                const inProgressVves = mockVvesWithMetrics.filter(v =>
                    v.status === VveStatus.InProgress
                );
                mockGetVesselVisitExecutions.mockResolvedValue(inProgressVves);

                const result = await repository.getAll({ status: VveStatus.InProgress });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    status: VveStatus.InProgress,
                });
                expect(result).toHaveLength(1);
                expect(result[0].status).toBe(VveStatus.InProgress);
            });

            it('should get VVEs with Completed status filter', async () => {
                const completedVves = mockVvesWithMetrics.filter(v =>
                    v.status === VveStatus.Completed
                );
                mockGetVesselVisitExecutions.mockResolvedValue(completedVves);

                const result = await repository.getAll({ status: VveStatus.Completed });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    status: VveStatus.Completed,
                });
                expect(result).toHaveLength(1);
                expect(result[0].status).toBe(VveStatus.Completed);
            });
        });

        describe('Combined filters', () => {
            it('should get VVEs with date range and vessel filters combined', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                await repository.getAll({
                    fromDate: '2026-02-01',
                    toDate: '2026-02-28',
                    vesselIdentifier: 'ALPHA',
                });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    fromDate: '2026-02-01',
                    toDate: '2026-02-28',
                    vesselIdentifier: 'ALPHA',
                });
            });

            it('should get VVEs with all filters combined', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                await repository.getAll({
                    fromDate: '2026-02-01',
                    toDate: '2026-02-28',
                    vesselIdentifier: 'ALPHA',
                    status: VveStatus.Completed,
                });

                expect(mockGetVesselVisitExecutions).toHaveBeenCalledWith({
                    fromDate: '2026-02-01',
                    toDate: '2026-02-28',
                    vesselIdentifier: 'ALPHA',
                    status: VveStatus.Completed,
                });
            });
        });

        describe('Execution metrics in results (US 4.1.10)', () => {
            it('should return VVEs with turnaround time metric', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const completedVve = result.find(v => v.id === 'VVE-4101');
                expect(completedVve?.metrics.turnaroundTimeMinutes).toBe(540);
            });

            it('should return VVEs with berth occupancy time metric', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const completedVve = result.find(v => v.id === 'VVE-4101');
                expect(completedVve?.metrics.berthOccupancyMinutes).toBe(450);
            });

            it('should return VVEs with waiting time for berthing metric', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const inProgressVve = result.find(v => v.id === 'VVE-4102');
                expect(inProgressVve?.metrics.waitingForBerthingMinutes).toBe(45);
            });

            it('should return VVEs with arrival delay metric', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const completedVve = result.find(v => v.id === 'VVE-4101');
                expect(completedVve?.metrics.arrivalDelayMinutes).toBe(30);
            });

            it('should return VVEs with departure delay metric', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const completedVve = result.find(v => v.id === 'VVE-4101');
                expect(completedVve?.metrics.departureDelayMinutes).toBe(15);
            });

            it('should return null metrics for incomplete VVEs', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const inProgressVve = result.find(v => v.id === 'VVE-4102');
                expect(inProgressVve?.metrics.turnaroundTimeMinutes).toBeNull();
                expect(inProgressVve?.metrics.berthOccupancyMinutes).toBeNull();
                expect(inProgressVve?.metrics.departureDelayMinutes).toBeNull();
            });

            it('should return on-time arrival metric (zero delay)', async () => {
                mockGetVesselVisitExecutions.mockResolvedValue(mockVvesWithMetrics);

                const result = await repository.getAll({});

                const inProgressVve = result.find(v => v.id === 'VVE-4102');
                expect(inProgressVve?.metrics.arrivalDelayMinutes).toBe(0);
            });
        });
    });
});
