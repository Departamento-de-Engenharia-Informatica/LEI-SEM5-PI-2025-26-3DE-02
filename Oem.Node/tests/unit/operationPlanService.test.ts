/**
 * Testes Funcionais de Caixa Opaca - Nível 1: SUT = Classe (Service)
 * 
 * Estes testes tratam o serviço de operation plans como uma caixa preta,
 * testando apenas as entradas e saídas públicas sem conhecimento da implementação interna.
 * 
 * SUT: OperationPlanService (apenas métodos públicos)
 * Dependências: MongoDB em memória (via setup.ts)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createOperationPlan,
  getOperationPlan,
  queryOperationPlans,
  deleteOperationPlan,
  type CreateOperationPlanRequest,
} from '@/services/operationPlanService';

describe('Operation Plan Service - Black Box Tests (SUT = Class)', () => {
  describe('createOperationPlan - Input/Output behavior', () => {
    it('should create a plan with valid inputs and return a complete plan object', async () => {
      // Arrange - Input data
      const input: CreateOperationPlanRequest = {
        vvnId: 'VVN-001',
        targetDate: '2026-01-15',
        algorithm: 'genetic',
        notes: 'Test plan creation',
        createdByUserId: 'user-123',
        createdByName: 'Test User',
        tasks: [
          {
            vvnId: 'VVN-001',
            vesselId: 'IMO1234567',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-A1',
            startWindow: '2026-01-15T08:00:00Z',
            endWindow: '2026-01-15T12:00:00Z',
            remarks: 'First task',
            resources: [
              {
                resourceId: 'crane-001',
                resourceType: 'Crane',
                startWindow: '2026-01-15T08:00:00Z',
                endWindow: '2026-01-15T12:00:00Z',
                metadata: 'Main crane',
              },
            ],
          },
        ],
      };

      // Act - Execute public method
      const result = await createOperationPlan(input);

      // Assert - Verify output properties (black box)
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.vvnId).toBe('VVN-001');
      expect(result.algorithm).toBe('genetic');
      expect(result.status).toBe('Draft');
      expect(result.createdByUserId).toBe('user-123');
      expect(result.createdByName).toBe('Test User');
      expect(result.tasks).toHaveLength(1);
      expect(result.tasks[0].operationType).toBe('Loading');
      expect(result.tasks[0].resources).toHaveLength(1);
    });

    it('should handle empty tasks array and create plan without tasks', async () => {
      // Arrange
      const input: CreateOperationPlanRequest = {
        vvnId: 'VVN-002',
        targetDate: '2026-01-16',
        algorithm: 'heuristic',
        createdByUserId: 'user-456',
        createdByName: 'Another User',
        tasks: [],
      };

      // Act
      const result = await createOperationPlan(input);

      // Assert - Output validation
      expect(result).toBeDefined();
      expect(result.tasks).toHaveLength(0);
      expect(result.vvnId).toBe('VVN-002');
    });

    it('should merge tasks when creating plan with same targetDate and algorithm', async () => {
      // Arrange - First plan
      const firstPlan: CreateOperationPlanRequest = {
        vvnId: 'VVN-003',
        targetDate: '2026-01-17',
        algorithm: 'heuristic',
        createdByUserId: 'user-789',
        createdByName: 'Merge User',
        tasks: [
          {
            vvnId: 'VVN-003',
            vesselId: 'IMO7777777',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-B1',
            startWindow: '2026-01-17T09:00:00Z',
            endWindow: '2026-01-17T11:00:00Z',
            resources: [],
          },
        ],
      };

      // Act - Create first plan
      const firstResult = await createOperationPlan(firstPlan);

      // Arrange - Second plan with same date/algorithm/user
      const secondPlan: CreateOperationPlanRequest = {
        ...firstPlan,
        tasks: [
          {
            vvnId: 'VVN-003',
            vesselId: 'IMO8888888',
            sequenceNo: 2,
            operationType: 'Loading',
            location: 'Dock-B2',
            startWindow: '2026-01-17T13:00:00Z',
            endWindow: '2026-01-17T15:00:00Z',
            resources: [],
          },
        ],
      };

      // Act - Create second plan (should merge)
      const secondResult = await createOperationPlan(secondPlan);

      // Assert - Verify merging behavior (output only)
      expect(secondResult.id).toBe(firstResult.id); // Same plan
      expect(secondResult.tasks).toHaveLength(2); // Merged tasks
    });
  });

  describe('getOperationPlan - Retrieval behavior', () => {
    it('should retrieve existing plan by ID with all data', async () => {
      // Arrange - Create a plan first
      const input: CreateOperationPlanRequest = {
        vvnId: 'VVN-100',
        targetDate: '2026-01-20',
        algorithm: 'genetic',
        createdByUserId: 'user-get-1',
        createdByName: 'Get User',
        tasks: [
          {
            vvnId: 'VVN-100',
            vesselId: 'IMO1111111',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-C1',
            startWindow: '2026-01-20T10:00:00Z',
            endWindow: '2026-01-20T14:00:00Z',
            resources: [],
          },
        ],
      };
      const created = await createOperationPlan(input);

      // Act - Retrieve by ID
      const result = await getOperationPlan(created.id);

      // Assert - Verify output matches
      expect(result).toBeDefined();
      expect(result?.id).toBe(created.id);
      expect(result?.vvnId).toBe('VVN-100');
      expect(result?.tasks).toHaveLength(1);
    });

    it('should return null for non-existent plan ID', async () => {
      // Act
      const result = await getOperationPlan('non-existent-id-12345');

      // Assert - Expected null output
      expect(result).toBeNull();
    });

    it('should sort tasks by startWindow in retrieved plan', async () => {
      // Arrange - Create plan with tasks in random order
      const input: CreateOperationPlanRequest = {
        vvnId: 'VVN-200',
        targetDate: '2026-01-21',
        algorithm: 'heuristic',
        createdByUserId: 'user-sort',
        createdByName: 'Sort User',
        tasks: [
          {
            vvnId: 'VVN-200',
            vesselId: 'IMO2222222',
            sequenceNo: 2,
            operationType: 'Loading',
            location: 'Dock-D2',
            startWindow: '2026-01-21T14:00:00Z', // Later
            endWindow: '2026-01-21T16:00:00Z',
            resources: [],
          },
          {
            vvnId: 'VVN-200',
            vesselId: 'IMO2222222',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-D1',
            startWindow: '2026-01-21T08:00:00Z', // Earlier
            endWindow: '2026-01-21T10:00:00Z',
            resources: [],
          },
        ],
      };
      const created = await createOperationPlan(input);

      // Act - Retrieve
      const result = await getOperationPlan(created.id);

      // Assert - Tasks should be sorted by startWindow
      expect(result?.tasks).toHaveLength(2);
      const firstTaskTime = new Date(result?.tasks[0].startWindow).getTime();
      const secondTaskTime = new Date(result?.tasks[1].startWindow).getTime();
      expect(firstTaskTime).toBeLessThan(secondTaskTime);
      expect(result?.tasks[0].operationType).toBe('Unloading'); // Earlier one first
    });
  });

  describe('queryOperationPlans - Search behavior', () => {
    beforeEach(async () => {
      // Setup - Create multiple plans for querying
      await createOperationPlan({
        vvnId: 'VVN-QUERY-1',
        targetDate: '2026-01-25',
        algorithm: 'genetic',
        createdByUserId: 'user-q1',
        createdByName: 'Query User 1',
        tasks: [],
      });

      await createOperationPlan({
        vvnId: 'VVN-QUERY-2',
        targetDate: '2026-01-26',
        algorithm: 'heuristic',
        createdByUserId: 'user-q2',
        createdByName: 'Query User 2',
        tasks: [],
      });

      await createOperationPlan({
        vvnId: 'VVN-QUERY-1',
        targetDate: '2026-01-27',
        algorithm: 'genetic',
        createdByUserId: 'user-q3',
        createdByName: 'Query User 3',
        tasks: [],
      });
    });

    it('should return all plans when no filters applied', async () => {
      // Act
      const result = await queryOperationPlans({});

      // Assert
      expect(result.length).toBeGreaterThanOrEqual(3);
    });

    it('should filter by exact targetDate', async () => {
      // Act
      const result = await queryOperationPlans({ targetDate: '2026-01-25' });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].vvnId).toBe('VVN-QUERY-1');
    });

    it('should filter by vvnId', async () => {
      // Act
      const result = await queryOperationPlans({ vvnId: 'VVN-QUERY-1' });

      // Assert
      expect(result).toHaveLength(2);
      expect(result.every((p) => p.vvnId === 'VVN-QUERY-1')).toBe(true);
    });

    it('should filter by date range', async () => {
      // Act
      const result = await queryOperationPlans({
        startDate: '2026-01-25',
        endDate: '2026-01-26',
      });

      // Assert
      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result.every((p) => {
        const date = new Date(p.targetDate);
        return date >= new Date('2026-01-25') && date <= new Date('2026-01-27');
      })).toBe(true);
    });

    it('should sort results by targetDate descending by default', async () => {
      // Act
      const result = await queryOperationPlans({});

      // Assert
      expect(result.length).toBeGreaterThan(0);
      for (let i = 0; i < result.length - 1; i++) {
        const current = new Date(result[i].targetDate);
        const next = new Date(result[i + 1].targetDate);
        expect(current.getTime()).toBeGreaterThanOrEqual(next.getTime());
      }
    });

    it('should apply custom sorting', async () => {
      // Act
      const result = await queryOperationPlans({
        sortBy: 'targetDate',
        sortOrder: 'asc',
      });

      // Assert
      expect(result.length).toBeGreaterThan(0);
      for (let i = 0; i < result.length - 1; i++) {
        const current = new Date(result[i].targetDate);
        const next = new Date(result[i + 1].targetDate);
        expect(current.getTime()).toBeLessThanOrEqual(next.getTime());
      }
    });
  });

  describe('deleteOperationPlan - Deletion behavior', () => {
    it('should delete existing plan and return true', async () => {
      // Arrange - Create plan
      const plan = await createOperationPlan({
        vvnId: 'VVN-DEL-1',
        targetDate: '2026-01-30',
        algorithm: 'genetic',
        createdByUserId: 'user-del',
        createdByName: 'Delete User',
        tasks: [],
      });

      // Act - Delete
      const deleted = await deleteOperationPlan(plan.id);

      // Assert - Verify deletion success
      expect(deleted).toBe(true);

      // Verify plan no longer exists
      const retrieved = await getOperationPlan(plan.id);
      expect(retrieved).toBeNull();
    });

    it('should return false when deleting non-existent plan', async () => {
      // Act
      const deleted = await deleteOperationPlan('non-existent-plan-xyz');

      // Assert
      expect(deleted).toBe(false);
    });
  });
});
