/**
 * Testes Funcionais de Caixa Opaca - Nível 2: SUT = Agregado (Service + Model)
 * 
 * Estes testes tratam o serviço e o modelo de dados como um agregado,
 * testando funcionalidades que envolvem múltiplas camadas (service + persistence)
 * mas ainda tratando tudo como caixa preta - testando comportamentos e não implementação.
 * 
 * SUT: OperationPlanService + OperationPlanModel (2+ camadas)
 * Foco: Validações de negócio, consistência de dados, regras de conflito
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createOperationPlan,
  updateOperationPlan,
  updateOperationTask,
  checkResourceConflicts,
  queryOperationPlans,
  type UpdateOperationPlanRequest,
  type UpdateOperationTaskRequest,
} from '@/services/operationPlanService';
import { OperationPlanModel } from '@/models/OperationPlan';

describe('Operation Plan Service + Model - Black Box Tests (SUT = Aggregate)', () => {
  describe('Resource conflict detection - Business logic across layers', () => {
    it('should detect resource conflicts when same resource assigned to overlapping time windows', async () => {
      // Arrange - Create first plan with resource
      const plan1 = await createOperationPlan({
        vvnId: 'VVN-CONFLICT-1',
        targetDate: '2026-02-01',
        algorithm: 'genetic',
        createdByUserId: 'user-c1',
        createdByName: 'Conflict User 1',
        tasks: [
          {
            vvnId: 'VVN-CONFLICT-1',
            vesselId: 'IMO3333333',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-E1',
            startWindow: '2026-02-01T08:00:00Z',
            endWindow: '2026-02-01T12:00:00Z',
            resources: [
              {
                resourceId: 'crane-shared-001',
                resourceType: 'Crane',
                startWindow: '2026-02-01T08:00:00Z',
                endWindow: '2026-02-01T12:00:00Z',
              },
            ],
          },
        ],
      });

      // Act - Try to detect conflicts with overlapping resource
      const conflicts = await checkResourceConflicts(
        'different-plan-id',
        new Date('2026-02-01'),
        [
          {
            resourceId: 'crane-shared-001',
            resourceType: 'Crane',
            startWindow: new Date('2026-02-01T10:00:00Z'), // Overlaps with existing
            endWindow: new Date('2026-02-01T14:00:00Z'),
          },
        ]
      );

      // Assert - Conflict should be detected
      expect(conflicts).toHaveLength(1);
      expect(conflicts[0].resourceId).toBe('crane-shared-001');
      expect(conflicts[0].conflictingPlanId).toBe(plan1.id);
      expect(conflicts[0].message).toContain('already assigned');
    });

    it('should not detect conflict when same resource used in non-overlapping time windows', async () => {
      // Arrange
      await createOperationPlan({
        vvnId: 'VVN-NO-CONFLICT',
        targetDate: '2026-02-02',
        algorithm: 'heuristic',
        createdByUserId: 'user-nc',
        createdByName: 'No Conflict User',
        tasks: [
          {
            vvnId: 'VVN-NO-CONFLICT',
            vesselId: 'IMO4444444',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-F1',
            startWindow: '2026-02-02T08:00:00Z',
            endWindow: '2026-02-02T10:00:00Z',
            resources: [
              {
                resourceId: 'crane-no-conflict',
                resourceType: 'Crane',
                startWindow: '2026-02-02T08:00:00Z',
                endWindow: '2026-02-02T10:00:00Z',
              },
            ],
          },
        ],
      });

      // Act - Check with non-overlapping time
      const conflicts = await checkResourceConflicts(
        'another-plan-id',
        new Date('2026-02-02'),
        [
          {
            resourceId: 'crane-no-conflict',
            resourceType: 'Crane',
            startWindow: new Date('2026-02-02T10:00:00Z'), // After existing
            endWindow: new Date('2026-02-02T12:00:00Z'),
          },
        ]
      );

      // Assert - No conflicts
      expect(conflicts).toHaveLength(0);
    });

    it('should allow same resource on different dates', async () => {
      // Arrange
      await createOperationPlan({
        vvnId: 'VVN-DIFF-DATE',
        targetDate: '2026-02-03',
        algorithm: 'genetic',
        createdByUserId: 'user-dd',
        createdByName: 'Different Date User',
        tasks: [
          {
            vvnId: 'VVN-DIFF-DATE',
            vesselId: 'IMO5555555',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-G1',
            startWindow: '2026-02-03T10:00:00Z',
            endWindow: '2026-02-03T12:00:00Z',
            resources: [
              {
                resourceId: 'crane-multi-day',
                resourceType: 'Crane',
                startWindow: '2026-02-03T10:00:00Z',
                endWindow: '2026-02-03T12:00:00Z',
              },
            ],
          },
        ],
      });

      // Act - Check on different date
      const conflicts = await checkResourceConflicts(
        'plan-different-date',
        new Date('2026-02-04'), // Different date
        [
          {
            resourceId: 'crane-multi-day',
            resourceType: 'Crane',
            startWindow: new Date('2026-02-04T10:00:00Z'),
            endWindow: new Date('2026-02-04T12:00:00Z'),
          },
        ]
      );

      // Assert
      expect(conflicts).toHaveLength(0);
    });
  });

  describe('Plan update with change tracking - Multi-layer behavior', () => {
    it('should update plan status and record change in changelog', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-UPDATE-1',
        targetDate: '2026-02-05',
        algorithm: 'genetic',
        createdByUserId: 'user-upd1',
        createdByName: 'Update User 1',
        tasks: [],
      });

      // Act - Update status
      const updatePayload: UpdateOperationPlanRequest = {
        status: 'Approved',
        changeReason: 'Plan approved by supervisor',
        updatedByUserId: 'supervisor-001',
        updatedByEmail: 'supervisor@example.com',
      };

      const result = await updateOperationPlan(plan.id, updatePayload);

      // Assert - Verify update and changelog
      expect(result.plan).toBeDefined();
      expect(result.plan?.status).toBe('Approved');
      expect(result.plan?.changeLog).toHaveLength(1);
      expect(result.plan?.changeLog[0].reason).toBe('Plan approved by supervisor');
      expect(result.plan?.changeLog[0].changedByUserId).toBe('supervisor-001');
      expect(result.plan?.changeLog[0].changes).toContain('Status changed');
      expect(result.conflicts).toHaveLength(0);
    });

    it('should reject update with resource conflicts and return conflicts', async () => {
      // Arrange - Create two plans
      const plan1 = await createOperationPlan({
        vvnId: 'VVN-CONFLICT-UPD-1',
        targetDate: '2026-02-06',
        algorithm: 'heuristic',
        createdByUserId: 'user-cu1',
        createdByName: 'Conflict Update User 1',
        tasks: [
          {
            vvnId: 'VVN-CONFLICT-UPD-1',
            vesselId: 'IMO6666666',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-H1',
            startWindow: '2026-02-06T08:00:00Z',
            endWindow: '2026-02-06T10:00:00Z',
            resources: [
              {
                resourceId: 'crane-conflict-update',
                resourceType: 'Crane',
                startWindow: '2026-02-06T08:00:00Z',
                endWindow: '2026-02-06T10:00:00Z',
              },
            ],
          },
        ],
      });

      // Verify first plan was created
      expect(plan1.id).toBeDefined();

      const plan2 = await createOperationPlan({
        vvnId: 'VVN-CONFLICT-UPD-2',
        targetDate: '2026-02-06',
        algorithm: 'heuristic',
        createdByUserId: 'user-cu2',
        createdByName: 'Conflict Update User 2',
        tasks: [],
      });

      // Act - Try to update plan2 with conflicting resource
      const updatePayload: UpdateOperationPlanRequest = {
        tasks: [
          {
            vvnId: 'VVN-CONFLICT-UPD-2',
            vesselId: 'IMO7777777',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-H2',
            startWindow: '2026-02-06T09:00:00Z', // Overlaps
            endWindow: '2026-02-06T11:00:00Z',
            resources: [
              {
                resourceId: 'crane-conflict-update',
                resourceType: 'Crane',
                startWindow: '2026-02-06T09:00:00Z',
                endWindow: '2026-02-06T11:00:00Z',
              },
            ],
          },
        ],
        changeReason: 'Adding conflicting task',
        updatedByUserId: 'user-cu2',
        updatedByEmail: 'user-cu2@example.com',
      };

      const result = await updateOperationPlan(plan2.id, updatePayload);

      // Assert - Update rejected, conflicts returned
      expect(result.plan).toBeNull();
      expect(result.conflicts.length).toBeGreaterThan(0);
      expect(result.conflicts[0].resourceId).toBe('crane-conflict-update');
    });

    it('should update multiple fields and accumulate changelog entries', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-MULTI-UPDATE',
        targetDate: '2026-02-07',
        algorithm: 'genetic',
        notes: 'Initial notes',
        createdByUserId: 'user-mu',
        createdByName: 'Multi Update User',
        tasks: [],
      });

      // Act - First update
      await updateOperationPlan(plan.id, {
        status: 'InProgress',
        changeReason: 'Work started',
        updatedByUserId: 'worker-001',
        updatedByEmail: 'worker@example.com',
      });

      // Act - Second update
      const result = await updateOperationPlan(plan.id, {
        notes: 'Updated notes with more details',
        changeReason: 'Adding clarification',
        updatedByUserId: 'worker-001',
        updatedByEmail: 'worker@example.com',
      });

      // Assert - Multiple changelog entries
      expect(result.plan?.changeLog).toHaveLength(2);
      expect(result.plan?.changeLog[0].reason).toBe('Work started');
      expect(result.plan?.changeLog[1].reason).toBe('Adding clarification');
      expect(result.plan?.status).toBe('InProgress');
      expect(result.plan?.notes).toBe('Updated notes with more details');
    });
  });

  describe('Task update with validation - Aggregate consistency', () => {
    it('should update task location and automatically update dock resource', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-TASK-UPD-1',
        targetDate: '2026-02-08',
        algorithm: 'heuristic',
        createdByUserId: 'user-tu1',
        createdByName: 'Task Update User 1',
        tasks: [
          {
            vvnId: 'VVN-TASK-UPD-1',
            vesselId: 'IMO8888888',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-I1',
            startWindow: '2026-02-08T08:00:00Z',
            endWindow: '2026-02-08T10:00:00Z',
            resources: [],
          },
        ],
      });

      const taskId = plan.tasks[0].id;

      // Act - Update location
      const updatePayload: UpdateOperationTaskRequest = {
        taskId,
        location: 'Dock-I2',
        changeReason: 'Dock reassignment',
        updatedByUserId: 'operator-001',
        updatedByEmail: 'operator@example.com',
      };

      const result = await updateOperationTask(plan.id, updatePayload);

      // Assert - Location updated, dock resource added
      expect(result.plan).toBeDefined();
      const updatedTask = result.plan?.tasks.find((t: any) => t.id === taskId);
      expect(updatedTask?.location).toBe('Dock-I2');
      const dockResource = updatedTask?.resources.find((r: any) => r.resourceType === 'Dock');
      expect(dockResource).toBeDefined();
      expect(dockResource?.resourceId).toBe('Dock-I2');
    });

    it('should reject task update when end time is before start time', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-INVALID-TIME',
        targetDate: '2026-02-09',
        algorithm: 'genetic',
        createdByUserId: 'user-it',
        createdByName: 'Invalid Time User',
        tasks: [
          {
            vvnId: 'VVN-INVALID-TIME',
            vesselId: 'IMO9999999',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-J1',
            startWindow: '2026-02-09T10:00:00Z',
            endWindow: '2026-02-09T12:00:00Z',
            resources: [],
          },
        ],
      });

      const taskId = plan.tasks[0].id;

      // Act - Try invalid time range
      const updatePayload: UpdateOperationTaskRequest = {
        taskId,
        startWindow: '2026-02-09T14:00:00Z', // After endWindow
        changeReason: 'Invalid time change',
        updatedByUserId: 'user-it',
        updatedByEmail: 'user-it@example.com',
      };

      const result = await updateOperationTask(plan.id, updatePayload);

      // Assert - Rejected with conflict
      expect(result.plan).toBeNull();
      expect(result.conflicts).toHaveLength(1);
      expect(result.conflicts[0].message).toContain('before start time');
    });

    it('should update task resources and validate no conflicts', async () => {
      // Arrange
      const plan = await createOperationPlan({
        vvnId: 'VVN-RESOURCE-UPD',
        targetDate: '2026-02-10',
        algorithm: 'heuristic',
        createdByUserId: 'user-ru',
        createdByName: 'Resource Update User',
        tasks: [
          {
            vvnId: 'VVN-RESOURCE-UPD',
            vesselId: 'IMO1010101',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-K1',
            startWindow: '2026-02-10T09:00:00Z',
            endWindow: '2026-02-10T11:00:00Z',
            resources: [
              {
                resourceId: 'crane-old',
                resourceType: 'Crane',
                startWindow: '2026-02-10T09:00:00Z',
                endWindow: '2026-02-10T11:00:00Z',
              },
            ],
          },
        ],
      });

      const taskId = plan.tasks[0].id;

      // Act - Replace resources
      const updatePayload: UpdateOperationTaskRequest = {
        taskId,
        resources: [
          {
            resourceId: 'crane-new',
            resourceType: 'Crane',
            startWindow: '2026-02-10T09:00:00Z',
            endWindow: '2026-02-10T11:00:00Z',
          },
          {
            resourceId: 'truck-001',
            resourceType: 'Truck',
            startWindow: '2026-02-10T09:00:00Z',
            endWindow: '2026-02-10T11:00:00Z',
          },
        ],
        changeReason: 'Resource reallocation',
        updatedByUserId: 'user-ru',
        updatedByEmail: 'user-ru@example.com',
      };

      const result = await updateOperationTask(plan.id, updatePayload);

      // Assert - Resources updated
      expect(result.plan).toBeDefined();
      const updatedTask = result.plan?.tasks.find((t: any) => t.id === taskId);
      expect(updatedTask?.resources).toHaveLength(2);
      expect(updatedTask?.resources.some((r: any) => r.resourceId === 'crane-new')).toBe(true);
      expect(updatedTask?.resources.some((r: any) => r.resourceId === 'truck-001')).toBe(true);
      expect(updatedTask?.resources.some((r: any) => r.resourceId === 'crane-old')).toBe(false);
    });
  });

  describe('Data persistence and retrieval - Cross-layer integrity', () => {
    it('should persist plan with all nested data and retrieve correctly', async () => {
      // Arrange & Act - Create complex plan
      const created = await createOperationPlan({
        vvnId: 'VVN-PERSIST',
        targetDate: '2026-02-11',
        algorithm: 'genetic',
        notes: 'Complex plan for persistence test',
        createdByUserId: 'user-persist',
        createdByName: 'Persistence User',
        tasks: [
          {
            vvnId: 'VVN-PERSIST',
            vesselId: 'IMO1111111',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-L1',
            startWindow: '2026-02-11T08:00:00Z',
            endWindow: '2026-02-11T10:00:00Z',
            remarks: 'First task remarks',
            resources: [
              {
                resourceId: 'crane-persist-1',
                resourceType: 'Crane',
                startWindow: '2026-02-11T08:00:00Z',
                endWindow: '2026-02-11T10:00:00Z',
                metadata: 'Main crane metadata',
              },
            ],
          },
          {
            vvnId: 'VVN-PERSIST',
            vesselId: 'IMO1111111',
            sequenceNo: 2,
            operationType: 'Unloading',
            location: 'Dock-L2',
            startWindow: '2026-02-11T10:30:00Z',
            endWindow: '2026-02-11T12:00:00Z',
            remarks: 'Second task remarks',
            resources: [
              {
                resourceId: 'crane-persist-2',
                resourceType: 'Crane',
                startWindow: '2026-02-11T10:30:00Z',
                endWindow: '2026-02-11T12:00:00Z',
              },
              {
                resourceId: 'staff-persist-1',
                resourceType: 'Staff',
                startWindow: '2026-02-11T10:30:00Z',
                endWindow: '2026-02-11T12:00:00Z',
              },
            ],
          },
        ],
      });

      // Act - Retrieve from database directly
      const fromDb = await OperationPlanModel.findOne({ id: created.id }).lean();

      // Assert - All data persisted correctly
      expect(fromDb).toBeDefined();
      expect(fromDb?.vvnId).toBe('VVN-PERSIST');
      expect((fromDb as any)?.tasks).toHaveLength(2);
      expect((fromDb as any)?.tasks[0].remarks).toBe('First task remarks');
      expect((fromDb as any)?.tasks[0].resources).toHaveLength(1);
      expect((fromDb as any)?.tasks[1].resources).toHaveLength(2);
      expect(fromDb?.notes).toBe('Complex plan for persistence test');
    });
  });

  // User Story 4.1.3: Search and list Operation Plans - Aggregate level
  describe('US 4.1.3 - Query plans with persistence and business logic', () => {
    beforeEach(async () => {
      // Setup - Create realistic test scenario with multiple plans
      await createOperationPlan({
        vvnId: 'VVN-US-4.1.3-AGG-1',
        targetDate: '2026-06-01',
        algorithm: 'genetic',
        createdByUserId: 'logistics-op-1',
        createdByName: 'Logistics Operator 1',
        tasks: [
          {
            vvnId: 'VVN-US-4.1.3-AGG-1',
            vesselId: 'VESSEL-CARGO-100',
            sequenceNo: 1,
            operationType: 'Loading',
            location: 'Dock-North-1',
            startWindow: '2026-06-01T06:00:00Z',
            endWindow: '2026-06-01T09:00:00Z',
            resources: [
              {
                resourceId: 'crane-north-1',
                resourceType: 'Crane',
                startWindow: '2026-06-01T06:00:00Z',
                endWindow: '2026-06-01T09:00:00Z',
              },
            ],
          },
        ],
      });

      await createOperationPlan({
        vvnId: 'VVN-US-4.1.3-AGG-2',
        targetDate: '2026-06-01',
        algorithm: 'heuristic',
        createdByUserId: 'logistics-op-2',
        createdByName: 'Logistics Operator 2',
        tasks: [
          {
            vvnId: 'VVN-US-4.1.3-AGG-2',
            vesselId: 'VESSEL-TANKER-200',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-South-1',
            startWindow: '2026-06-01T10:00:00Z',
            endWindow: '2026-06-01T13:00:00Z',
            resources: [],
          },
        ],
      });

      await createOperationPlan({
        vvnId: 'VVN-US-4.1.3-AGG-3',
        targetDate: '2026-06-02',
        algorithm: 'genetic',
        createdByUserId: 'logistics-op-1',
        createdByName: 'Logistics Operator 1',
        tasks: [
          {
            vvnId: 'VVN-US-4.1.3-AGG-3',
            vesselId: 'VESSEL-CARGO-100',
            sequenceNo: 1,
            operationType: 'Unloading',
            location: 'Dock-North-2',
            startWindow: '2026-06-02T07:00:00Z',
            endWindow: '2026-06-02T10:00:00Z',
            resources: [],
          },
        ],
      });
    });

    it('should query plans by single day and verify data integrity from database', async () => {
      // Act
      const plans = await queryOperationPlans({ targetDate: '2026-06-01' });

      // Assert - Data from database
      expect(plans.length).toBeGreaterThanOrEqual(2);
      
      // Verify each plan has complete data structure
      plans.forEach((plan) => {
        expect(plan.id).toBeDefined();
        expect(plan.vvnId).toBeDefined();
        expect(plan.targetDate).toBeDefined();
        expect(plan.algorithm).toBeDefined();
        expect(plan.status).toBeDefined();
        expect(plan.createdByUserId).toBeDefined();
        expect(plan.createdByName).toBeDefined();
        expect(Array.isArray(plan.tasks)).toBe(true);
        
        // Verify nested task structure
        plan.tasks.forEach((task: any) => {
          expect(task.id).toBeDefined();
          expect(task.vesselExternalId).toBeDefined();
          expect(task.operationType).toBeDefined();
          expect(task.location).toBeDefined();
          expect(task.startWindow).toBeDefined();
          expect(task.endWindow).toBeDefined();
          expect(Array.isArray(task.resources)).toBe(true);
        });
      });
    });

    it('should query plans by date range and ensure correct persistence', async () => {
      // Act
      const plans = await queryOperationPlans({
        startDate: '2026-06-01',
        endDate: '2026-06-02',
      });

      // Assert
      expect(plans.length).toBeGreaterThanOrEqual(3);

      // Verify persistence - all plans should be findable in DB
      for (const plan of plans) {
        const dbPlan = await OperationPlanModel.findOne({ id: plan.id }).lean();
        expect(dbPlan).toBeDefined();
        expect(dbPlan?.id).toBe(plan.id);
      }
    });

    it('should filter by vessel identifier across multiple dates', async () => {
      // Act
      const plans = await queryOperationPlans({ vesselId: 'VESSEL-CARGO-100' });

      // Assert
      expect(plans.length).toBeGreaterThanOrEqual(2);
      
      // Verify all plans contain the vessel
      plans.forEach((plan) => {
        const hasVessel = plan.tasks.some((t: any) => 
          t.vesselExternalId.includes('VESSEL-CARGO-100')
        );
        expect(hasVessel).toBe(true);
      });

      // Verify different dates
      const dates = plans.map((p) => new Date(p.targetDate).toISOString().split('T')[0]);
      const uniqueDates = new Set(dates);
      expect(uniqueDates.size).toBeGreaterThan(1);
    });

    it('should combine filters and validate business logic consistency', async () => {
      // Act - Complex query combining date and vessel
      const plans = await queryOperationPlans({
        startDate: '2026-06-01',
        endDate: '2026-06-01',
        vesselId: 'CARGO',
      });

      // Assert
      expect(plans.length).toBeGreaterThanOrEqual(1);

      // Verify business logic - all plans meet both criteria
      const targetDate = new Date('2026-06-01');
      const nextDay = new Date('2026-06-02');
      
      plans.forEach((plan) => {
        const planDate = new Date(plan.targetDate);
        expect(planDate >= targetDate && planDate < nextDay).toBe(true);
        
        const hasCargoVessel = plan.tasks.some((t: any) => 
          t.vesselExternalId.toLowerCase().includes('cargo')
        );
        expect(hasCargoVessel).toBe(true);
      });
    });

    it('should retrieve plan summaries with all required information for logistics operator', async () => {
      // Act
      const plans = await queryOperationPlans({ targetDate: '2026-06-01' });

      // Assert - Verify all summary information is available
      plans.forEach((plan) => {
        // Required summary fields per acceptance criteria
        expect(plan.id).toBeDefined(); // Plan identifier
        
        // Vessel information (from tasks)
        expect(plan.tasks.length).toBeGreaterThan(0);
        const vessel = plan.tasks[0].vesselExternalId;
        expect(vessel).toBeDefined();
        
        // Dock/location information
        const location = plan.tasks[0].location;
        expect(location).toBeDefined();
        
        // Start/end time
        const startTime = plan.tasks[0].startWindow;
        const endTime = plan.tasks[0].endWindow;
        expect(startTime).toBeDefined();
        expect(endTime).toBeDefined();
        expect(new Date(startTime) < new Date(endTime)).toBe(true);
        
        // Assigned resources
        expect(Array.isArray(plan.tasks[0].resources)).toBe(true);
      });
    });

    it('should maintain data integrity when querying with sorting', async () => {
      // Act
      const ascPlans = await queryOperationPlans({
        startDate: '2026-06-01',
        endDate: '2026-06-02',
        sortBy: 'targetDate',
        sortOrder: 'asc',
      });

      const descPlans = await queryOperationPlans({
        startDate: '2026-06-01',
        endDate: '2026-06-02',
        sortBy: 'targetDate',
        sortOrder: 'desc',
      });

      // Assert - Same plans, different order
      expect(ascPlans.length).toBe(descPlans.length);
      expect(ascPlans.length).toBeGreaterThan(0);

      // Verify sorting
      for (let i = 0; i < ascPlans.length - 1; i++) {
        const curr = new Date(ascPlans[i].targetDate).getTime();
        const next = new Date(ascPlans[i + 1].targetDate).getTime();
        expect(curr).toBeLessThanOrEqual(next);
      }

      // Verify all plan IDs exist in both results
      const ascIds = new Set(ascPlans.map((p) => p.id));
      const descIds = new Set(descPlans.map((p) => p.id));
      expect(ascIds).toEqual(descIds);
    });

    it('should handle edge case of no results gracefully', async () => {
      // Act
      const plans = await queryOperationPlans({
        targetDate: '2099-12-31',
        vesselId: 'NON-EXISTENT-VESSEL-XYZ',
      });

      // Assert
      expect(Array.isArray(plans)).toBe(true);
      expect(plans).toHaveLength(0);
    });
  });
});
