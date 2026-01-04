/**
 * Testes Funcionais de Caixa Opaca - Nível 1: SUT = Classe (Service)
 * 
 * Estes testes tratam o serviço de complementary tasks como uma caixa preta,
 * testando apenas as entradas e saídas públicas sem conhecimento da implementação interna.
 * 
 * SUT: ComplementaryTaskService (apenas métodos públicos)
 * Dependências: MongoDB em memória (via setup.ts)
 * 
 * User Story 4.1.15: Record and manage Complementary Tasks during vessel visits
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createTask,
  getTaskById,
  queryTasks,
  updateTask,
  deleteTask,
  getOngoingImpactingTasks,
  type CreateComplementaryTaskRequest,
  type UpdateComplementaryTaskRequest,
} from '@/services/complementaryTaskService';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';
import { VesselVisitExecutionModel } from '@/models/VesselVisitExecution';
import { v4 as uuid } from 'uuid';

describe('Complementary Task Service - Black Box Tests (SUT = Class)', () => {
  let testCategoryId: string;
  let testVveId: string;

  beforeEach(async () => {
    // Setup test data - category and VVE
    const category = await ComplementaryTaskCategoryModel.create({
      id: uuid(),
      code: 'CTC-TEST-001',
      name: 'Inspection',
      description: 'Vessel inspection tasks',
      categoryType: 'SafetyAndSecurity',
      isActive: true,
      createdByUserId: 'test-user',
      createdByName: 'Test User',
    });
    testCategoryId = category.id;

    const vve = await VesselVisitExecutionModel.create({
      id: uuid(),
      vvnId: 1001,
      vesselIdentifier: 'TEST-VESSEL-001',
      actualArrivalTime: new Date('2026-02-10T08:00:00Z'),
      actualDepartureTime: new Date('2026-02-25T18:00:00Z'),
      status: 'InProgress',
      createdByUserId: 'test-user',
      createdByName: 'Test User',
    });
    testVveId = vve.id;
  });

  describe('createTask - Input/Output behavior', () => {
    it('should create a task that runs in parallel with cargo operations', async () => {
      // Arrange - Input data for parallel task (e.g., inspection)
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Safety Team',
        startTime: '2026-02-12T10:00:00Z',
        endTime: '2026-02-12T12:00:00Z',
        impactsOperations: false, // Runs in parallel
        notes: 'Routine safety inspection',
        createdByUserId: 'user-123',
        createdByName: 'John Operator',
      };

      // Act - Execute public method
      const result = await createTask(input);

      // Assert - Verify output properties (black box)
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.categoryId).toBe(testCategoryId);
      expect(result.vveId).toBe(testVveId);
      expect(result.responsibleTeam).toBe('Safety Team');
      expect(result.impactsOperations).toBe(false);
      expect(result.completionStatus).toBe('Ongoing'); // Future task
      expect(result.notes).toBe('Routine safety inspection');
      expect(result.createdByUserId).toBe('user-123');
      expect(result.createdByName).toBe('John Operator');
    });

    it('should create a task that suspends cargo operations', async () => {
      // Arrange - Input data for task that impacts operations (e.g., maintenance)
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Maintenance Team',
        startTime: '2026-02-15T14:00:00Z', // Future date within VVE window
        endTime: '2026-02-15T16:00:00Z',
        impactsOperations: true, // Suspends cargo operations
        notes: 'Critical crane maintenance',
        createdByUserId: 'user-456',
        createdByName: 'Mary Supervisor',
      };

      // Act
      const result = await createTask(input);

      // Assert
      expect(result).toBeDefined();
      expect(result.impactsOperations).toBe(true);
      expect(result.completionStatus).toBe('Ongoing'); // Future task
      expect(result.responsibleTeam).toBe('Maintenance Team');
      expect(result.notes).toBe('Critical crane maintenance');
    });

    it('should create an ongoing task without end time', async () => {
      // Arrange - Ongoing task with no defined end time
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Cleaning Crew',
        startTime: '2026-02-11T09:00:00Z',
        // No endTime provided
        impactsOperations: false,
        createdByUserId: 'user-789',
        createdByName: 'Cleaning Manager',
      };

      // Act
      const result = await createTask(input);

      // Assert
      expect(result).toBeDefined();
      expect(result.endTime).toBeNull(); // MongoDB returns null for missing fields
      expect(result.completionStatus).toBe('Ongoing');
    });

    it('should reject task with invalid time range (end before start)', async () => {
      // Arrange - Invalid time window
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-10T12:00:00Z',
        endTime: '2026-01-10T10:00:00Z', // Before start time
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('End time cannot be before start time');
    });

    it('should reject task with non-existent VVE', async () => {
      // Arrange - Invalid VVE reference
      const input: CreateComplementaryTaskRequest = {
        categoryId: testCategoryId,
        vveId: 'non-existent-vve-id',
        responsibleTeam: 'Test Team',
        startTime: '2026-01-10T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('VVE with ID non-existent-vve-id not found');
    });

    it('should reject task with non-existent category', async () => {
      // Arrange - Invalid category reference
      const input: CreateComplementaryTaskRequest = {
        categoryId: 'non-existent-category-id',
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-10T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('Category with ID non-existent-category-id not found');
    });

    it('should reject task with inactive category', async () => {
      // Arrange - Create inactive category
      const inactiveCategory = await ComplementaryTaskCategoryModel.create({
        id: uuid(),
        code: 'CTC-INACTIVE-001',
        name: 'Deprecated Category',
        description: 'Old category',
        categoryType: 'Other',
        isActive: false,
        createdByUserId: 'test-user',
        createdByName: 'Test User',
      });

      const input: CreateComplementaryTaskRequest = {
        categoryId: inactiveCategory.id,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-10T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act & Assert
      await expect(createTask(input)).rejects.toThrow('is not active');
    });
  });

  describe('getTaskById - Retrieval behavior', () => {

    it('should return null for non-existent task ID', async () => {
      // Act
      const result = await getTaskById('non-existent-id');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('updateTask - Modification behavior', () => {
    it('should update task completion status to Completed', async () => {
      // Arrange - Create an ongoing task
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: true,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      // Act - Mark as completed
      const update: UpdateComplementaryTaskRequest = {
        completionStatus: 'Completed',
        endTime: '2026-02-15T12:00:00Z',
      };
      const result = await updateTask(created.id, update);

      // Assert
      expect(result).toBeDefined();
      expect(result?.completionStatus).toBe('Completed');
      expect(result?.endTime).toBeDefined();
    });


    it('should return null when updating non-existent task', async () => {
      // Act
      const result = await updateTask('non-existent-id', { notes: 'Updated notes' });

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('deleteTask - Deletion behavior', () => {

    it('should return false when deleting non-existent task', async () => {
      // Act
      const result = await deleteTask('non-existent-id');

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('queryTasks - Filtering behavior', () => {
    beforeEach(async () => {
      // Create multiple tasks for filtering tests
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team A',
        startTime: '2026-02-11T08:00:00Z',
        endTime: '2026-02-11T09:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team B',
        startTime: '2026-02-16T10:00:00Z',
        impactsOperations: true,
        createdByUserId: 'user-002',
        createdByName: 'User 2',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team C',
        startTime: '2026-02-21T14:00:00Z',
        endTime: '2026-02-21T16:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-003',
        createdByName: 'User 3',
      });
    });

    it('should filter tasks by VVE ID', async () => {
      // Act
      const result = await queryTasks({ vveId: testVveId });

      // Assert
      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThanOrEqual(3);
      result.forEach(task => {
        expect(task.vveId).toBe(testVveId);
      });
    });

    it('should filter tasks by completion status', async () => {
      // Act
      const result = await queryTasks({ completionStatus: 'Ongoing' });

      // Assert
      expect(result).toBeDefined();
      result.forEach(task => {
        expect(task.completionStatus).toBe('Ongoing');
      });
    });

    it('should filter tasks by date range', async () => {
      // Act
      const result = await queryTasks({
        fromDate: '2026-02-15T00:00:00Z',
        toDate: '2026-02-22T00:00:00Z',
      });

      // Assert
      expect(result).toBeDefined();
      result.forEach(task => {
        expect(new Date(task.startTime).getTime()).toBeGreaterThanOrEqual(new Date('2026-02-15').getTime());
        expect(new Date(task.startTime).getTime()).toBeLessThanOrEqual(new Date('2026-02-22').getTime());
      });
    });

    it('should filter tasks that impact operations', async () => {
      // Act
      const result = await queryTasks({ impactsOperations: true });

      // Assert
      expect(result).toBeDefined();
      result.forEach(task => {
        expect(task.impactsOperations).toBe(true);
      });
    });

    it('should filter tasks by vessel identifier', async () => {
      // Act
      const result = await queryTasks({ vesselIdentifier: 'TEST-VESSEL-001' });

      // Assert
      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThanOrEqual(3);
    });
  });

});

