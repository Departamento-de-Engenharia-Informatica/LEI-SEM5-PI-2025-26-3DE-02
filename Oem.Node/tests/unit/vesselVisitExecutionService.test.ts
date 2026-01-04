/**
 * Testes Funcionais de Caixa Opaca - Nível 1: SUT = Classe (vesselVisitExecutionService)
 * 
 * Estes testes tratam o serviço como uma caixa preta, testando apenas entradas e saídas
 * sem conhecimento da implementação interna.
 * 
 * SUT: vesselVisitExecutionService
 * Foco: Comportamento de entrada/saída, validações, regras de negócio
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createVesselVisitExecution,
  updateVesselVisitExecution,
  getVesselVisitExecutionWithMetrics,
  queryVesselVisitExecutions,
  type CreateVveRequest,
  type UpdateVveRequest,
} from '@/services/vesselVisitExecutionService';

describe('VesselVisitExecution Service - Black Box Tests (SUT = Class)', () => {
  describe('createVesselVisitExecution - Input/Output behavior', () => {
    it('should create a VVE with valid inputs and return complete execution object', async () => {
      // Arrange
      const request: CreateVveRequest = {
        vvnId: 1001,
        vesselIdentifier: 'IMO9876543',
        actualArrivalTime: '2026-01-05T08:30:00Z',
        notes: 'Arrived on time',
        createdByUserId: 'user-001',
        createdByName: 'Test Operator',
        estimatedArrival: '2026-01-05T08:00:00Z',
        assignedDockId: 3,
      };

      // Act
      const result = await createVesselVisitExecution(request);

      // Assert - Verify output structure
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.vvnId).toBe(1001);
      expect(result.vesselIdentifier).toBe('IMO9876543');
      expect(result.status).toBe('InProgress');
      expect(result.createdByUserId).toBe('user-001');
    });

    it('should create VVE with minimal required fields', async () => {
      // Arrange
      const request: CreateVveRequest = {
        vvnId: 1002,
        vesselIdentifier: 'IMO1111111',
        actualArrivalTime: '2026-01-05T10:00:00Z',
        createdByUserId: 'user-002',
        createdByName: 'Minimal User',
      };

      // Act
      const result = await createVesselVisitExecution(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.vvnId).toBe(1002);
      expect(result.notes).toBe('');
    });
  });

  describe('US 4.1.8 - Update VVE with actual berth time and dock', () => {
    let vveId: string;

    beforeEach(async () => {
      // Setup - Create a VVE to update
      const createRequest: CreateVveRequest = {
        vvnId: 2001,
        vesselIdentifier: 'IMO-US-4.1.8-001',
        actualArrivalTime: '2026-01-06T07:00:00Z',
        createdByUserId: 'logistics-op-001',
        createdByName: 'Logistics Operator 1',
        assignedDockId: 5, // Planned dock
        estimatedArrival: '2026-01-06T07:00:00Z',
      };
      const created = await createVesselVisitExecution(createRequest);
      vveId = created.id;
    });

    it('should update berthing time successfully', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        berthingTime: '2026-01-06T07:30:00Z',
        userId: 'logistics-op-001',
        userName: 'Logistics Operator 1',
      };

      // Act
      const result = await updateVesselVisitExecution(vveId, updateRequest);

      // Assert
      expect(result).toBeDefined();
      expect(new Date(result?.berthingTime as any).toISOString()).toBe('2026-01-06T07:30:00.000Z');
    });

    it('should update actual dock when it matches planned dock (no discrepancy)', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        actualUsedDockId: 5, // Same as planned
        berthingTime: '2026-01-06T07:15:00Z',
        userId: 'logistics-op-001',
        userName: 'Logistics Operator 1',
      };

      // Act
      const result = await updateVesselVisitExecution(vveId, updateRequest);

      // Assert - No discrepancy note should be added
      expect(result).toBeDefined();
      expect((result as any).actualUsedDockId).toBe(5);
      expect((result as any).dockDiscrepancyNote).toBeFalsy();
    });

    it('should detect and log dock discrepancy when actual differs from planned', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        actualUsedDockId: 7, // Different from planned (5)
        berthingTime: '2026-01-06T07:20:00Z',
        userId: 'logistics-op-002',
        userName: 'Logistics Operator 2',
      };

      // Act
      const result = await updateVesselVisitExecution(vveId, updateRequest);

      // Assert - Discrepancy should be detected and logged
      expect(result).toBeDefined();
      expect((result as any).actualUsedDockId).toBe(7);
      expect((result as any).dockDiscrepancyNote).toBeDefined();
      expect((result as any).dockDiscrepancyNote).toContain('DOCK DISCREPANCY');
      expect((result as any).dockDiscrepancyNote).toContain('Dock 5');
      expect((result as any).dockDiscrepancyNote).toContain('Dock 7');
      expect((result as any).dockDiscrepancyNote).toContain('Logistics Operator 2');
    });

    it('should update both berthing time and dock in single request', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        berthingTime: '2026-01-06T07:45:00Z',
        actualUsedDockId: 6,
        userId: 'logistics-op-003',
        userName: 'Logistics Operator 3',
      };

      // Act
      const result = await updateVesselVisitExecution(vveId, updateRequest);

      // Assert - Both fields updated
      expect(result).toBeDefined();
      expect(new Date(result?.berthingTime as any).toISOString()).toBe('2026-01-06T07:45:00.000Z');
      expect((result as any).actualUsedDockId).toBe(6);
    });

    it('should timestamp all updates for auditability', async () => {
      // Arrange
      const beforeUpdate = new Date();
      const updateRequest: UpdateVveRequest = {
        berthingTime: '2026-01-06T08:00:00Z',
        actualUsedDockId: 5,
        userId: 'audit-user',
        userName: 'Audit User',
      };

      // Act
      const result = await updateVesselVisitExecution(vveId, updateRequest);

      // Assert - Update log should exist and be timestamped
      expect(result).toBeDefined();
      expect((result as any).updateLog).toBeDefined();
      expect((result as any).updateLog.length).toBeGreaterThan(0);

      const lastUpdate = (result as any).updateLog[(result as any).updateLog.length - 1];
      expect(lastUpdate.timestamp).toBeDefined();
      expect(lastUpdate.userId).toBe('audit-user');
      expect(lastUpdate.userName).toBe('Audit User');
      expect(new Date(lastUpdate.timestamp).getTime()).toBeGreaterThanOrEqual(
        beforeUpdate.getTime()
      );
    });

    it('should log field changes in audit trail', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        berthingTime: '2026-01-06T08:15:00Z',
        actualUsedDockId: 8,
        notes: 'Updated with actual information',
        userId: 'logger-user',
        userName: 'Logger User',
      };

      // Act
      const result = await updateVesselVisitExecution(vveId, updateRequest);

      // Assert - All changes should be in update log
      expect(result).toBeDefined();
      const updateLog = (result as any).updateLog || [];
      expect(updateLog.length).toBeGreaterThan(0);

      const fields = updateLog.map((entry: any) => entry.field);
      expect(fields).toContain('berthingTime');
      expect(fields).toContain('actualUsedDockId');
      expect(fields).toContain('notes');
    });

    it('should handle unberthing time update', async () => {
      // Arrange - First set berthing time
      await updateVesselVisitExecution(vveId, {
        berthingTime: '2026-01-06T07:30:00Z',
        userId: 'user-1',
        userName: 'User 1',
      });

      // Act - Now set unberthing time
      const result = await updateVesselVisitExecution(vveId, {
        unberthingTime: '2026-01-06T18:00:00Z',
        userId: 'user-1',
        userName: 'User 1',
      });

      // Assert
      expect(result).toBeDefined();
      expect(new Date(result?.unberthingTime as any).toISOString()).toBe('2026-01-06T18:00:00.000Z');
    });

    it('should return null when updating non-existent VVE', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        berthingTime: '2026-01-06T08:00:00Z',
        userId: 'user-x',
        userName: 'User X',
      };

      // Act
      const result = await updateVesselVisitExecution('non-existent-id', updateRequest);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('getVesselVisitExecutionWithMetrics - Retrieval behavior', () => {
    it('should retrieve existing VVE with all data including updates', async () => {
      // Arrange - Create and update VVE
      const created = await createVesselVisitExecution({
        vvnId: 3001,
        vesselIdentifier: 'IMO-RETRIEVE-001',
        actualArrivalTime: '2026-01-07T09:00:00Z',
        createdByUserId: 'user-r1',
        createdByName: 'Retrieval User',
        assignedDockId: 10,
      });

      await updateVesselVisitExecution(created.id, {
        berthingTime: '2026-01-07T09:30:00Z',
        actualUsedDockId: 10,
        userId: 'user-r1',
        userName: 'Retrieval User',
      });

      // Act
      const result = await getVesselVisitExecutionWithMetrics(created.id);

      // Assert
      expect(result).toBeDefined();
      expect(result?.id).toBe(created.id);
      expect(new Date(result?.berthingTime as any).toISOString()).toBe('2026-01-07T09:30:00.000Z');
      expect((result as any)?.actualUsedDockId).toBe(10);
    });

    it('should return null for non-existent VVE ID', async () => {
      // Act
      const result = await getVesselVisitExecutionWithMetrics('non-existent-vve-id');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('queryVesselVisitExecutions - Search and filter behavior', () => {
    beforeEach(async () => {
      // Setup - Create multiple VVEs
      await createVesselVisitExecution({
        vvnId: 4001,
        vesselIdentifier: 'IMO-QUERY-001',
        actualArrivalTime: '2026-01-08T08:00:00Z',
        createdByUserId: 'user-q1',
        createdByName: 'Query User 1',
        assignedDockId: 1,
      });

      await createVesselVisitExecution({
        vvnId: 4002,
        vesselIdentifier: 'IMO-QUERY-002',
        actualArrivalTime: '2026-01-08T10:00:00Z',
        createdByUserId: 'user-q2',
        createdByName: 'Query User 2',
        assignedDockId: 2,
      });
    });

    it('should query VVEs by vessel identifier', async () => {
      // Act
      const results = await queryVesselVisitExecutions({ vesselIdentifier: 'QUERY-001' });

      // Assert
      expect(results).toBeDefined();
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results.some((vve) => vve.vesselIdentifier === 'IMO-QUERY-001')).toBe(true);
    });

    it('should query VVEs by status', async () => {
      // Act
      const results = await queryVesselVisitExecutions({ status: 'InProgress' });

      // Assert
      expect(results).toBeDefined();
      expect(results.length).toBeGreaterThan(0);
      expect(results.every((vve) => vve.status === 'InProgress')).toBe(true);
    });

    it('should filter VVEs by date range', async () => {
      // Act
      const results = await queryVesselVisitExecutions({
        fromDate: '2026-01-08T00:00:00Z',
        toDate: '2026-01-08T23:59:59Z',
      });

      // Assert
      expect(results).toBeDefined();
      expect(results.length).toBeGreaterThanOrEqual(2);
    });
  });

  /**
   * US 4.1.10: Search and list VVEs over a given period or for a specific vessel
   *
   * Acceptance Criteria:
   * - The REST API must support filtering VVEs by date range, vessel, or execution status.
   * - Results must include key execution metrics (e.g., total turnaround time, berth
   *   occupancy time, waiting time for berthing, delays in arrival, departures and operations).
   */
  describe('US 4.1.10 - Search and list VVEs with metrics - Unit tests', () => {
    beforeEach(async () => {
      // Create test data with complete information for metrics calculation

      // VVE with all timestamps for complete metrics
      await createVesselVisitExecution({
        vvnId: 41101,
        vesselIdentifier: 'IMO-METRICS-ALPHA',
        actualArrivalTime: '2026-04-01T08:00:00Z',
        createdByUserId: 'metrics-user-1',
        createdByName: 'Metrics User 1',
        estimatedArrival: '2026-04-01T07:00:00Z',
        estimatedDeparture: '2026-04-01T18:00:00Z',
        assignedDockId: 10,
      });

      // VVE without estimated times (partial metrics)
      await createVesselVisitExecution({
        vvnId: 41102,
        vesselIdentifier: 'IMO-METRICS-BETA',
        actualArrivalTime: '2026-04-10T10:00:00Z',
        createdByUserId: 'metrics-user-2',
        createdByName: 'Metrics User 2',
      });

      // Another VVE with same vessel for review history
      await createVesselVisitExecution({
        vvnId: 41103,
        vesselIdentifier: 'IMO-METRICS-ALPHA',
        actualArrivalTime: '2026-04-20T06:00:00Z',
        createdByUserId: 'metrics-user-1',
        createdByName: 'Metrics User 1',
        estimatedArrival: '2026-04-20T08:00:00Z',
        estimatedDeparture: '2026-04-20T16:00:00Z',
      });
    });

    describe('Date range filtering', () => {
      it('should filter VVEs by fromDate only', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          fromDate: '2026-04-15',
        });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].vvnId).toBe(41103);
      });

      it('should filter VVEs by toDate only', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          toDate: '2026-04-05',
        });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].vvnId).toBe(41101);
      });

      it('should filter VVEs by date range (both fromDate and toDate)', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          fromDate: '2026-04-05',
          toDate: '2026-04-15',
        });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].vvnId).toBe(41102);
      });

      it('should return empty array when no VVEs match date range', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          fromDate: '2026-05-01',
          toDate: '2026-05-31',
        });

        // Assert
        expect(results).toEqual([]);
      });
    });

    describe('Vessel identifier filtering', () => {
      it('should filter VVEs by exact vessel identifier', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          vesselIdentifier: 'IMO-METRICS-BETA',
        });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].vesselIdentifier).toBe('IMO-METRICS-BETA');
      });

      it('should filter VVEs by partial vessel identifier (case-insensitive)', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          vesselIdentifier: 'alpha',
        });

        // Assert
        expect(results.length).toBe(2);
        results.forEach(vve => {
          expect(vve.vesselIdentifier.toLowerCase()).toContain('alpha');
        });
      });

      it('should return vessel execution history for performance analysis', async () => {
        // Act - Get all visits for ALPHA vessel
        const results = await queryVesselVisitExecutions({
          vesselIdentifier: 'METRICS-ALPHA',
        });

        // Assert - Should return multiple visits for the same vessel
        expect(results.length).toBe(2);
        const vvnIds = results.map(r => r.vvnId);
        expect(vvnIds).toContain(41101);
        expect(vvnIds).toContain(41103);
      });
    });

    describe('Execution status filtering', () => {
      it('should filter VVEs by InProgress status', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          status: 'InProgress',
        });

        // Assert
        expect(results.length).toBeGreaterThan(0);
        results.forEach(vve => {
          expect(vve.status).toBe('InProgress');
        });
      });

      it('should return empty array for Completed status when none exists', async () => {
        // Act - All VVEs are InProgress by default
        const results = await queryVesselVisitExecutions({
          status: 'Completed',
        });

        // Assert
        expect(results).toEqual([]);
      });
    });

    describe('Combined filters', () => {
      it('should combine date range and vessel filters', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          fromDate: '2026-04-01',
          toDate: '2026-04-30',
          vesselIdentifier: 'ALPHA',
        });

        // Assert
        expect(results.length).toBe(2);
        results.forEach(vve => {
          expect(vve.vesselIdentifier).toContain('ALPHA');
        });
      });

      it('should combine vessel and status filters', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          vesselIdentifier: 'BETA',
          status: 'InProgress',
        });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].vesselIdentifier).toContain('BETA');
        expect(results[0].status).toBe('InProgress');
      });

      it('should combine all filters: date range, vessel, and status', async () => {
        // Act
        const results = await queryVesselVisitExecutions({
          fromDate: '2026-04-01',
          toDate: '2026-04-30',
          vesselIdentifier: 'ALPHA',
          status: 'InProgress',
        });

        // Assert
        expect(results.length).toBe(2);
        results.forEach(vve => {
          expect(vve.vesselIdentifier).toContain('ALPHA');
          expect(vve.status).toBe('InProgress');
        });
      });
    });

    describe('Execution metrics in query results', () => {
      it('should include metrics object in all query results', async () => {
        // Act
        const results = await queryVesselVisitExecutions({});

        // Assert
        expect(results.length).toBeGreaterThan(0);
        results.forEach(vve => {
          expect(vve.metrics).toBeDefined();
          expect(vve.metrics).toHaveProperty('turnaroundTimeMinutes');
          expect(vve.metrics).toHaveProperty('arrivalDelayMinutes');
          expect(vve.metrics).toHaveProperty('departureDelayMinutes');
          expect(vve.metrics).toHaveProperty('waitingForBerthingMinutes');
          expect(vve.metrics).toHaveProperty('berthOccupancyMinutes');
        });
      });

      it('should calculate arrival delay metric (positive for late arrivals)', async () => {
        // Act - VVE 41101 arrived 1 hour late (08:00 vs 07:00 estimated)
        const results = await queryVesselVisitExecutions({ vvnId: 41101 });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].metrics.arrivalDelayMinutes).toBe(60); // 60 min late
      });

      it('should calculate arrival delay metric (negative for early arrivals)', async () => {
        // Act - VVE 41103 arrived 2 hours early (06:00 vs 08:00 estimated)
        const results = await queryVesselVisitExecutions({ vvnId: 41103 });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].metrics.arrivalDelayMinutes).toBe(-120); // 120 min early
      });

      it('should return null for metrics without estimated times', async () => {
        // Act - VVE 41102 has no estimated times
        const results = await queryVesselVisitExecutions({ vvnId: 41102 });

        // Assert
        expect(results.length).toBe(1);
        expect(results[0].metrics.arrivalDelayMinutes).toBeNull();
        expect(results[0].metrics.departureDelayMinutes).toBeNull();
      });

      it('should calculate turnaround time when departure is set', async () => {
        // Arrange - Complete VVE 41101 with departure
        const vves = await queryVesselVisitExecutions({ vvnId: 41101 });
        await updateVesselVisitExecution(vves[0].id, {
          berthingTime: '2026-04-01T08:30:00Z',
          unberthingTime: '2026-04-01T16:30:00Z',
          actualDepartureTime: '2026-04-01T17:00:00Z',
          userId: 'test-user',
          userName: 'Test User',
        });

        // Act
        const results = await queryVesselVisitExecutions({ vvnId: 41101 });

        // Assert - Turnaround time: 08:00 to 17:00 = 9 hours = 540 minutes
        expect(results[0].metrics.turnaroundTimeMinutes).toBe(540);
      });

      it('should calculate berth occupancy time', async () => {
        // Arrange - Set berthing and unberthing times
        const vves = await queryVesselVisitExecutions({ vvnId: 41101 });
        await updateVesselVisitExecution(vves[0].id, {
          berthingTime: '2026-04-01T08:30:00Z',
          unberthingTime: '2026-04-01T16:00:00Z',
          userId: 'test-user',
          userName: 'Test User',
        });

        // Act
        const results = await queryVesselVisitExecutions({ vvnId: 41101 });

        // Assert - Berth occupancy: 08:30 to 16:00 = 7.5 hours = 450 minutes
        expect(results[0].metrics.berthOccupancyMinutes).toBe(450);
      });

      it('should calculate waiting time for berthing', async () => {
        // Arrange - Set arrival and berthing times
        const vves = await queryVesselVisitExecutions({ vvnId: 41101 });
        await updateVesselVisitExecution(vves[0].id, {
          berthingTime: '2026-04-01T09:00:00Z',
          userId: 'test-user',
          userName: 'Test User',
        });

        // Act
        const results = await queryVesselVisitExecutions({ vvnId: 41101 });

        // Assert - Waiting time: 08:00 to 09:00 = 1 hour = 60 minutes
        expect(results[0].metrics.waitingForBerthingMinutes).toBe(60);
      });

      it('should calculate departure delay metric', async () => {
        // Arrange - VVE 41101 has estimated departure at 18:00, set actual at 19:00
        const vves = await queryVesselVisitExecutions({ vvnId: 41101 });
        await updateVesselVisitExecution(vves[0].id, {
          actualDepartureTime: '2026-04-01T19:00:00Z',
          userId: 'test-user',
          userName: 'Test User',
        });

        // Act
        const results = await queryVesselVisitExecutions({ vvnId: 41101 });

        // Assert - Departure delay: 19:00 vs 18:00 = 60 min late
        expect(results[0].metrics.departureDelayMinutes).toBe(60);
      });
    });

    describe('Results ordering', () => {
      it('should return results sorted by actual arrival time (descending)', async () => {
        // Act
        const results = await queryVesselVisitExecutions({});

        // Assert - Should be sorted newest to oldest
        expect(results.length).toBeGreaterThan(1);
        for (let i = 1; i < results.length; i++) {
          const current = new Date(results[i].actualArrivalTime).getTime();
          const previous = new Date(results[i - 1].actualArrivalTime).getTime();
          expect(previous).toBeGreaterThanOrEqual(current);
        }
      });
    });
  });
});

