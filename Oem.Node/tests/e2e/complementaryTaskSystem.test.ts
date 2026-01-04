/**
 * Testes Funcionais de Caixa Opaca - Nível 4: SUT = Sistema (HTTP API com Isolamento)
 * 
 * Estes testes tratam o sistema completo como caixa preta, fazendo chamadas HTTP reais
 * através da API REST e verificando as respostas. O sistema está isolado do exterior
 * (banco de dados em memória, sem chamadas a APIs externas reais).
 * 
 * SUT: Sistema completo via HTTP (Express app + todas as camadas)
 * Foco: Comportamento da API REST, códigos HTTP, integração completa end-to-end
 * 
 * User Story 4.1.15: Record and manage Complementary Tasks during vessel visits
 */

import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '@/app';
import { ComplementaryTaskCategoryModel } from '@/models/ComplementaryTaskCategory';
import { VesselVisitExecutionModel } from '@/models/VesselVisitExecution';
import { createTask } from '@/services/complementaryTaskService';
import type { Express } from 'express';
import { v4 as uuid } from 'uuid';

describe('Complementary Task System - Black Box E2E Tests (SUT = System via HTTP)', () => {
  let app: Express;
  let testCategoryId: string;
  let testVveId: string;

  beforeAll(() => {
    // Create Express application
    app = createApp();
  });

  beforeEach(async () => {
    // Setup test data
    const category = await ComplementaryTaskCategoryModel.create({
      id: uuid(),
      code: 'CTC-E2E-001',
      name: 'E2E Inspection',
      description: 'End-to-end test inspection category',
      categoryType: 'SafetyAndSecurity',
      isActive: true,
      createdByUserId: 'e2e-admin',
      createdByName: 'E2E Admin',
    });
    testCategoryId = category.id;

    const vve = await VesselVisitExecutionModel.create({
      id: uuid(),
      vvnId: 4001,
      vesselIdentifier: 'E2E-VESSEL-001',
      actualArrivalTime: new Date('2026-02-01T08:00:00Z'),
      actualDepartureTime: new Date('2026-03-31T20:00:00Z'),
      status: 'InProgress',
      createdByUserId: 'e2e-operator',
      createdByName: 'E2E Operator',
    });
    testVveId = vve.id;
  });

  describe('POST /api/complementary-tasks - Create task via HTTP', () => {
    it('should create task that runs in parallel with cargo operations and return 201', async () => {
      // Arrange - HTTP request payload
      const payload = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Safety Inspection Team',
        startTime: '2026-02-15T10:00:00Z',
        endTime: '2026-02-15T11:30:00Z',
        impactsOperations: false, // Runs in parallel
        notes: 'Routine safety inspection - non-intrusive',
        createdByUserId: 'e2e-safety-user',
        createdByName: 'E2E Safety Inspector',
      };

      // Act - HTTP POST request
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect('Content-Type', /json/);

      // Assert - HTTP response (black box)
      expect(response.status).toBe(201);
      expect(response.body).toBeDefined();
      expect(response.body.id).toBeDefined();
      expect(response.body.categoryId).toBe(testCategoryId);
      expect(response.body.vveId).toBe(testVveId);
      expect(response.body.responsibleTeam).toBe('Safety Inspection Team');
      expect(response.body.impactsOperations).toBe(false);
      expect(response.body.completionStatus).toBe('Ongoing'); // Future task
      expect(response.body.notes).toBe('Routine safety inspection - non-intrusive');
      expect(response.body.createdByUserId).toBe('e2e-safety-user');
      expect(response.body.createdByName).toBe('E2E Safety Inspector');
    });

    it('should create task that suspends cargo operations and return 201', async () => {
      // Arrange - Task that impacts operations
      const payload = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Emergency Maintenance Team',
        startTime: '2026-02-20T14:00:00Z',
        endTime: '2026-02-20T16:00:00Z',
        impactsOperations: true, // Suspends cargo operations
        notes: 'Critical crane repair - all cargo operations must halt',
        createdByUserId: 'e2e-maintenance-supervisor',
        createdByName: 'E2E Maintenance Supervisor',
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(201)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.body.impactsOperations).toBe(true);
      expect(response.body.responsibleTeam).toBe('Emergency Maintenance Team');
      expect(response.body.completionStatus).toBe('Ongoing');
    });

    it('should create ongoing task without end time and return 201', async () => {
      // Arrange - Ongoing task
      const payload = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Cleaning Crew',
        startTime: '2026-02-20T09:00:00Z',
        // No endTime
        impactsOperations: false,
        notes: 'Continuous cleaning during vessel stay',
        createdByUserId: 'e2e-cleaning-manager',
        createdByName: 'E2E Cleaning Manager',
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(201);

      // Assert
      expect(response.body.endTime).toBeNull(); // MongoDB returns null for missing fields
      expect(response.body.completionStatus).toBe('Ongoing');
    });

    it('should return 400 when required fields are missing', async () => {
      // Arrange - Missing categoryId
      const payload = {
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(400)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.body.error).toContain('Missing required fields');
    });

    it('should return 400 when impactsOperations is not provided', async () => {
      // Arrange
      const payload = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        createdByUserId: 'user-001',
        createdByName: 'Test User',
        // Missing impactsOperations
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(400);

      // Assert
      expect(response.body.error).toContain('impactsOperations');
    });

    it('should return 400 for invalid time range', async () => {
      // Arrange
      const payload = {
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T14:00:00Z',
        endTime: '2026-01-15T12:00:00Z', // Before start time
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(400);

      // Assert
      expect(response.body.error).toContain('End time cannot be before start time');
    });

    it('should return 400 for non-existent VVE', async () => {
      // Arrange
      const payload = {
        categoryId: testCategoryId,
        vveId: 'non-existent-vve',
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(400);

      // Assert
      expect(response.body.error).toContain('VVE with ID non-existent-vve not found');
    });

    it('should return 400 for inactive category', async () => {
      // Arrange - Create inactive category
      const inactiveCategory = await ComplementaryTaskCategoryModel.create({
        id: uuid(),
        code: 'CTC-INACTIVE-E2E',
        name: 'Inactive Category',
        description: 'No longer active',
        categoryType: 'Other',
        isActive: false,
        createdByUserId: 'admin',
        createdByName: 'Admin',
      });

      const payload = {
        categoryId: inactiveCategory.id,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-01-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'Test User',
      };

      // Act
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send(payload)
        .expect(400);

      // Assert
      expect(response.body.error).toContain('is not active');
    });
  });

  describe('GET /api/complementary-tasks/:id - Retrieve task via HTTP', () => {

    it('should return 404 for non-existent task', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks/non-existent-id')
        .expect(404)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.body.error).toBe('Task not found');
    });
  });

  describe('GET /api/complementary-tasks - Query and filter tasks via HTTP', () => {
    beforeEach(async () => {
      // Create multiple tasks for filtering
      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team Alpha',
        startTime: '2026-02-05T09:00:00Z',
        endTime: '2026-02-05T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team Beta',
        startTime: '2026-02-20T11:00:00Z',
        impactsOperations: true,
        createdByUserId: 'user-002',
        createdByName: 'User 2',
      });

      await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Team Gamma',
        startTime: '2026-02-15T14:00:00Z',
        endTime: '2026-02-15T16:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-003',
        createdByName: 'User 3',
      });
    });

    it('should filter tasks by VVE ID and return 200', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks')
        .query({ vveId: testVveId })
        .expect(200)
        .expect('Content-Type', /json/);

      // Assert
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(3);
      response.body.forEach((task: any) => {
        expect(task.vveId).toBe(testVveId);
      });
    });

    it('should filter tasks by completion status', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks')
        .query({ completionStatus: 'Ongoing' })
        .expect(200);

      // Assert
      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((task: any) => {
        expect(task.completionStatus).toBe('Ongoing');
      });
    });

    it('should filter tasks that impact operations', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks')
        .query({ impactsOperations: 'true' })
        .expect(200);

      // Assert
      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((task: any) => {
        expect(task.impactsOperations).toBe(true);
      });
    });

    it('should filter tasks by date range', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks')
        .query({
          fromDate: '2026-02-10T00:00:00Z',
          toDate: '2026-02-25T00:00:00Z',
        })
        .expect(200);

      // Assert
      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((task: any) => {
        const startTime = new Date(task.startTime);
        expect(startTime.getTime()).toBeGreaterThanOrEqual(new Date('2026-02-10').getTime());
        expect(startTime.getTime()).toBeLessThanOrEqual(new Date('2026-02-25').getTime());
      });
    });

    it('should filter tasks by vessel identifier', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks')
        .query({ vesselIdentifier: 'E2E-VESSEL-001' })
        .expect(200);

      // Assert
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(3);
    });

    it('should combine multiple filters', async () => {
      // Act
      const response = await request(app)
        .get('/api/complementary-tasks')
        .query({
          vveId: testVveId,
          completionStatus: 'Ongoing',
          impactsOperations: 'true',
        })
        .expect(200);

      // Assert
      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((task: any) => {
        expect(task.vveId).toBe(testVveId);
        expect(task.completionStatus).toBe('Ongoing');
        expect(task.impactsOperations).toBe(true);
      });
    });
  });


  describe('PUT /api/complementary-tasks/:id - Update task via HTTP', () => {
    it('should update task and return 200', async () => {
      // Arrange - Create task first
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Original Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        notes: 'Original notes',
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      // Act
      const response = await request(app)
        .put(`/api/complementary-tasks/${created.id}`)
        .send({
          responsibleTeam: 'Updated Team',
          notes: 'Updated notes via HTTP',
          completionStatus: 'Completed',
          endTime: '2026-02-15T11:00:00Z',
        })
        .expect(200)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.body.id).toBe(created.id);
      expect(response.body.responsibleTeam).toBe('Updated Team');
      expect(response.body.notes).toBe('Updated notes via HTTP');
      expect(response.body.completionStatus).toBe('Completed');
    });

    it('should update impactsOperations flag', async () => {
      // Arrange
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      // Act
      const response = await request(app)
        .put(`/api/complementary-tasks/${created.id}`)
        .send({ impactsOperations: true })
        .expect(200);

      // Assert
      expect(response.body.impactsOperations).toBe(true);
    });

    it('should return 404 when updating non-existent task', async () => {
      // Act
      const response = await request(app)
        .put('/api/complementary-tasks/non-existent-id')
        .send({ notes: 'Updated notes' })
        .expect(404)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.body.error).toBe('Task not found');
    });

    it('should return 400 for invalid update', async () => {
      // Arrange
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'Test Team',
        startTime: '2026-02-15T12:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      // Act
      const response = await request(app)
        .put(`/api/complementary-tasks/${created.id}`)
        .send({ endTime: '2026-02-15T10:00:00Z' }) // Before start time
        .expect(400);

      // Assert
      expect(response.body.error).toContain('End time cannot be before start time');
    });
  });

  describe('DELETE /api/complementary-tasks/:id - Delete task via HTTP', () => {
    it('should delete task and return 204', async () => {
      // Arrange - Create task first
      const created = await createTask({
        categoryId: testCategoryId,
        vveId: testVveId,
        responsibleTeam: 'To Delete Team',
        startTime: '2026-02-15T10:00:00Z',
        impactsOperations: false,
        createdByUserId: 'user-001',
        createdByName: 'User 1',
      });

      // Act
      await request(app)
        .delete(`/api/complementary-tasks/${created.id}`)
        .expect(204);

      // Assert - Verify deletion
      await request(app)
        .get(`/api/complementary-tasks/${created.id}`)
        .expect(404);
    });

    it('should return 404 when deleting non-existent task', async () => {
      // Act
      const response = await request(app)
        .delete('/api/complementary-tasks/non-existent-id')
        .expect(404)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.body.error).toBe('Task not found');
    });
  });

  describe('Full CRUD workflow via HTTP', () => {
    it('should support complete lifecycle via REST API', async () => {
      // 1. Create task
      const createResponse = await request(app)
        .post('/api/complementary-tasks')
        .send({
          categoryId: testCategoryId,
          vveId: testVveId,
          responsibleTeam: 'Workflow Team',
          startTime: '2026-02-15T10:00:00Z',
          impactsOperations: true,
          notes: 'Full lifecycle test',
          createdByUserId: 'workflow-user',
          createdByName: 'Workflow User',
        })
        .expect(201);

      const taskId = createResponse.body.id;
      expect(taskId).toBeDefined();

      // 2. Read task
      const readResponse = await request(app)
        .get(`/api/complementary-tasks/${taskId}`)
        .expect(200);

      expect(readResponse.body.id).toBe(taskId);
      expect(readResponse.body.responsibleTeam).toBe('Workflow Team');

      // 3. Query tasks
      const queryResponse = await request(app)
        .get('/api/complementary-tasks')
        .query({ vveId: testVveId })
        .expect(200);

      expect(queryResponse.body.some((t: any) => t.id === taskId)).toBe(true);

      // 4. Update task
      const updateResponse = await request(app)
        .put(`/api/complementary-tasks/${taskId}`)
        .send({
          completionStatus: 'Completed',
          endTime: '2026-02-15T12:00:00Z',
          notes: 'Updated lifecycle test',
        })
        .expect(200);

      expect(updateResponse.body.completionStatus).toBe('Completed');
      expect(updateResponse.body.notes).toBe('Updated lifecycle test');

      // 5. Delete task
      await request(app)
        .delete(`/api/complementary-tasks/${taskId}`)
        .expect(204);

      // 6. Verify deletion
      await request(app)
        .get(`/api/complementary-tasks/${taskId}`)
        .expect(404);
    });
  });

  describe('Business scenarios - Real-world use cases', () => {
    it('should track parallel inspection while cargo operations continue', async () => {
      // Scenario: Safety inspector performs routine checks while loading continues
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send({
          categoryId: testCategoryId,
          vveId: testVveId,
          responsibleTeam: 'Safety Compliance Team',
          startTime: '2026-02-15T11:00:00Z',
          endTime: '2026-02-15T12:00:00Z',
          impactsOperations: false, // Cargo continues
          notes: 'Routine safety compliance inspection - no interruption to cargo ops',
          createdByUserId: 'inspector-001',
          createdByName: 'Chief Inspector',
        })
        .expect(201);

      expect(response.body.impactsOperations).toBe(false);
      expect(response.body.notes).toContain('no interruption');
    });

    it('should track maintenance that suspends all operations', async () => {
      // Scenario: Critical equipment failure requires immediate halt of all work
      const response = await request(app)
        .post('/api/complementary-tasks')
        .send({
          categoryId: testCategoryId,
          vveId: testVveId,
          responsibleTeam: 'Emergency Response Team',
          startTime: '2026-02-20T13:00:00Z',
          impactsOperations: true, // All ops suspended
          notes: 'URGENT: Hydraulic failure on main crane - all operations suspended',
          createdByUserId: 'emergency-coordinator',
          createdByName: 'Emergency Coordinator',
        })
        .expect(201);

      expect(response.body.impactsOperations).toBe(true);
      expect(response.body.completionStatus).toBe('Ongoing');

      // Verify it appears in impacting tasks
      const impactingResponse = await request(app)
        .get('/api/complementary-tasks/impacting/ongoing')
        .expect(200);

      expect(impactingResponse.body.some((t: any) => t.id === response.body.id)).toBe(true);
    });

    it('should track completion of impacting task and removal from highlights', async () => {
      // Create impacting task
      const createResponse = await request(app)
        .post('/api/complementary-tasks')
        .send({
          categoryId: testCategoryId,
          vveId: testVveId,
          responsibleTeam: 'Maintenance',
          startTime: '2026-02-20T14:00:00Z',
          impactsOperations: true,
          notes: 'Maintenance work',
          createdByUserId: 'user-001',
          createdByName: 'User 1',
        })
        .expect(201);

      const taskId = createResponse.body.id;

      // Verify it's in impacting list
      let impactingResponse = await request(app)
        .get('/api/complementary-tasks/impacting/ongoing')
        .expect(200);
      expect(impactingResponse.body.some((t: any) => t.id === taskId)).toBe(true);

      // Mark as completed
      await request(app)
        .put(`/api/complementary-tasks/${taskId}`)
        .send({
          completionStatus: 'Completed',
          endTime: '2026-02-20T16:00:00Z',
        })
        .expect(200);

      // Verify it's removed from impacting list
      impactingResponse = await request(app)
        .get('/api/complementary-tasks/impacting/ongoing')
        .expect(200);
      expect(impactingResponse.body.some((t: any) => t.id === taskId)).toBe(false);
    });
  });
});

