/**
 * Testes Funcionais de Caixa Opaca - Nível 2: SUT = Agregado (Service + Model)
 * 
 * Estes testes tratam o serviço e o modelo de dados como um agregado,
 * testando funcionalidades que envolvem múltiplas camadas (service + persistence)
 * mas ainda tratando tudo como caixa preta - testando comportamentos e não implementação.
 * 
 * SUT: ComplementaryTaskService + ComplementaryTaskModel (2+ camadas)
 * Foco: Validações de negócio, consistência de dados, regras de domínio
 * 
 * User Story 4.1.15: Record and manage Complementary Tasks during vessel visits
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createTask,
  updateTask,
  queryTasks,
  getOngoingImpactingTasks,
  type CreateComplementaryTaskRequest,
  type UpdateComplementaryTaskRequest,
} from '@/services/complementaryTaskService';
import { ComplementaryTaskModel } from '@/models/ComplementaryTask';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';
import { VesselVisitExecutionModel } from '@/models/VesselVisitExecution';
import { v4 as uuid } from 'uuid';

describe('Complementary Task Service + Model - Black Box Tests (SUT = Aggregate)', () => {
  let testCategoryId: string;
  let testVveId: string;
  let testVveArrival: Date;
  let testVveDeparture: Date;

  beforeEach(async () => {
    // Setup test data
    const category = await ComplementaryTaskCategoryModel.create({
      id: uuid(),
      code: 'CTC-AGG-001',
      name: 'Maintenance',
      description: 'Equipment maintenance tasks',
      categoryType: 'Maintenance',
      isActive: true,
      createdByUserId: 'test-user',
      createdByName: 'Test User',
    });
    testCategoryId = category.id;

    testVveArrival = new Date('2025-12-01T06:00:00Z');   // Past date
    testVveDeparture = new Date('2026-03-31T20:00:00Z'); // Future date

    const vve = await VesselVisitExecutionModel.create({
      id: uuid(),
      vvnId: 2001,
      vesselIdentifier: 'AGG-VESSEL-001',
      actualArrivalTime: testVveArrival,
      actualDepartureTime: testVveDeparture,
      status: 'InProgress',
      createdByUserId: 'test-user',
      createdByName: 'Test User',
    });
    testVveId = vve.id;
  });

  describe('Business rule: Tasks must be within VVE time window', () => {
    it('should reject task starting before VVE arrival', async () => {
      // Arrange - Task starts before vessel arrives
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Early Team',
        startTime: '2025-11-30T23:00:00Z', // Before arrival at Dec 1
        endTime: '2025-12-01T08:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('cannot be before VVE arrival');
    });

    it('should reject task ending after VVE departure', async () => {
      // Arrange - Task ends after vessel departs
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Late Team',
        startTime: '2026-03-31T18:00:00Z',
        endTime: '2026-04-01T02:00:00Z', // After departure at Mar 31 20:00
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('cannot be after VVE departure');
    });

    it('should accept task within VVE time window', async () => {
      // Arrange - Task properly within VVE window
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Proper Team',
        startTime: '2026-01-15T10:00:00Z',
        endTime: '2026-01-15T14:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const result = await createTask(input);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
    });
  });

  describe('Business rule: Automatic status determination based on time', () => {
    it('should set status to Completed when end time is in the past', async () => {
      // Arrange - Create task with past end time (before current date Jan 4, 2026)
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Past Team',
        startTime: '2025-12-10T10:00:00Z',  // Past date
        endTime: '2025-12-10T12:00:00Z',    // Past date
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const result = await createTask(input);

      // Assert - Service should automatically set status based on time
      expect(result.completionStatus).toBe('Completed');
    });

    it('should set status to Ongoing when end time is in the future', async () => {
      // Arrange - Create task with future end time
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Future Team',
        startTime: '2026-02-12T10:00:00Z',
        endTime: '2026-02-12T12:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const result = await createTask(input);

      // Assert
      expect(result.completionStatus).toBe('Ongoing');
    });
  });

  describe('Data persistence and retrieval across layers', () => {
    it('should persist all task fields correctly to database', async () => {
      // Arrange
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Persistence Test Team',
        startTime: '2026-01-15T10:00:00Z',
        endTime: '2026-01-15T12:00:00Z',
        impactsOperations: true,
        notes: 'Testing data persistence',
        createdByUserId: 'persist-user-123',
        createdByName: 'Persist User',
      };

      // Act - Create via service
      const created = await createTask(input);

      // Assert - Retrieve directly from model to verify persistence
      const persisted = await ComplementaryTaskModel.findOne({ id: created.id });
      expect(persisted).toBeDefined();
      expect(persisted?.categoryId).toBe(testCategoryId);
      expect(persisted?.vveId).toBe(testVveId);
      expect(persisted?.responsibleTeam).toBe('Persistence Test Team');
      expect(persisted?.impactsOperations).toBe(true);
      expect(persisted?.notes).toBe('Testing data persistence');
      expect(persisted?.createdByUserId).toBe('persist-user-123');
      expect(persisted?.createdByName).toBe('Persist User');
    });

    it('should maintain data integrity when updating task through service', async () => {
      // Arrange
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Original Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        notes: 'Original notes',
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      // Act - Update through service
      const update: UpdateComplementaryTaskRequest = {
        responsibleTeam: 'Updated Team',
        notes: 'Updated notes',
        impactsOperations: true,
      };
      await updateTask(created.id, update);

      // Assert - Verify at model layer
      const persisted = await ComplementaryTaskModel.findOne({ id: created.id });
      expect(persisted?.responsibleTeam).toBe('Updated Team');
      expect(persisted?.notes).toBe('Updated notes');
      expect(persisted?.impactsOperations).toBe(true);
      // Original fields should remain unchanged
      expect(persisted?.categoryId).toBe(testCategoryId);
      expect(persisted?.vveId).toBe(testVveId);
    });

    it('should update timestamps automatically on save', async () => {
      // Arrange
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      const originalUpdatedAt = created.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));

      // Act - Update task
      await updateTask(created.id, { notes: 'Timestamp test' });

      // Assert
      const updated = await ComplementaryTaskModel.findOne({ id: created.id });
      expect(updated?.updatedAt.getTime()).toBeGreaterThan(new Date(originalUpdatedAt).getTime());
    });
  });

  describe('Complex query scenarios across multiple tasks', () => {
    beforeEach(async () => {
      // Create a diverse set of tasks
      // Task 1: Ongoing, impacts operations
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Critical Team',
        startTime: '2026-02-20T08:00:00Z',
        impactsOperations: true,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      // Task 2: Completed, impacted operations
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Maintenance Team',
        startTime: '2025-12-10T10:00:00Z',
        endTime: '2025-12-10T12:00:00Z',
        impactsOperations: true,
        createdByUserId: 'user-002',
        createdByName: 'User 2',
      });

      // Task 3: Ongoing, runs in parallel
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Inspection Team',
        startTime: '2026-02-20T09:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-003',
        createdByName: 'User 3',
      });

      // Task 4: Completed, ran in parallel
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Cleaning Team',
        startTime: '2025-12-10T14:00:00Z',
        endTime: '2025-12-10T15:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-004',
        createdByName: 'User 4',
      });
    });

    it('should correctly identify all ongoing tasks that impact operations', async () => {
      // Act
      const impactingTasks = await getOngoingImpactingTasks();

      // Assert
      expect(impactingTasks.length).toBeGreaterThanOrEqual(1);
      impactingTasks.forEach(task => {
        expect(task.completionStatus).toBe('Ongoing');
        expect(task.impactsOperations).toBe(true);
      });
    });

    it('should filter tasks by multiple criteria simultaneously', async () => {
      // Act - Query ongoing tasks for specific VVE
      const result = await queryTasks({
        vveId: testVveId,
        completionStatus: 'Ongoing',
      });

      // Assert
      expect(result.length).toBeGreaterThanOrEqual(2);
      result.forEach(task => {
        expect(task.vveId).toBe(testVveId);
        expect(task.completionStatus).toBe('Ongoing');
      });
    });

    it('should properly sort tasks by start time in descending order', async () => {
      // Act
      const allTasks = await queryTasks({ vveId: testVveId });

      // Assert - Should be sorted newest first
      expect(allTasks.length).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < allTasks.length - 1; i++) {
        const current = new Date(allTasks[i].startTime).getTime();
        const next = new Date(allTasks[i + 1].startTime).getTime();
        expect(current).toBeGreaterThanOrEqual(next);
      }
    });
  });

  describe('Business rule: Category validation and status checking', () => {
    it('should enforce active category requirement at service layer', async () => {
      // Arrange - Create inactive category
      const inactiveCategory = await ComplementaryTaskCategoryModel.create({
        id: uuid(),
        code: 'CTC-OBSOLETE-001',
        name: 'Obsolete Category',
        description: 'No longer used',
        categoryType: 'Other',
        isActive: false,
        createdByUserId: 'admin',
        createdByName: 'Admin',
      });

      const input: CreateComplementaryTaskRequest = {
        categoryId: inactiveCategory.id,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('is not active');
    });

    it('should validate category exists before creating task', async () => {
      // Arrange
      const input: CreateComplementaryTaskRequest = {
        categoryId: 'completely-fake-id',
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('Category with ID completely-fake-id not found');
    });
  });

  describe('Business rule: Task time window validation on update', () => {

    it('should prevent setting end time before start time during update', async () => {
      // Arrange
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T12:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      // Act & Assert
      await expect(updateTask(created.id, {
        endTime: '2026-01-15T10:00:00Z', // Before start time
      })).rejects.toThrow('End time cannot be before start time');
    });
  });

  describe('Correlation between tasks and vessel visits', () => {
    it('should link tasks to correct VVE across multiple vessels', async () => {
      // Arrange - Create second VVE
      const vve2 = await VesselVisitExecutionModel.create({
        id: uuid(),
        vvnId: 2002,
        vesselIdentifier: 'AGG-VESSEL-002',
        actualArrivalTime: new Date('2026-01-16T08:00:00Z'),
        actualDepartureTime: new Date('2026-01-16T20:00:00Z'),
        status: 'InProgress',
        createdByUserId: 'test-user',
        createdByName: 'Test User',
      });

      // Create tasks for both vessels
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Vessel 1 Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: vve2.id,
        responsibleTeam: 'Vessel 2 Team',
        startTime: '2026-01-16T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-002',
        createdByName: 'User 2',
      });

      // Act - Query tasks for each VVE
      const vessel1Tasks = await queryTasks({ vveId: testVveId });
      const vessel2Tasks = await queryTasks({ vveId: vve2.id });

      // Assert - Tasks should be properly segregated
      expect(vessel1Tasks.every(t => t.vveId === testVveId)).toBe(true);
      expect(vessel2Tasks.every(t => t.vveId === vve2.id)).toBe(true);
      expect(vessel1Tasks.some(t => t.responsibleTeam === 'Vessel 1 Team')).toBe(true);
      expect(vessel2Tasks.some(t => t.responsibleTeam === 'Vessel 2 Team')).toBe(true);
    });
  });
});

