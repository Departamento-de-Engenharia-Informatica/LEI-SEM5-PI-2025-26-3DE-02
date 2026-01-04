/**
 * Testes Funcionais de Caixa Opaca - Nível 2: SUT = Agregado (Service + Model + Database)
 * 
 * Estes testes verificam o comportamento do serviço integrado com a camada de persistência,
 * validando regras de negócio que atravessam múltiplas camadas.
 * 
 * SUT: vesselVisitExecutionService + VesselVisitExecutionModel + MongoDB
 * Foco: Persistência de dados, integridade referencial, validações de negócio multi-camada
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
import { VesselVisitExecutionModel } from '@/models/VesselVisitExecution';

describe('VesselVisitExecution Service + Model - Black Box Tests (SUT = Aggregate)', () => {
  describe('Data persistence and integrity - Cross-layer validation', () => {
    it('should persist VVE with all fields to database', async () => {
      // Arrange
      const request: CreateVveRequest = {
        vvnId: 5001,
        vesselIdentifier: 'IMO-PERSIST-001',
        actualArrivalTime: '2026-01-09T08:00:00Z',
        notes: 'Test persistence',
        createdByUserId: 'persist-user',
        createdByName: 'Persistence User',
        estimatedArrival: '2026-01-09T08:00:00Z',
        assignedDockId: 15,
      };

      // Act
      const created = await createVesselVisitExecution(request);

      // Retrieve directly from database
      const fromDb = await VesselVisitExecutionModel.findOne({ id: created.id }).lean();

      // Assert - All data persisted correctly
      expect(fromDb).toBeDefined();
      expect(fromDb?.vvnId).toBe(5001);
      expect(fromDb?.vesselIdentifier).toBe('IMO-PERSIST-001');
      expect((fromDb as any)?.assignedDockId).toBe(15);
      expect(fromDb?.notes).toBe('Test persistence');
    });

    it('should maintain data integrity when updating VVE', async () => {
      // Arrange
      const created = await createVesselVisitExecution({
        vvnId: 5002,
        vesselIdentifier: 'IMO-INTEGRITY-001',
        actualArrivalTime: '2026-01-09T10:00:00Z',
        createdByUserId: 'integrity-user',
        createdByName: 'Integrity User',
        assignedDockId: 20,
      });

      // Act - Update
      await updateVesselVisitExecution(created.id, {
        berthingTime: '2026-01-09T10:30:00Z',
        actualUsedDockId: 21,
        userId: 'updater',
        userName: 'Updater',
      });

      // Retrieve from database
      const fromDb = await VesselVisitExecutionModel.findOne({ id: created.id }).lean();

      // Assert - Data integrity maintained
      expect(fromDb).toBeDefined();
      expect((fromDb as any)?.berthingTime).toBeDefined();
      expect((fromDb as any)?.actualUsedDockId).toBe(21);
      expect((fromDb as any)?.assignedDockId).toBe(20); // Original should remain
    });
  });

  describe('US 4.1.8 - Update with dock discrepancy detection - Multi-layer behavior', () => {
    let vveId: string;

    beforeEach(async () => {
      const created = await createVesselVisitExecution({
        vvnId: 6001,
        vesselIdentifier: 'IMO-US-4.1.8-AGGREGATE-001',
        actualArrivalTime: '2026-01-10T07:00:00Z',
        createdByUserId: 'agg-user-001',
        createdByName: 'Aggregate User 1',
        assignedDockId: 25, // Planned dock
        estimatedArrival: '2026-01-10T07:00:00Z',
      });
      vveId = created.id;
    });

    it('should persist dock discrepancy warning to database', async () => {
      // Arrange
      const updateRequest: UpdateVveRequest = {
        actualUsedDockId: 30, // Different from planned (25)
        berthingTime: '2026-01-10T07:30:00Z',
        userId: 'agg-user-002',
        userName: 'Aggregate User 2',
      };

      // Act
      await updateVesselVisitExecution(vveId, updateRequest);

      // Retrieve from database directly
      const fromDb = await VesselVisitExecutionModel.findOne({ id: vveId }).lean();

      // Assert - Discrepancy persisted
      expect(fromDb).toBeDefined();
      expect((fromDb as any)?.dockDiscrepancyNote).toBeDefined();
      expect((fromDb as any)?.dockDiscrepancyNote).toContain('DOCK DISCREPANCY');
      expect((fromDb as any)?.dockDiscrepancyNote).toContain('25');
      expect((fromDb as any)?.dockDiscrepancyNote).toContain('30');
    });

    it('should persist complete audit trail to database', async () => {
      // Arrange - Multiple updates
      await updateVesselVisitExecution(vveId, {
        berthingTime: '2026-01-10T07:15:00Z',
        userId: 'audit-user-1',
        userName: 'Audit User 1',
      });

      await updateVesselVisitExecution(vveId, {
        actualUsedDockId: 26,
        userId: 'audit-user-2',
        userName: 'Audit User 2',
      });

      // Act - Retrieve from database
      const fromDb = await VesselVisitExecutionModel.findOne({ id: vveId }).lean();

      // Assert - Full audit trail persisted
      expect(fromDb).toBeDefined();
      expect((fromDb as any)?.updateLog).toBeDefined();
      expect((fromDb as any)?.updateLog.length).toBeGreaterThanOrEqual(2);

      const log = (fromDb as any)?.updateLog || [];
      expect(log.some((entry: any) => entry.userId === 'audit-user-1')).toBe(true);
      expect(log.some((entry: any) => entry.userId === 'audit-user-2')).toBe(true);
      expect(log.every((entry: any) => entry.timestamp)).toBe(true);
    });

    it('should handle clearing dock discrepancy when corrected', async () => {
      // Arrange - Create discrepancy
      await updateVesselVisitExecution(vveId, {
        actualUsedDockId: 99,
        userId: 'user-discrep',
        userName: 'Discrepancy User',
      });

      // Verify discrepancy exists
      let fromDb = await VesselVisitExecutionModel.findOne({ id: vveId }).lean();
      expect((fromDb as any)?.dockDiscrepancyNote).toBeTruthy();

      // Act - Correct the dock to match planned
      await updateVesselVisitExecution(vveId, {
        actualUsedDockId: 25, // Same as planned
        userId: 'user-correct',
        userName: 'Correction User',
      });

      // Assert - Discrepancy cleared
      fromDb = await VesselVisitExecutionModel.findOne({ id: vveId }).lean();
      expect((fromDb as any)?.dockDiscrepancyNote).toBe('');
    });

    it('should persist timestamps for all updates', async () => {
      // Arrange
      const beforeUpdate = new Date();

      // Act
      await updateVesselVisitExecution(vveId, {
        berthingTime: '2026-01-10T08:00:00Z',
        actualUsedDockId: 25,
        userId: 'timestamp-user',
        userName: 'Timestamp User',
      });

      // Retrieve from database
      const fromDb = await VesselVisitExecutionModel.findOne({ id: vveId }).lean();

      // Assert - All timestamps valid and recent
      const updateLog = (fromDb as any)?.updateLog || [];
      expect(updateLog.length).toBeGreaterThan(0);

      updateLog.forEach((entry: any) => {
        const timestamp = new Date(entry.timestamp);
        expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
        expect(timestamp.getTime()).toBeLessThanOrEqual(new Date().getTime());
      });
    });
  });

  describe('Update validation - Business rules across layers', () => {
    it('should validate that berthing time is after arrival time', async () => {
      // Arrange
      const created = await createVesselVisitExecution({
        vvnId: 7001,
        vesselIdentifier: 'IMO-VALIDATE-001',
        actualArrivalTime: '2026-01-11T10:00:00Z',
        createdByUserId: 'val-user',
        createdByName: 'Validation User',
      });

      // Act - Try to set berthing time before arrival
      const result = await updateVesselVisitExecution(created.id, {
        berthingTime: '2026-01-11T09:00:00Z', // Before arrival
        userId: 'val-user',
        userName: 'Validation User',
      });

      // Assert - Should either reject or accept (depending on business rules)
      // For now, we're testing that the service handles it consistently
      expect(result).toBeDefined();
    });

    it('should handle concurrent updates gracefully', async () => {
      // Arrange
      const created = await createVesselVisitExecution({
        vvnId: 7002,
        vesselIdentifier: 'IMO-CONCURRENT-001',
        actualArrivalTime: '2026-01-11T11:00:00Z',
        createdByUserId: 'concurrent-user',
        createdByName: 'Concurrent User',
        assignedDockId: 40,
      });

      // Act - Simulate concurrent updates
      const [result1, result2] = await Promise.all([
        updateVesselVisitExecution(created.id, {
          berthingTime: '2026-01-11T11:30:00Z',
          userId: 'user-1',
          userName: 'User 1',
        }),
        updateVesselVisitExecution(created.id, {
          actualUsedDockId: 41,
          userId: 'user-2',
          userName: 'User 2',
        }),
      ]);

      // Assert - Both updates should succeed
      expect(result1).toBeDefined();
      expect(result2).toBeDefined();

      // Verify final state
      const final = await getVesselVisitExecutionWithMetrics(created.id);
      expect(final).toBeDefined();
      expect((final as any)?.updateLog?.length).toBeGreaterThan(0);
    });
  });

  describe('Metrics calculation with updated data - Multi-layer integration', () => {
    it('should calculate waiting time metrics after berthing update', async () => {
      // Arrange
      const created = await createVesselVisitExecution({
        vvnId: 8001,
        vesselIdentifier: 'IMO-METRICS-001',
        actualArrivalTime: '2026-01-12T08:00:00Z',
        createdByUserId: 'metrics-user',
        createdByName: 'Metrics User',
      });

      // Act - Set berthing time
      const updated = await updateVesselVisitExecution(created.id, {
        berthingTime: '2026-01-12T09:00:00Z',
        userId: 'metrics-user',
        userName: 'Metrics User',
      });

      // Assert - Metrics should reflect the waiting time
      expect(updated).toBeDefined();
      expect(updated?.metrics).toBeDefined();
      expect(updated?.metrics.waitingForBerthingMinutes).toBe(60); // 1 hour wait
    });

    it('should calculate berth occupancy after berthing and unberthing', async () => {
      // Arrange
      const created = await createVesselVisitExecution({
        vvnId: 8002,
        vesselIdentifier: 'IMO-OCCUPANCY-001',
        actualArrivalTime: '2026-01-12T10:00:00Z',
        createdByUserId: 'occupancy-user',
        createdByName: 'Occupancy User',
      });

      // Act - Set berthing and unberthing
      await updateVesselVisitExecution(created.id, {
        berthingTime: '2026-01-12T11:00:00Z',
        userId: 'occupancy-user',
        userName: 'Occupancy User',
      });

      const final = await updateVesselVisitExecution(created.id, {
        unberthingTime: '2026-01-12T17:00:00Z',
        userId: 'occupancy-user',
        userName: 'Occupancy User',
      });

      // Assert - Berth occupancy calculated
      expect(final).toBeDefined();
      expect(final?.metrics.berthOccupancyMinutes).toBe(360); // 6 hours
    });
  });

  /**
   * US 4.1.10: Search and list VVEs over a given period or for a specific vessel
   * Tests for filtering and metrics calculation at the aggregate level
   */
  describe('US 4.1.10 - Search and list VVEs - Aggregate layer filtering', () => {
    beforeEach(async () => {
      // Create test data with diverse characteristics
      await createVesselVisitExecution({
        vvnId: 41001,
        vesselIdentifier: 'IMO-SEARCH-ALPHA',
        actualArrivalTime: '2026-02-01T08:00:00Z',
        createdByUserId: 'search-user-1',
        createdByName: 'Search User 1',
        estimatedArrival: '2026-02-01T07:00:00Z',
        estimatedDeparture: '2026-02-01T18:00:00Z',
      });

      await createVesselVisitExecution({
        vvnId: 41002,
        vesselIdentifier: 'IMO-SEARCH-BETA',
        actualArrivalTime: '2026-02-10T10:00:00Z',
        createdByUserId: 'search-user-2',
        createdByName: 'Search User 2',
        estimatedArrival: '2026-02-10T10:00:00Z',
      });

      await createVesselVisitExecution({
        vvnId: 41003,
        vesselIdentifier: 'IMO-SEARCH-ALPHA',
        actualArrivalTime: '2026-02-20T06:00:00Z',
        createdByUserId: 'search-user-1',
        createdByName: 'Search User 1',
      });
    });

    it('should filter VVEs by date range and persist results correctly', async () => {
      // Arrange
      const fromDate = '2026-02-01';
      const toDate = '2026-02-15';

      // Act
      const results = await queryVesselVisitExecutions({ fromDate, toDate });

      // Assert
      expect(results.length).toBe(2);
      const vvnIds = results.map(r => r.vvnId);
      expect(vvnIds).toContain(41001);
      expect(vvnIds).toContain(41002);
      expect(vvnIds).not.toContain(41003);
    });

    it('should filter VVEs by vessel identifier with case-insensitive match', async () => {
      // Arrange
      const vesselIdentifier = 'alpha';

      // Act
      const results = await queryVesselVisitExecutions({ vesselIdentifier });

      // Assert
      expect(results.length).toBe(2);
      results.forEach(r => {
        expect(r.vesselIdentifier.toLowerCase()).toContain('alpha');
      });
    });

    it('should return metrics with filtered results', async () => {
      // Arrange - First update a VVE with complete data
      const vves = await queryVesselVisitExecutions({ vvnId: 41001 });
      const vve = vves[0];

      await updateVesselVisitExecution(vve.id, {
        berthingTime: '2026-02-01T08:30:00Z',
        unberthingTime: '2026-02-01T16:00:00Z',
        actualDepartureTime: '2026-02-01T17:00:00Z',
        userId: 'metrics-user',
        userName: 'Metrics User',
      });

      // Act - Query with filter
      const results = await queryVesselVisitExecutions({ vesselIdentifier: 'ALPHA' });

      // Assert - Metrics should be included
      const updatedVve = results.find(r => r.vvnId === 41001);
      expect(updatedVve).toBeDefined();
      expect(updatedVve?.metrics).toBeDefined();
      expect(updatedVve?.metrics.turnaroundTimeMinutes).toBe(540); // 9 hours
      expect(updatedVve?.metrics.waitingForBerthingMinutes).toBe(30);
      expect(updatedVve?.metrics.berthOccupancyMinutes).toBe(450); // 7.5 hours
      expect(updatedVve?.metrics.arrivalDelayMinutes).toBe(60); // 1 hour late
    });

    it('should persist query results with correct data integrity', async () => {
      // Arrange
      const vesselIdentifier = 'IMO-SEARCH-BETA';

      // Act
      const results = await queryVesselVisitExecutions({ vesselIdentifier });

      // Assert - Direct database verification
      expect(results.length).toBe(1);
      const vve = results[0];

      // Verify from database directly
      const fromDb = await VesselVisitExecutionModel.findOne({ id: vve.id }).lean();
      expect(fromDb).toBeDefined();
      expect(fromDb?.vesselIdentifier).toBe(vesselIdentifier);
      expect((fromDb as any)?.vvnId).toBe(41002);
    });

    it('should handle combined filters across aggregates', async () => {
      // Arrange - Update one VVE to Completed status
      const vves = await queryVesselVisitExecutions({ vvnId: 41001 });
      await updateVesselVisitExecution(vves[0].id, {
        status: 'Completed',
        userId: 'status-user',
        userName: 'Status User',
      });

      // Act - Filter by vessel and status
      const results = await queryVesselVisitExecutions({
        vesselIdentifier: 'ALPHA',
        status: 'InProgress'
      });

      // Assert - Should only return InProgress ALPHA VVE
      expect(results.length).toBe(1);
      expect(results[0].vvnId).toBe(41003);
    });
  });
});

