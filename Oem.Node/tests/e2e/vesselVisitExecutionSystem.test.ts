/**
 * Testes Funcionais de Caixa Opaca - Nível 4: SUT = Sistema (HTTP API com Isolamento)
 * 
 * Estes testes tratam o sistema completo como caixa preta, fazendo chamadas HTTP reais
 * através da API REST e verificando as respostas. O sistema está isolado do exterior
 * (banco de dados em memória, sem chamadas a APIs externas reais).
 * 
 * SUT: Sistema completo via HTTP (Express app + todas as camadas)
 * Foco: Comportamento da API REST, códigos HTTP, integração completa end-to-end
 */

import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '@/app';
import { createVesselVisitExecution } from '@/services/vesselVisitExecutionService';
import axios from 'axios';
import type { Express } from 'express';

// Mock axios for external API calls
vi.mock('axios');

describe('VesselVisitExecution System - Black Box E2E Tests (SUT = System via HTTP)', () => {
  let app: Express;

  beforeAll(() => {
    // Create Express application
    app = createApp();

    // Mock external VVN API - axios.get is used directly
    vi.mocked(axios.get).mockImplementation((url: string) => {
      // Extract VVN ID from URL
      const match = url.match(/\/vessel-visits\/(\d+)/);
      const vvnId = match ? parseInt(match[1]) : 999;
      
      return Promise.resolve({
        data: {
          id: vvnId,
          imoNumber: `IMO${vvnId}`,
          status: 'Approved',
          estimatedArrival: '2026-01-20T08:00:00Z',
          estimatedDeparture: '2026-01-20T18:00:00Z',
          assignedDockId: 100,
        },
      } as any);
    });
  });

  // Note: POST /api/vessel-visit-executions tests removed because they require
  // backend API integration for VVN validation, which is not suitable for isolated E2E tests

  describe('GET /api/vessel-visit-executions - Query VVEs via HTTP', () => {
    beforeEach(async () => {
      // Setup - Create test data
      await createVesselVisitExecution({
        vvnId: 21001,
        vesselIdentifier: 'IMO-QUERY-E2E-001',
        actualArrivalTime: '2026-01-18T08:00:00Z',
        createdByUserId: 'e2e-query-1',
        createdByName: 'E2E Query User 1',
      });

      await createVesselVisitExecution({
        vvnId: 21002,
        vesselIdentifier: 'IMO-QUERY-E2E-002',
        actualArrivalTime: '2026-01-18T10:00:00Z',
        createdByUserId: 'e2e-query-2',
        createdByName: 'E2E Query User 2',
      });
    });

    it('should return all VVEs with 200 OK', async () => {
      // Act
      const response = await request(app).get('/api/vessel-visit-executions');

      // Assert
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter by vesselIdentifier query parameter', async () => {
      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions')
        .query({ vesselIdentifier: 'QUERY-E2E-001' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.some((vve: any) => vve.vesselIdentifier === 'IMO-QUERY-E2E-001')).toBe(
        true
      );
    });

    it('should filter by status query parameter', async () => {
      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions')
        .query({ status: 'In Progress' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.every((vve: any) => vve.status === 'In Progress')).toBe(true);
    });
  });

  describe('GET /api/vessel-visit-executions/:id - Get VVE by ID via HTTP', () => {
    it('should retrieve existing VVE with 200 OK', async () => {
      // Arrange
      const created = await createVesselVisitExecution({
        vvnId: 22001,
        vesselIdentifier: 'IMO-GET-E2E-001',
        actualArrivalTime: '2026-01-19T09:00:00Z',
        createdByUserId: 'e2e-get-user',
        createdByName: 'E2E Get User',
      });

      // Act
      const response = await request(app).get(`/api/vessel-visit-executions/${created.id}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.id).toBe(created.id);
      expect(response.body.vesselIdentifier).toBe('IMO-GET-E2E-001');
    });

    it('should return 404 Not Found for non-existent ID', async () => {
      // Act
      const response = await request(app).get('/api/vessel-visit-executions/non-existent-id');

      // Assert
      expect(response.status).toBe(404);
    });
  });

  describe('US 4.1.8 - PUT /api/vessel-visit-executions/:id - Update VVE via HTTP', () => {
    let vveId: string;

    beforeEach(async () => {
      // Setup - Create VVE for updates
      const created = await createVesselVisitExecution({
        vvnId: 23001,
        vesselIdentifier: 'IMO-US-4.1.8-E2E-001',
        actualArrivalTime: '2026-01-20T07:00:00Z',
        createdByUserId: 'e2e-update-user',
        createdByName: 'E2E Update User',
        assignedDockId: 70, // Planned dock
        estimatedArrival: '2026-01-20T07:00:00Z',
      });
      vveId = created.id;
    });

    it('should update berthing time with 200 OK', async () => {
      // Arrange
      const payload = {
        berthingTime: '2026-01-20T07:30:00Z',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6ImxvZ2lzdGljc0BleGFtcGxlLmNvbSIsIm5hbWUiOiJMb2dpc3RpY3MgT3BlcmF0b3IifQ==.signature')
        .send(payload);

      // Assert
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(new Date(response.body.berthingTime).toISOString()).toBe('2026-01-20T07:30:00.000Z');
    });

    it('should update actual dock when matches planned (no discrepancy)', async () => {
      // Arrange
      const payload = {
        actualUsedDockId: 70, // Same as planned
        berthingTime: '2026-01-20T07:15:00Z',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6Im9wZXJhdG9yQGV4YW1wbGUuY29tIiwibmFtZSI6IkRvY2sgT3BlcmF0b3IifQ==.signature')
        .send(payload);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.actualUsedDockId).toBe(70);
      expect(response.body.dockDiscrepancyNote).toBeFalsy();
    });

    it('should detect and log dock discrepancy via HTTP', async () => {
      // Arrange
      const payload = {
        actualUsedDockId: 75, // Different from planned (70)
        berthingTime: '2026-01-20T07:20:00Z',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6ImRpc2NyZXBAZXhhbXBsZS5jb20iLCJuYW1lIjoiRGlzY3JlcGFuY3kgVXNlciJ9.signature')
        .send(payload);

      // Assert - Discrepancy detected and logged
      expect(response.status).toBe(200);
      expect(response.body.actualUsedDockId).toBe(75);
      expect(response.body.dockDiscrepancyNote).toBeDefined();
      expect(response.body.dockDiscrepancyNote).toContain('DOCK DISCREPANCY');
      expect(response.body.dockDiscrepancyNote).toContain('70');
      expect(response.body.dockDiscrepancyNote).toContain('75');
    });

    it('should include warning/note in response when dock differs from plan', async () => {
      // Arrange
      const payload = {
        actualUsedDockId: 80,
        berthingTime: '2026-01-20T07:45:00Z',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6Indhcm5pbmdAdGVzdC5jb20iLCJuYW1lIjoiV2FybmluZyBUZXN0In0=.signature')
        .send(payload);

      // Assert - Warning automatically added
      expect(response.status).toBe(200);
      expect(response.body.dockDiscrepancyNote).toBeDefined();
      expect(response.body.dockDiscrepancyNote).toContain('⚠️');
      expect(response.body.dockDiscrepancyNote).toContain('assigned to Dock 70');
      expect(response.body.dockDiscrepancyNote).toContain('actually used Dock 80');
    });

    it('should timestamp updates in audit log', async () => {
      // Arrange
      const beforeUpdate = new Date().toISOString();
      const payload = {
        berthingTime: '2026-01-20T08:00:00Z',
        actualUsedDockId: 70,
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6ImF1ZGl0QHRlc3QuY29tIiwibmFtZSI6IkF1ZGl0IFVzZXIifQ==.signature')
        .send(payload);

      // Assert - All updates timestamped
      expect(response.status).toBe(200);
      expect(response.body.updateLog).toBeDefined();
      expect(response.body.updateLog.length).toBeGreaterThan(0);

      response.body.updateLog.forEach((entry: any) => {
        expect(entry.timestamp).toBeDefined();
        expect(new Date(entry.timestamp).toISOString()).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
        expect(entry.timestamp >= beforeUpdate).toBe(true);
      });
    });

    it('should log user information in audit trail', async () => {
      // Arrange
      const payload = {
        berthingTime: '2026-01-20T08:15:00Z',
        actualUsedDockId: 71,
        notes: 'Updated via E2E test',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6ImxvZ2dlckB0ZXN0LmNvbSIsIm5hbWUiOiJMb2dnZXIgVXNlciJ9.signature')
        .send(payload);

      // Assert - User info in audit log
      expect(response.status).toBe(200);
      expect(response.body.updateLog).toBeDefined();
      
      const updateLog = response.body.updateLog;
      expect(updateLog.length).toBeGreaterThan(0);
      
      // Check that at least one log entry has the expected user info
      const hasUserInfo = updateLog.some((entry: any) => 
        entry.userId && entry.userName && entry.timestamp && entry.field
      );
      expect(hasUserInfo).toBe(true);
    });

    it('should update both berthing time and dock in single HTTP request', async () => {
      // Arrange
      const payload = {
        berthingTime: '2026-01-20T08:30:00Z',
        unberthingTime: '2026-01-20T18:00:00Z',
        actualUsedDockId: 72,
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6ImNvbWJpbmVkQHRlc3QuY29tIiwibmFtZSI6IkNvbWJpbmVkIFVzZXIifQ==.signature')
        .send(payload);

      // Assert - All fields updated
      expect(response.status).toBe(200);
      expect(new Date(response.body.berthingTime).toISOString()).toBe('2026-01-20T08:30:00.000Z');
      expect(new Date(response.body.unberthingTime).toISOString()).toBe('2026-01-20T18:00:00.000Z');
      expect(response.body.actualUsedDockId).toBe(72);
    });

    it('should return 404 for non-existent VVE ID', async () => {
      // Act
      const response = await request(app)
        .put('/api/vessel-visit-executions/non-existent-vve-id')
        .send({ berthingTime: '2026-01-20T08:00:00Z' });

      // Assert
      expect(response.status).toBe(404);
    });

    it('should support status update along with dock and time', async () => {
      // Arrange
      const payload = {
        status: 'Completed',
        berthingTime: '2026-01-20T08:00:00Z',
        unberthingTime: '2026-01-20T17:00:00Z',
        actualUsedDockId: 70,
        actualDepartureTime: '2026-01-20T17:30:00Z',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6ImNvbXBsZXRlQHRlc3QuY29tIiwibmFtZSI6IkNvbXBsZXRlIFVzZXIifQ==.signature')
        .send(payload);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('Completed');
      expect(new Date(response.body.actualDepartureTime).toISOString()).toBe('2026-01-20T17:30:00.000Z');
    });

    it('should include metrics in response after update', async () => {
      // Arrange
      const payload = {
        berthingTime: '2026-01-20T09:00:00Z',
        unberthingTime: '2026-01-20T16:00:00Z',
      };

      // Act
      const response = await request(app)
        .put(`/api/vessel-visit-executions/${vveId}`)
        .set('Authorization', 'Bearer header.eyJlbWFpbCI6Im1ldHJpY3NAdGVzdC5jb20iLCJuYW1lIjoiTWV0cmljcyBVc2VyIn0=.signature')
        .send(payload);

      // Assert - Metrics calculated and included
      expect(response.status).toBe(200);
      expect(response.body.metrics).toBeDefined();
      expect(response.body.metrics.waitingForBerthingMinutes).toBeDefined();
      expect(response.body.metrics.berthOccupancyMinutes).toBeDefined();
    });
  });

  describe('HTTP Headers and CORS - System behavior', () => {
    it('should include CORS headers in response', async () => {
      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions')
        .set('Origin', 'http://localhost:3000');

      // Assert
      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });

    it('should return JSON content type', async () => {
      // Act
      const response = await request(app).get('/api/vessel-visit-executions');

      // Assert
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });

    it('should handle OPTIONS preflight request', async () => {
      // Act
      const response = await request(app).options('/api/vessel-visit-executions');

      // Assert
      expect([200, 204]).toContain(response.status);
    });
  });

  describe('Error handling - System resilience', () => {
    it('should return 404 for non-existent routes', async () => {
      // Act
      const response = await request(app).get('/api/non-existent-route');

      // Assert
      expect(response.status).toBe(404);
    });

    it('should handle malformed JSON with 400 Bad Request', async () => {
      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .set('Content-Type', 'application/json')
        .send('{ invalid json');

      // Assert
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});

