/**
 * Testes Funcionais de Caixa Opaca - Nível 3: SUT = Aplicação (Controller + Service + Model)
 * 
 * Estes testes verificam o comportamento completo da aplicação internamente,
 * testando a integração entre controller, service e model sem HTTP.
 * 
 * SUT: vesselVisitExecutionController + vesselVisitExecutionService + VesselVisitExecutionModel
 * Foco: Fluxo completo de request/response, validações, tratamento de erros
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import {
  create,
  query,
  getById,
  update,
} from '@/controllers/vesselVisitExecutionController';
import {
  createVesselVisitExecution,
} from '@/services/vesselVisitExecutionService';

describe('VesselVisitExecution Application - Black Box Tests (SUT = Application)', () => {
  // Mock response object
  function mockResponse() {
    const res = {} as Response;
    res.status = vi.fn().mockReturnValue(res);
    res.json = vi.fn().mockReturnValue(res);
    res.send = vi.fn().mockReturnValue(res);
    return res;
  }

  // Mock next function
  const mockNext: NextFunction = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Create VVE - Application flow', () => {
    it('should create VVE through controller with user context', async () => {
      // Arrange
      const req = {
        headers: {
          'x-user-id': 'app-user-001',
          'x-user-name': 'Application User 1',
        },
        body: {
          vvnId: 9001,
          vesselIdentifier: 'IMO-APP-001',
          actualArrivalTime: '2026-01-13T08:00:00Z',
          notes: 'Created via controller',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Mock VVN fetch
      vi.mock('@/services/vesselVisitExecutionService', async () => {
        const actual = await vi.importActual('@/services/vesselVisitExecutionService');
        return {
          ...actual,
          fetchVvnById: vi.fn().mockResolvedValue({
            id: 9001,
            imoNumber: 'IMO-APP-001',
            status: 'Approved',
            estimatedArrival: '2026-01-13T08:00:00Z',
            estimatedDeparture: '2026-01-13T18:00:00Z',
            assignedDockId: 50,
          }),
        };
      });

      // Act
      await create(req, res, mockNext);

      // Assert
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalled();
      const responseData = (res.json as any).mock.calls[0][0];
      expect(responseData.vvnId).toBe(9001);
      expect(responseData.createdByUserId).toBe('app-user-001');
    });
  });

  describe('Query VVEs - Application filtering', () => {
    beforeEach(async () => {
      // Setup - Create test data
      await createVesselVisitExecution({
        vvnId: 10001,
        vesselIdentifier: 'IMO-APP-QUERY-001',
        actualArrivalTime: '2026-01-14T08:00:00Z',
        createdByUserId: 'query-user-1',
        createdByName: 'Query User 1',
      });

      await createVesselVisitExecution({
        vvnId: 10002,
        vesselIdentifier: 'IMO-APP-QUERY-002',
        actualArrivalTime: '2026-01-14T10:00:00Z',
        createdByUserId: 'query-user-2',
        createdByName: 'Query User 2',
      });
    });

    it('should query VVEs through controller with filters', async () => {
      // Arrange
      const req = {
        query: {
          vesselIdentifier: 'APP-QUERY-001',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await query(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const results = (res.json as any).mock.calls[0][0];
      expect(Array.isArray(results)).toBe(true);
      expect(results.some((vve: any) => vve.vesselIdentifier === 'IMO-APP-QUERY-001')).toBe(
        true
      );
    });

    it('should handle status filter in query', async () => {
      // Arrange
      const req = {
        query: {
          status: 'In Progress',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await query(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const results = (res.json as any).mock.calls[0][0];
      expect(results.every((vve: any) => vve.status === 'In Progress')).toBe(true);
    });
  });

  describe('Get VVE by ID - Application retrieval', () => {
    let vveId: string;

    beforeEach(async () => {
      const created = await createVesselVisitExecution({
        vvnId: 11001,
        vesselIdentifier: 'IMO-APP-GET-001',
        actualArrivalTime: '2026-01-15T09:00:00Z',
        createdByUserId: 'get-user',
        createdByName: 'Get User',
      });
      vveId = created.id;
    });

    it('should retrieve VVE through controller', async () => {
      // Arrange
      const req = {
        params: { id: vveId },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await getById(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(result.id).toBe(vveId);
      expect(result.vesselIdentifier).toBe('IMO-APP-GET-001');
    });

    it('should return 404 when VVE not found', async () => {
      // Arrange
      const req = {
        params: { id: 'non-existent-vve-id' },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await getById(req, res, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      const error = (mockNext as any).mock.calls[0][0];
      expect(error.status).toBe(404);
    });
  });

  describe('US 4.1.8 - Update VVE through application layer', () => {
    let vveId: string;

    beforeEach(async () => {
      const created = await createVesselVisitExecution({
        vvnId: 12001,
        vesselIdentifier: 'IMO-APP-US-4.1.8-001',
        actualArrivalTime: '2026-01-16T07:00:00Z',
        createdByUserId: 'app-update-user',
        createdByName: 'App Update User',
        assignedDockId: 60,
        estimatedArrival: '2026-01-16T07:00:00Z',
      });
      vveId = created.id;
    });

    it('should update berthing time through controller', async () => {
      // Arrange
      const req = {
        params: { id: vveId },
        body: {
          berthingTime: '2026-01-16T07:30:00Z',
        },
        tokenData: {
          email: 'logistics@example.com',
          name: 'Logistics Operator',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(new Date(result.berthingTime).toISOString()).toBe('2026-01-16T07:30:00.000Z');
    });

    it('should update actual dock and detect discrepancy through controller', async () => {
      // Arrange
      const req = {
        params: { id: vveId },
        body: {
          actualUsedDockId: 65, // Different from planned (60)
          berthingTime: '2026-01-16T07:45:00Z',
        },
        tokenData: {
          email: 'operator@example.com',
          name: 'Dock Operator',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(result.actualUsedDockId).toBe(65);
      expect(result.dockDiscrepancyNote).toBeDefined();
      expect(result.dockDiscrepancyNote).toContain('DOCK DISCREPANCY');
    });

    it('should include user info in audit log from token', async () => {
      // Arrange
      const req = {
        params: { id: vveId },
        body: {
          berthingTime: '2026-01-16T08:00:00Z',
          actualUsedDockId: 60,
        },
        tokenData: {
          email: 'auditor@example.com',
          name: 'Audit User',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(result.updateLog).toBeDefined();
      expect(result.updateLog.length).toBeGreaterThan(0);
      const lastLog = result.updateLog[result.updateLog.length - 1];
      expect(lastLog.userId).toBe('auditor@example.com');
      expect(lastLog.userName).toBe('Audit User');
    });

    it('should handle anonymous user updates', async () => {
      // Arrange
      const req = {
        params: { id: vveId },
        body: {
          notes: 'Updated without auth',
        },
        tokenData: undefined,
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(result.notes).toBe('Updated without auth');
    });

    it('should update both berthing time and dock in single request', async () => {
      // Arrange
      const req = {
        params: { id: vveId },
        body: {
          berthingTime: '2026-01-16T08:15:00Z',
          unberthingTime: '2026-01-16T18:00:00Z',
          actualUsedDockId: 61,
        },
        tokenData: {
          email: 'combined@example.com',
          name: 'Combined Update User',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(new Date(result.berthingTime).toISOString()).toBe('2026-01-16T08:15:00.000Z');
      expect(new Date(result.unberthingTime).toISOString()).toBe('2026-01-16T18:00:00.000Z');
      expect(result.actualUsedDockId).toBe(61);
    });

    it('should return 404 when updating non-existent VVE', async () => {
      // Arrange
      const req = {
        params: { id: 'fake-vve-id' },
        body: {
          berthingTime: '2026-01-16T08:00:00Z',
        },
        tokenData: {
          email: 'test@example.com',
          name: 'Test User',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      const error = (mockNext as any).mock.calls[0][0];
      expect(error.status).toBe(404);
    });

    it('should timestamp updates through controller flow', async () => {
      // Arrange
      const beforeUpdate = new Date();
      const req = {
        params: { id: vveId },
        body: {
          berthingTime: '2026-01-16T08:30:00Z',
          actualUsedDockId: 62,
        },
        tokenData: {
          email: 'timestamp@example.com',
          name: 'Timestamp User',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert
      expect(res.json).toHaveBeenCalled();
      const result = (res.json as any).mock.calls[0][0];
      expect(result.updateLog).toBeDefined();

      result.updateLog.forEach((entry: any) => {
        const timestamp = new Date(entry.timestamp);
        expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
      });
    });
  });

  describe('Error handling - Application error flow', () => {
    it('should handle service errors and pass to error handler', async () => {
      // Arrange
      const req = {
        params: { id: 'error-trigger-id' },
        body: {
          berthingTime: 'invalid-date-format',
        },
        tokenData: {
          email: 'error@example.com',
          name: 'Error User',
        },
      } as unknown as Request;

      const res = mockResponse();

      // Act
      await update(req, res, mockNext);

      // Assert - Error should be passed to next()
      expect(mockNext).toHaveBeenCalled();
    });
  });
});

