/**
 * Testes Funcionais de Caixa Opaca - Nível 3: SUT = Aplicação (Controller + Service + Model)
 * 
 * Estes testes tratam toda a aplicação (controller, service, model) como uma unidade,
 * testando o comportamento end-to-end da aplicação internamente, mas sem fazer chamadas HTTP reais.
 * Simula requisições mas executa o código diretamente.
 * 
 * SUT: Controller + Service + Model (aplicação completa internamente)
 * Foco: Comportamento da aplicação, fluxo de dados através das camadas, validações
 * 
 * User Story 4.1.15: Record and manage Complementary Tasks during vessel visits
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import * as controller from '@/controllers/complementaryTaskController';
import { createTask } from '@/services/complementaryTaskService';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';
import { VesselVisitExecutionModel } from '@/models/VesselVisitExecution';
import { v4 as uuid } from 'uuid';

describe('Complementary Task Application - Black Box Tests (SUT = Application)', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let jsonSpy: ReturnType<typeof vi.fn>;
  let statusSpy: ReturnType<typeof vi.fn>;
  let sendSpy: ReturnType<typeof vi.fn>;
  
  let testCategoryId: string;
  let testVveId: string;

  beforeEach(async () => {
    // Setup mock request/response/next
    jsonSpy = vi.fn();
    statusSpy = vi.fn().mockReturnThis();
    sendSpy = vi.fn();

    mockReq = {
      body: {},
      params: {},
      query: {},
      headers: {},
    };

    mockRes = {
      json: jsonSpy as any,
      status: statusSpy as any,
      send: sendSpy as any,
    };

    mockNext = vi.fn();

    // Setup test data
    const category = await ComplementaryTaskCategoryModel.create({
      id: uuid(),
      code: 'CTC-APP-001',
      name: 'Safety Inspection',
      description: 'Safety related inspections',
      categoryType: 'SafetyAndSecurity',
      isActive: true,
      createdByUserId: 'admin',
      createdByName: 'Admin User',
    });
    testCategoryId = category.id;

    const vve = await VesselVisitExecutionModel.create({
      id: uuid(),
      vvnId: 3001,
      vesselIdentifier: 'APP-VESSEL-001',
      actualArrivalTime: new Date('2025-12-01T08:00:00Z'),
      actualDepartureTime: new Date('2026-03-31T18:00:00Z'),
      status: 'InProgress',
      createdByUserId: 'operator',
      createdByName: 'Operator User',
    });
    testVveId = vve.id;
  });

  describe('Create complementary task - Application flow', () => {
    it('should create task through controller with all layers working', async () => {
      // Arrange - Simulate HTTP request for task that runs in parallel
      mockReq.body = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Safety Team Alpha',
        startTime: '2026-02-15T10:00:00Z',
        endTime: '2026-02-15T11:00:00Z',
        impactsOperations: false, // Runs in parallel
        notes: 'Routine safety inspection of cargo area',
        createdByUserId: 'app-user-001',
        createdByName: 'Application Test User',
      };

      // Act - Execute through controller
      await controller.handleCreateTask(mockReq as Request, mockRes as Response);

      // Assert - Verify response
      expect(statusSpy).toHaveBeenCalledWith(201);
      expect(jsonSpy).toHaveBeenCalled();
      
      const response = jsonSpy.mock.calls[0][0];
      expect(response.id).toBeDefined();
      expect(response.categoryId).toBe(testCategoryId);
      expect(response.vveId).toBe(testVveId);
      expect(response.responsibleTeam).toBe('Safety Team Alpha');
      expect(response.impactsOperations).toBe(false);
      expect(response.notes).toBe('Routine safety inspection of cargo area');
      expect(response.createdByUserId).toBe('app-user-001');
      expect(response.createdByName).toBe('Application Test User');
    });

    it('should create task that suspends cargo operations', async () => {
      // Arrange - Task that impacts operations
      mockReq.body = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Maintenance Team',
        startTime: '2026-02-15T12:00:00Z',
        endTime: '2026-02-15T14:00:00Z',
        impactsOperations: true, // Suspends operations
        notes: 'Critical crane maintenance - cargo ops suspended',
        createdByUserId: 'maintenance-supervisor',
        createdByName: 'Maintenance Supervisor',
      };

      // Act
      await controller.handleCreateTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(201);
      const response = jsonSpy.mock.calls[0][0];
      expect(response.impactsOperations).toBe(true);
      expect(response.responsibleTeam).toBe('Maintenance Team');
    });

    it('should validate required fields at controller level', async () => {
      // Arrange - Missing required field: categoryId
      mockReq.body = {
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
        // Missing categoryId
      };

      // Act
      await controller.handleCreateTask(mockReq as Request, mockRes as Response);

      // Assert - Should return 400 Bad Request
      expect(statusSpy).toHaveBeenCalledWith(400);
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toContain('Missing required fields');
    });

    it('should validate impactsOperations field is provided', async () => {
      // Arrange - Missing impactsOperations field
      mockReq.body = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T10:00:00Z',
        createdByUserId: 'user-001',
        createdByName: 'Test User',
        // Missing impactsOperations
      };

      // Act
      await controller.handleCreateTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(400);
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toContain('impactsOperations');
    });

    it('should handle service-level validation errors gracefully', async () => {
      // Arrange - Invalid time range
      mockReq.body = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T14:00:00Z',
        endTime: '2026-02-15T12:00:00Z', // Before start time
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      await controller.handleCreateTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(400);
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toContain('End time cannot be before start time');
    });
  });

  describe('Get task by ID - Application flow', () => {
    it('should retrieve task through all layers', async () => {
      // Arrange - Create a task first
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Retrieval Test Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      mockReq.params = { id: created.id };

      // Act
      await controller.handleGetTaskById(mockReq as Request, mockRes as Response);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(response.id).toBe(created.id);
      expect(response.responsibleTeam).toBe('Retrieval Test Team');
    });

    it('should return 404 when task not found', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent-id' };

      // Act
      await controller.handleGetTaskById(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(404);
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toBe('Task not found');
    });
  });

  describe('Query tasks - Application flow with filtering', () => {
    beforeEach(async () => {
      // Create multiple tasks for filtering
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team A',
        startTime: '2026-02-15T09:00:00Z',
        endTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team B',
        startTime: '2026-02-20T11:00:00Z',
        impactsOperations: true,
        createdByUserId: 'user-002',
        createdByName: 'User 2',
      });
    });

    it('should filter tasks by VVE ID through controller', async () => {
      // Arrange
      mockReq.query = { vveId: testVveId };

      // Act
      await controller.handleQueryTasks(mockReq as Request, mockRes as Response);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(response)).toBe(true);
      expect(response.length).toBeGreaterThanOrEqual(2);
      response.forEach((task: any) => {
        expect(task.vveId).toBe(testVveId);
      });
    });

    it('should filter tasks by completion status', async () => {
      // Arrange
      mockReq.query = { completionStatus: 'Ongoing' };

      // Act
      await controller.handleQueryTasks(mockReq as Request, mockRes as Response);

      // Assert
      const response = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(response)).toBe(true);
      response.forEach((task: any) => {
        expect(task.completionStatus).toBe('Ongoing');
      });
    });

    it('should filter tasks by impactsOperations flag', async () => {
      // Arrange - Query for tasks that impact operations
      mockReq.query = { impactsOperations: 'true' };

      // Act
      await controller.handleQueryTasks(mockReq as Request, mockRes as Response);

      // Assert
      const response = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(response)).toBe(true);
      response.forEach((task: any) => {
        expect(task.impactsOperations).toBe(true);
      });
    });

    it('should filter tasks by date range', async () => {
      // Arrange
      mockReq.query = {
        fromDate: '2026-02-14T00:00:00Z',
        toDate: '2026-02-16T00:00:00Z',
      };

      // Act
      await controller.handleQueryTasks(mockReq as Request, mockRes as Response);

      // Assert
      const response = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(response)).toBe(true);
      response.forEach((task: any) => {
        const startTime = new Date(task.startTime);
        expect(startTime.getTime()).toBeGreaterThanOrEqual(new Date('2026-02-14').getTime());
        expect(startTime.getTime()).toBeLessThanOrEqual(new Date('2026-02-16').getTime());
      });
    });

    it('should filter tasks by vessel identifier', async () => {
      // Arrange
      mockReq.query = { vesselIdentifier: 'APP-VESSEL-001' };

      // Act
      await controller.handleQueryTasks(mockReq as Request, mockRes as Response);

      // Assert
      const response = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(response)).toBe(true);
      expect(response.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Get ongoing impacting tasks - Highlighting feature', () => {
    beforeEach(async () => {
      // Create tasks with different statuses and impact levels
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Critical Team',
        startTime: '2026-02-20T10:00:00Z',
        impactsOperations: true, // Ongoing and impacts
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Normal Team',
        startTime: '2026-02-20T11:00:00Z',
        impactsOperations: false, // Ongoing but doesn't impact
        createdByUserId: 'user-002',
        createdByName: 'User 2',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Past Team',
        startTime: '2025-12-10T10:00:00Z',
        endTime: '2025-12-10T11:00:00Z',
        impactsOperations: true, // Completed, was impacting
        createdByUserId: 'user-003',
        createdByName: 'User 3',
      });
    });

    it('should return only ongoing tasks that impact operations', async () => {
      // Act
      await controller.handleGetOngoingImpactingTasks(mockReq as Request, mockRes as Response);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(response)).toBe(true);
      
      response.forEach((task: any) => {
        expect(task.completionStatus).toBe('Ongoing');
        expect(task.impactsOperations).toBe(true);
      });
    });
  });

  describe('Update task - Application flow', () => {
    it('should update task through all layers', async () => {
      // Arrange - Create task first
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Original Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        notes: 'Original notes',
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      mockReq.params = { id: created.id };
      mockReq.body = {
        responsibleTeam: 'Updated Team',
        notes: 'Updated notes',
        completionStatus: 'Completed',
        endTime: '2026-02-15T11:00:00Z',
      };

      // Act
      await controller.handleUpdateTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(response.responsibleTeam).toBe('Updated Team');
      expect(response.notes).toBe('Updated notes');
      expect(response.completionStatus).toBe('Completed');
    });

    it('should return 404 when updating non-existent task', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent-id' };
      mockReq.body = { notes: 'Updated notes' };

      // Act
      await controller.handleUpdateTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(404);
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toBe('Task not found');
    });

    it('should handle validation errors during update', async () => {
      // Arrange - Create task first
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T12:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      mockReq.params = { id: created.id };
      mockReq.body = {
        endTime: '2026-02-15T10:00:00Z', // Before start time
      };

      // Act
      await controller.handleUpdateTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(400);
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toContain('End time cannot be before start time');
    });
  });

  describe('Delete task - Application flow', () => {
    it('should delete task through all layers', async () => {
      // Arrange - Create task first
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'To Delete Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      });

      mockReq.params = { id: created.id };

      // Act
      await controller.handleDeleteTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(204);
      expect(sendSpy).toHaveBeenCalled();
    });

    it('should return 404 when deleting non-existent task', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent-id' };

      // Act
      await controller.handleDeleteTask(mockReq as Request, mockRes as Response);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(404);
      expect(jsonSpy).toHaveBeenCalled();
      const response = jsonSpy.mock.calls[0][0];
      expect(response.error).toBe('Task not found');
    });
  });

  describe('Complete workflow - Create, Query, Update, Delete', () => {
    it('should support full CRUD lifecycle through application', async () => {
      // Create
      mockReq.body = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Workflow Test Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: true,
        notes: 'Testing full workflow',
        createdByUserId: 'workflow-user',
        createdByName: 'Workflow User',
      };
      
      await controller.handleCreateTask(mockReq as Request, mockRes as Response);
      const created = jsonSpy.mock.calls[0][0];
      expect(created.id).toBeDefined();

      // Query
      mockReq.query = { vveId: testVveId };
      jsonSpy.mockClear();
      await controller.handleQueryTasks(mockReq as Request, mockRes as Response);
      const queried = jsonSpy.mock.calls[0][0];
      expect(queried.some((t: any) => t.id === created.id)).toBe(true);

      // Update
      mockReq.params = { id: created.id };
      mockReq.body = { 
        completionStatus: 'Completed',
        endTime: '2026-02-15T12:00:00Z'
      };
      jsonSpy.mockClear();
      await controller.handleUpdateTask(mockReq as Request, mockRes as Response);
      const updated = jsonSpy.mock.calls[0][0];
      expect(updated.completionStatus).toBe('Completed');

      // Delete
      statusSpy.mockClear();
      sendSpy.mockClear();
      await controller.handleDeleteTask(mockReq as Request, mockRes as Response);
      expect(statusSpy).toHaveBeenCalledWith(204);
    });
  });
});

