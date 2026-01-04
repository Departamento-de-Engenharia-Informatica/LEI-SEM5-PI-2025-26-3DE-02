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

  /**
   * US 4.1.10: Search and list VVEs over a given period or for a specific vessel
   * Tests for filtering at the application level (Controller + Service + Model)
   */
  describe('US 4.1.10 - Search and list VVEs - Application layer filtering', () => {
    beforeEach(async () => {
      // Create test VVEs with different vessels and dates
      await createVesselVisitExecution({
        vvnId: 41010,
        vesselIdentifier: 'IMO-APP-ALPHA-001',
        actualArrivalTime: '2026-03-01T08:00:00Z',
        createdByUserId: 'app-search-user',
        createdByName: 'App Search User',
        estimatedArrival: '2026-03-01T07:30:00Z',
        estimatedDeparture: '2026-03-01T18:00:00Z',
      });

      await createVesselVisitExecution({
        vvnId: 41011,
        vesselIdentifier: 'IMO-APP-BETA-001',
        actualArrivalTime: '2026-03-10T12:00:00Z',
        createdByUserId: 'app-search-user',
        createdByName: 'App Search User',
        estimatedArrival: '2026-03-10T12:00:00Z',
      });

      await createVesselVisitExecution({
        vvnId: 41012,
        vesselIdentifier: 'IMO-APP-ALPHA-001',
        actualArrivalTime: '2026-03-20T06:00:00Z',
        createdByUserId: 'app-search-user',
        createdByName: 'App Search User',
      });
    });

    describe('Date range filtering through controller', () => {
      it('should filter VVEs by date range through controller', async () => {
        // Arrange
        const req = {
          query: {
            fromDate: '2026-03-01',
            toDate: '2026-03-15',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(2);
        const vvnIds = results.map((r: any) => r.vvnId);
        expect(vvnIds).toContain(41010);
        expect(vvnIds).toContain(41011);
      });

      it('should filter VVEs with only fromDate', async () => {
        // Arrange
        const req = {
          query: {
            fromDate: '2026-03-15',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(1);
        expect(results[0].vvnId).toBe(41012);
      });

      it('should filter VVEs with only toDate', async () => {
        // Arrange
        const req = {
          query: {
            toDate: '2026-03-05',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(1);
        expect(results[0].vvnId).toBe(41010);
      });
    });

    describe('Vessel filtering through controller', () => {
      it('should filter VVEs by vessel identifier', async () => {
        // Arrange
        const req = {
          query: {
            vesselIdentifier: 'IMO-APP-ALPHA-001',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(2);
        results.forEach((vve: any) => {
          expect(vve.vesselIdentifier).toBe('IMO-APP-ALPHA-001');
        });
      });

      it('should filter VVEs with partial vessel identifier (case-insensitive)', async () => {
        // Arrange
        const req = {
          query: {
            vesselIdentifier: 'beta',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(1);
        expect(results[0].vesselIdentifier).toBe('IMO-APP-BETA-001');
      });
    });

    describe('Status filtering through controller', () => {
      it('should filter VVEs by status', async () => {
        // Arrange
        const req = {
          query: {
            status: 'InProgress',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        results.forEach((vve: any) => {
          expect(vve.status).toBe('InProgress');
        });
      });
    });

    describe('Combined filters through controller', () => {
      it('should combine date range and vessel filters', async () => {
        // Arrange
        const req = {
          query: {
            fromDate: '2026-03-01',
            toDate: '2026-03-31',
            vesselIdentifier: 'ALPHA',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(2);
        results.forEach((vve: any) => {
          expect(vve.vesselIdentifier).toContain('ALPHA');
        });
      });

      it('should combine all filters: date range, vessel, and status', async () => {
        // Arrange
        const req = {
          query: {
            fromDate: '2026-03-01',
            toDate: '2026-03-31',
            vesselIdentifier: 'ALPHA',
            status: 'InProgress',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(2);
        results.forEach((vve: any) => {
          expect(vve.vesselIdentifier).toContain('ALPHA');
          expect(vve.status).toBe('InProgress');
        });
      });
    });

    describe('Metrics inclusion in query results through controller', () => {
      it('should return metrics with filtered VVEs', async () => {
        // Arrange
        const req = {
          query: {
            vesselIdentifier: 'ALPHA',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBeGreaterThan(0);
        results.forEach((vve: any) => {
          expect(vve.metrics).toBeDefined();
          expect(vve.metrics.turnaroundTimeMinutes).toBeDefined();
          expect(vve.metrics.arrivalDelayMinutes).toBeDefined();
          expect(vve.metrics.departureDelayMinutes).toBeDefined();
          expect(vve.metrics.waitingForBerthingMinutes).toBeDefined();
          expect(vve.metrics.berthOccupancyMinutes).toBeDefined();
        });
      });

      it('should calculate arrival delay correctly in filtered results', async () => {
        // Arrange - VVE 41010 arrived 30 minutes late (08:00 vs 07:30 estimated)
        const req = {
          query: {
            vvnId: '41010',
          },
        } as unknown as Request;

        const res = mockResponse();

        // Act
        await query(req, res, mockNext);

        // Assert
        expect(res.json).toHaveBeenCalled();
        const results = (res.json as any).mock.calls[0][0];
        expect(results.length).toBe(1);
        expect(results[0].metrics.arrivalDelayMinutes).toBe(30); // 30 min late
      });
    });
  });
});

