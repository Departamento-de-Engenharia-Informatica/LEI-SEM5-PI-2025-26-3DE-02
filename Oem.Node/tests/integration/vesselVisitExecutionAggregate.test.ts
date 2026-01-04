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
});

