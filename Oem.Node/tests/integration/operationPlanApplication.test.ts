/**
 * Testes Funcionais de Caixa Opaca - Nível 3: SUT = Aplicação (Controller + Service + Model)
 * 
 * Estes testes tratam toda a aplicação (controller, service, model) como uma unidade,
 * testando o comportamento end-to-end da aplicação internamente, mas sem fazer chamadas HTTP reais.
 * Simula requisições mas executa o código diretamente.
 * 
 * SUT: Controller + Service + Model (aplicação completa internamente)
 * Foco: Comportamento da aplicação, fluxo de dados através das camadas, validações
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import * as controller from '@/controllers/operationPlansController';
import { createOperationPlan } from '@/services/operationPlanService';
import axios from 'axios';

// Mock axios for external API calls
vi.mock('axios');

describe('Operation Plan Application - Black Box Tests (SUT = Application)', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let jsonSpy: ReturnType<typeof vi.fn>;
  let statusSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Setup mock request/response/next
    jsonSpy = vi.fn();
    statusSpy = vi.fn().mockReturnThis();

    mockReq = {
      body: {},
      params: {},
      query: {},
      headers: {},
    };

    mockRes = {
      json: jsonSpy,
      status: statusSpy,
      send: vi.fn(),
    };

    mockNext = vi.fn();

    // Mock external vessel visit API
    vi.mocked(axios.create).mockReturnValue({
      get: vi.fn().mockRejectedValue(new Error('Not found')),
    } as any);
  });

  describe('Create operation plan - Application flow', () => {
    it('should create plan through controller with all layers working', async () => {
      // Arrange - Simulate HTTP request
      mockReq.body = {
        vvnId: 'VVN-APP-001',
        targetDate: '2026-03-01',
        algorithm: 'genetic',
        notes: 'Application test plan',
        tasks: [
          {
            vvnId: 'VVN-APP-001',
            vesselId: 'IMO2020202',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-M1',
            startWindow: '2026-03-01T08:00:00Z',
            endWindow: '2026-03-01T10:00:00Z',
            resources: [],
          },
        ],
      };
      mockReq.headers = {
        'x-user-id': 'app-user-001',
        'x-user-name': 'Application Test User',
      };

      // Act - Execute through controller
      await controller.create(mockReq as Request, mockRes as Response, mockNext);

      // Assert - Response behavior (black box)
      expect(statusSpy).toHaveBeenCalledWith(201);
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.vvnId).toBe('VVN-APP-001');
      expect(result.algorithm).toBe('genetic');
      expect(result.status).toBe('Draft');
      expect(result.tasks).toHaveLength(1);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should extract user context from JWT bearer token', async () => {
      // Arrange - Simulate JWT authentication
      const payload = { sub: 'jwt-user-123', name: 'JWT User' };
      const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
      const fakeToken = `header.${base64Payload}.signature`;

      mockReq.headers = {
        authorization: `Bearer ${fakeToken}`,
      };
      mockReq.body = {
        vvnId: 'VVN-JWT-001',
        targetDate: '2026-03-02',
        algorithm: 'heuristic',
        tasks: [],
      };

      // Act
      await controller.create(mockReq as Request, mockRes as Response, mockNext);

      // Assert - User from JWT should be used
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.createdByUserId).toBe('jwt-user-123');
      expect(result.createdByName).toBe('JWT User');
    });

    it('should use default user when no auth provided', async () => {
      // Arrange - No authentication headers
      mockReq.headers = {};
      mockReq.body = {
        vvnId: 'VVN-ANON-001',
        targetDate: '2026-03-03',
        algorithm: 'genetic',
        tasks: [],
      };

      // Act
      await controller.create(mockReq as Request, mockRes as Response, mockNext);

      // Assert - Anonymous user
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.createdByUserId).toBe('anonymous');
    });

    it('should handle errors and pass to error handler middleware', async () => {
      // Arrange - Invalid data that causes error
      mockReq.body = null; // Will cause error in service

      // Act
      await controller.create(mockReq as Request, mockRes as Response, mockNext);

      // Assert - Error passed to next()
      expect(mockNext).toHaveBeenCalled();
      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('Query operation plans - Application filtering', () => {
    beforeEach(async () => {
      // Setup - Create test data
      await createOperationPlan({
        vvnId: 'VVN-QUERY-APP-1',
        targetDate: '2026-03-10',
        algorithm: 'genetic',
        createdByUserId: 'user-qa1',
        createdByName: 'Query App User 1',
        tasks: [],
      });

      await createOperationPlan({
        vvnId: 'VVN-QUERY-APP-2',
        targetDate: '2026-03-11',
        algorithm: 'heuristic',
        createdByUserId: 'user-qa2',
        createdByName: 'Query App User 2',
        tasks: [],
      });
    });

    it('should query plans through controller with filters', async () => {
      // Arrange
      mockReq.query = {
        vvnId: 'VVN-QUERY-APP-1',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.every((p: any) => p.vvnId === 'VVN-QUERY-APP-1')).toBe(true);
    });

    it('should handle complex query parameters', async () => {
      // Arrange
      mockReq.query = {
        startDate: '2026-03-10',
        endDate: '2026-03-11',
        sortBy: 'targetDate',
        sortOrder: 'asc',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Get plan by ID - Application retrieval', () => {
    it('should retrieve existing plan through controller', async () => {
      // Arrange - Create plan first
      const created = await createOperationPlan({
        vvnId: 'VVN-GET-APP',
        targetDate: '2026-03-15',
        algorithm: 'genetic',
        createdByUserId: 'user-ga',
        createdByName: 'Get App User',
        tasks: [],
      });

      mockReq.params = { id: created.id };

      // Act
      await controller.getById(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.id).toBe(created.id);
      expect(result.vvnId).toBe('VVN-GET-APP');
    });

    it('should return 404 for non-existent plan', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent-id' };

      // Act
      await controller.getById(mockReq as Request, mockRes as Response, mockNext);

      // Assert - 404 error passed to middleware
      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error.status).toBe(404);
    });
  });

  describe('Update plan - Application update flow', () => {
    it('should update plan through controller and track changes', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-UPD-APP',
        targetDate: '2026-03-20',
        algorithm: 'heuristic',
        notes: 'Original notes',
        createdByUserId: 'user-ua',
        createdByName: 'Update App User',
        tasks: [],
      });

      mockReq.params = { id: plan.id };
      mockReq.body = {
        status: 'Approved',
        notes: 'Updated notes',
        changeReason: 'Plan finalized',
      };
      mockReq.headers = {
        'x-user-id': 'approver-001',
        'x-user-name': 'Approver User',
      };

      // Act
      await controller.update(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.status).toBe('Approved');
      expect(result.notes).toBe('Updated notes');
      expect(result.changeLog).toHaveLength(1);
      expect(result.changeLog[0].reason).toBe('Plan finalized');
    });

    it('should return 409 conflict when resource conflicts detected', async () => {
      // Arrange - Create plan with resource
      const plan1 = await createOperationPlan({
        vvnId: 'VVN-CONFLICT-APP-1',
        targetDate: '2026-03-21',
        algorithm: 'genetic',
        createdByUserId: 'user-ca1',
        createdByName: 'Conflict App User 1',
        tasks: [
          {
            vvnId: 'VVN-CONFLICT-APP-1',
            vesselId: 'IMO3030303',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-N1',
            startWindow: '2026-03-21T08:00:00Z',
            endWindow: '2026-03-21T10:00:00Z',
            resources: [
              {
                resourceId: 'crane-app-conflict',
                resourceType: 'Crane',
                startWindow: '2026-03-21T08:00:00Z',
                endWindow: '2026-03-21T10:00:00Z',
              },
            ],
          },
        ],
      });

      const plan2 = await createOperationPlan({
        vvnId: 'VVN-CONFLICT-APP-2',
        targetDate: '2026-03-21',
        algorithm: 'genetic',
        createdByUserId: 'user-ca2',
        createdByName: 'Conflict App User 2',
        tasks: [],
      });

      mockReq.params = { id: plan2.id };
      mockReq.body = {
        tasks: [
          {
            vvnId: 'VVN-CONFLICT-APP-2',
            vesselId: 'IMO4040404',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-N2',
            startWindow: '2026-03-21T09:00:00Z', // Overlaps
            endWindow: '2026-03-21T11:00:00Z',
            resources: [
              {
                resourceId: 'crane-app-conflict',
                resourceType: 'Crane',
                startWindow: '2026-03-21T09:00:00Z',
                endWindow: '2026-03-21T11:00:00Z',
              },
            ],
          },
        ],
        changeReason: 'Adding task',
      };
      mockReq.headers = { 'x-user-id': 'user-ca2' };

      // Act
      await controller.update(mockReq as Request, mockRes as Response, mockNext);

      // Assert - 409 Conflict
      expect(statusSpy).toHaveBeenCalledWith(409);
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.error).toBe('Resource conflicts detected');
      expect(result.conflicts).toHaveLength(1);
    });
  });

  describe('Update task - Application task modification', () => {
    it('should update specific task through controller', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-TASK-APP',
        targetDate: '2026-03-25',
        algorithm: 'heuristic',
        createdByUserId: 'user-ta',
        createdByName: 'Task App User',
        tasks: [
          {
            vvnId: 'VVN-TASK-APP',
            vesselId: 'IMO5050505',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-O1',
            startWindow: '2026-03-25T08:00:00Z',
            endWindow: '2026-03-25T10:00:00Z',
            resources: [],
          },
        ],
      });

      const taskId = plan.tasks[0].id;

      mockReq.params = { id: plan.id, taskId };
      mockReq.body = {
        location: 'Dock-O2',
        remarks: 'Moved to different dock',
        changeReason: 'Dock availability changed',
      };
      mockReq.headers = {
        'x-user-id': 'operator-app',
        'x-user-name': 'Operator App User',
      };

      // Act
      await controller.updateTask(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      const updatedTask = result.tasks.find((t: any) => t.id === taskId);
      expect(updatedTask.location).toBe('Dock-O2');
      expect(updatedTask.remarks).toBe('Moved to different dock');
      expect(result.changeLog).toHaveLength(1);
    });

    it('should return 409 when task update creates conflict', async () => {
      // Arrange - Create plans
      const plan1 = await createOperationPlan({
        vvnId: 'VVN-TASK-CONF-1',
        targetDate: '2026-03-26',
        algorithm: 'genetic',
        createdByUserId: 'user-tc1',
        createdByName: 'Task Conflict User 1',
        tasks: [
          {
            vvnId: 'VVN-TASK-CONF-1',
            vesselId: 'IMO6060606',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-P1',
            startWindow: '2026-03-26T08:00:00Z',
            endWindow: '2026-03-26T10:00:00Z',
            resources: [
              {
                resourceId: 'crane-task-conflict',
                resourceType: 'Crane',
                startWindow: '2026-03-26T08:00:00Z',
                endWindow: '2026-03-26T10:00:00Z',
              },
            ],
          },
        ],
      });

      const plan2 = await createOperationPlan({
        vvnId: 'VVN-TASK-CONF-2',
        targetDate: '2026-03-26',
        algorithm: 'genetic',
        createdByUserId: 'user-tc2',
        createdByName: 'Task Conflict User 2',
        tasks: [
          {
            vvnId: 'VVN-TASK-CONF-2',
            vesselId: 'IMO7070707',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-P2',
            startWindow: '2026-03-26T12:00:00Z',
            endWindow: '2026-03-26T14:00:00Z',
            resources: [],
          },
        ],
      });

      const taskId = plan2.tasks[0].id;

      mockReq.params = { id: plan2.id, taskId };
      mockReq.body = {
        startWindow: '2026-03-26T09:00:00Z', // Overlaps with plan1
        endWindow: '2026-03-26T11:00:00Z',
        resources: [
          {
            resourceId: 'crane-task-conflict',
            resourceType: 'Crane',
            startWindow: '2026-03-26T09:00:00Z',
            endWindow: '2026-03-26T11:00:00Z',
          },
        ],
        changeReason: 'Reschedule',
      };
      mockReq.headers = { 'x-user-id': 'user-tc2' };

      // Act
      await controller.updateTask(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(statusSpy).toHaveBeenCalledWith(409);
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.error).toBe('Resource conflicts detected');
      expect(result.conflicts.length).toBeGreaterThan(0);
    });

    it('should return 404 when plan or task not found', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent-plan', taskId: 'non-existent-task' };
      mockReq.body = {
        location: 'Dock-X',
        changeReason: 'Test',
      };

      // Act
      await controller.updateTask(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0];
      expect(error.status).toBe(404);
      expect(error.message).toContain('not found');
    });
  });

  describe('Delete plan - Application deletion', () => {
    it('should delete plan through controller', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-DEL-APP',
        targetDate: '2026-03-30',
        algorithm: 'genetic',
        createdByUserId: 'user-da',
        createdByName: 'Delete App User',
        tasks: [],
      });

      mockReq.params = { id: plan.id };

      // Act
      await controller.remove(mockReq as Request, mockRes as Response, mockNext);

      // Assert - 204 No Content
      expect(statusSpy).toHaveBeenCalledWith(204);
      expect(mockRes.send).toHaveBeenCalled();
    });

    it('should return 404 when deleting non-existent plan', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent-delete' };

      // Act
      await controller.remove(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0];
      expect(error.status).toBe(404);
    });
  });

  // User Story 4.1.3: Search and list Operation Plans - Application level
  describe('US 4.1.3 - Query operation plans through application layer', () => {
    beforeEach(async () => {
      // Setup - Create test plans
      await createOperationPlan({
        vvnId: 'VVN-US-4.1.3-APP-1',
        targetDate: '2026-07-01',
        algorithm: 'genetic',
        createdByUserId: 'logistics-app-1',
        createdByName: 'Logistics App User 1',
        tasks: [
          {
            vvnId: 'VVN-US-4.1.3-APP-1',
            vesselId: 'SHIP-ATLANTIC-500',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-West-1',
            startWindow: '2026-07-01T07:00:00Z',
            endWindow: '2026-07-01T10:00:00Z',
            resources: [
              {
                resourceId: 'crane-west-1',
                resourceType: 'Crane',
                startWindow: '2026-07-01T07:00:00Z',
                endWindow: '2026-07-01T10:00:00Z',
              },
            ],
          },
        ],
      });

      await createOperationPlan({
        vvnId: 'VVN-US-4.1.3-APP-2',
        targetDate: '2026-07-01',
        algorithm: 'heuristic',
        createdByUserId: 'logistics-app-2',
        createdByName: 'Logistics App User 2',
        tasks: [
          {
            vvnId: 'VVN-US-4.1.3-APP-2',
            vesselId: 'SHIP-PACIFIC-300',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-East-1',
            startWindow: '2026-07-01T11:00:00Z',
            endWindow: '2026-07-01T14:00:00Z',
            resources: [],
          },
        ],
      });

      await createOperationPlan({
        vvnId: 'VVN-US-4.1.3-APP-3',
        targetDate: '2026-07-02',
        algorithm: 'genetic',
        createdByUserId: 'logistics-app-1',
        createdByName: 'Logistics App User 1',
        tasks: [
          {
            vvnId: 'VVN-US-4.1.3-APP-3',
            vesselId: 'SHIP-ATLANTIC-500',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-West-2',
            startWindow: '2026-07-02T08:00:00Z',
            endWindow: '2026-07-02T11:00:00Z',
            resources: [],
          },
        ],
      });
    });

    it('should query plans for a specific day through controller', async () => {
      // Arrange
      mockReq.query = { targetDate: '2026-07-01' };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(2);
      
      // Verify all results are from the same day
      result.forEach((plan: any) => {
        const planDate = new Date(plan.targetDate).toISOString().split('T')[0];
        expect(planDate).toBe('2026-07-01');
      });
    });

    it('should query plans for a date range (period) through controller', async () => {
      // Arrange
      mockReq.query = {
        startDate: '2026-07-01',
        endDate: '2026-07-02',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(3);
      
      // Verify all results are within range
      result.forEach((plan: any) => {
        const planDate = new Date(plan.targetDate);
        expect(planDate >= new Date('2026-07-01')).toBe(true);
        expect(planDate <= new Date('2026-07-03')).toBe(true);
      });
    });

    it('should filter plans by vessel identifier through controller', async () => {
      // Arrange
      mockReq.query = { vesselId: 'ATLANTIC' };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(2);
      
      // Verify all results contain the vessel
      result.forEach((plan: any) => {
        const hasVessel = plan.tasks.some((t: any) =>
          t.vesselExternalId.toUpperCase().includes('ATLANTIC')
        );
        expect(hasVessel).toBe(true);
      });
    });

    it('should combine date and vessel filters through controller', async () => {
      // Arrange
      mockReq.query = {
        targetDate: '2026-07-01',
        vesselId: 'ATLANTIC',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(1);
      
      // Verify results meet both criteria
      result.forEach((plan: any) => {
        const planDate = new Date(plan.targetDate).toISOString().split('T')[0];
        expect(planDate).toBe('2026-07-01');
        
        const hasVessel = plan.tasks.some((t: any) =>
          t.vesselExternalId.toUpperCase().includes('ATLANTIC')
        );
        expect(hasVessel).toBe(true);
      });
    });

    it('should return plan summaries with all required fields for logistics operator', async () => {
      // Arrange
      mockReq.query = { targetDate: '2026-07-01' };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      
      // Verify each plan has summary information per acceptance criteria
      result.forEach((plan: any) => {
        // Plan identifier
        expect(plan.id).toBeDefined();
        expect(typeof plan.id).toBe('string');
        
        // Status
        expect(plan.status).toBeDefined();
        
        // Tasks with vessel, dock, time info
        expect(plan.tasks).toBeDefined();
        expect(Array.isArray(plan.tasks)).toBe(true);
        
        if (plan.tasks.length > 0) {
          const task = plan.tasks[0];
          
          // Vessel
          expect(task.vesselExternalId).toBeDefined();
          
          // Dock
          expect(task.location).toBeDefined();
          
          // Start/end time
          expect(task.startWindow).toBeDefined();
          expect(task.endWindow).toBeDefined();
          
          // Assigned resources
          expect(Array.isArray(task.resources)).toBe(true);
        }
      });
    });

    it('should sort results by start time in ascending order', async () => {
      // Arrange
      mockReq.query = {
        startDate: '2026-07-01',
        endDate: '2026-07-02',
        sortBy: 'targetDate',
        sortOrder: 'asc',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.length).toBeGreaterThan(0);
      
      // Verify ascending order
      for (let i = 0; i < result.length - 1; i++) {
        const currentTime = new Date(result[i].targetDate).getTime();
        const nextTime = new Date(result[i + 1].targetDate).getTime();
        expect(currentTime).toBeLessThanOrEqual(nextTime);
      }
    });

    it('should sort results by start time in descending order', async () => {
      // Arrange
      mockReq.query = {
        startDate: '2026-07-01',
        endDate: '2026-07-02',
        sortBy: 'targetDate',
        sortOrder: 'desc',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(result.length).toBeGreaterThan(0);
      
      // Verify descending order
      for (let i = 0; i < result.length - 1; i++) {
        const currentTime = new Date(result[i].targetDate).getTime();
        const nextTime = new Date(result[i + 1].targetDate).getTime();
        expect(currentTime).toBeGreaterThanOrEqual(nextTime);
      }
    });

    it('should return empty array when no plans match criteria', async () => {
      // Arrange
      mockReq.query = {
        targetDate: '2099-12-31',
        vesselId: 'NON-EXISTENT-VESSEL',
      };

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(0);
    });

    it('should handle missing query parameters and return all plans', async () => {
      // Arrange
      mockReq.query = {};

      // Act
      await controller.query(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(jsonSpy).toHaveBeenCalled();
      const result = jsonSpy.mock.calls[0][0];
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
