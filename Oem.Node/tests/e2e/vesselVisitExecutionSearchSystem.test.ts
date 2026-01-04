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
 * User Story 4.1.10: As a Logistics Operator, I want to search and list VVEs over a
 * given period or for a specific vessel, so that I can review execution history and
 * analyze performance.
 *
 * Acceptance Criteria:
 * - The REST API must support filtering VVEs by date range, vessel, or execution status.
 * - Results must include key execution metrics (e.g., total turnaround time, berth
 *   occupancy time, waiting time for berthing, delays in arrival, departures and operations).
 */

import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '@/app';
import { VesselVisitExecutionModel, VveStatus } from '@/models/VesselVisitExecution';
import type { Express } from 'express';
import { v4 as uuid } from 'uuid';

describe('VVE Search and List System - Black Box E2E Tests (SUT = System via HTTP)', () => {
    let app: Express;

    // Test data IDs
    let vve1Id: string;
    let vve2Id: string;
    let vve3Id: string;
    let vve4Id: string;

    beforeAll(() => {
        app = createApp();
    });

    beforeEach(async () => {
        // Create test VVEs with different characteristics for filtering tests

        // VVE 1: Completed vessel visit with all metrics available
        const vve1 = await VesselVisitExecutionModel.create({
            id: uuid(),
            vvnId: 4101,
            vesselIdentifier: 'IMO-VESSEL-ALPHA',
            actualArrivalTime: new Date('2026-01-10T08:00:00Z'),
            berthingTime: new Date('2026-01-10T08:30:00Z'), // 30 min wait
            unberthingTime: new Date('2026-01-10T16:00:00Z'), // 7.5h berth time
            actualDepartureTime: new Date('2026-01-10T17:00:00Z'), // 9h turnaround
            estimatedArrival: new Date('2026-01-10T07:30:00Z'), // 30 min late arrival
            estimatedDeparture: new Date('2026-01-10T16:30:00Z'), // 30 min late departure
            assignedDockId: 10,
            status: VveStatus.Completed,
            createdByUserId: 'e2e-user-1',
            createdByName: 'E2E Operator 1',
        });
        vve1Id = vve1.id;

        // VVE 2: In Progress vessel visit (partial metrics)
        const vve2 = await VesselVisitExecutionModel.create({
            id: uuid(),
            vvnId: 4102,
            vesselIdentifier: 'IMO-VESSEL-BETA',
            actualArrivalTime: new Date('2026-01-15T10:00:00Z'),
            berthingTime: new Date('2026-01-15T10:45:00Z'), // 45 min wait
            unberthingTime: null,
            actualDepartureTime: null,
            estimatedArrival: new Date('2026-01-15T10:00:00Z'), // On time
            estimatedDeparture: new Date('2026-01-15T20:00:00Z'),
            assignedDockId: 12,
            status: VveStatus.InProgress,
            createdByUserId: 'e2e-user-2',
            createdByName: 'E2E Operator 2',
        });
        vve2Id = vve2.id;

        // VVE 3: Completed but early arrival/departure
        const vve3 = await VesselVisitExecutionModel.create({
            id: uuid(),
            vvnId: 4103,
            vesselIdentifier: 'IMO-VESSEL-ALPHA', // Same vessel as VVE 1
            actualArrivalTime: new Date('2026-01-20T06:00:00Z'),
            berthingTime: new Date('2026-01-20T06:15:00Z'), // 15 min wait
            unberthingTime: new Date('2026-01-20T12:00:00Z'), // 5.75h berth time
            actualDepartureTime: new Date('2026-01-20T12:30:00Z'), // 6.5h turnaround
            estimatedArrival: new Date('2026-01-20T08:00:00Z'), // 2h early arrival
            estimatedDeparture: new Date('2026-01-20T14:00:00Z'), // 1.5h early departure
            assignedDockId: 15,
            status: VveStatus.Completed,
            createdByUserId: 'e2e-user-1',
            createdByName: 'E2E Operator 1',
        });
        vve3Id = vve3.id;

        // VVE 4: Cancelled visit
        const vve4 = await VesselVisitExecutionModel.create({
            id: uuid(),
            vvnId: 4104,
            vesselIdentifier: 'IMO-VESSEL-GAMMA',
            actualArrivalTime: new Date('2026-01-25T14:00:00Z'),
            berthingTime: null,
            unberthingTime: null,
            actualDepartureTime: null,
            estimatedArrival: new Date('2026-01-25T14:00:00Z'),
            estimatedDeparture: new Date('2026-01-25T22:00:00Z'),
            assignedDockId: 8,
            status: VveStatus.Cancelled,
            createdByUserId: 'e2e-user-3',
            createdByName: 'E2E Operator 3',
        });
        vve4Id = vve4.id;
    });

    describe('GET /api/vessel-visit-executions - Filter by date range', () => {
        it('should filter VVEs within a specific date range and return 200', async () => {
            // Arrange - Date range that includes VVE 1 and VVE 2
            const fromDate = '2026-01-10';
            const toDate = '2026-01-16';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ fromDate, toDate })
                .expect('Content-Type', /json/);

            // Assert
            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);

            const vesselIds = response.body.map((vve: any) => vve.vesselIdentifier);
            expect(vesselIds).toContain('IMO-VESSEL-ALPHA');
            expect(vesselIds).toContain('IMO-VESSEL-BETA');
            expect(vesselIds).not.toContain('IMO-VESSEL-GAMMA');
        });

        it('should filter VVEs from a specific start date', async () => {
            // Arrange - Only fromDate (Jan 20 onwards)
            const fromDate = '2026-01-20';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ fromDate })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            const vvnIds = response.body.map((vve: any) => vve.vvnId);
            expect(vvnIds).toContain(4103);
            expect(vvnIds).toContain(4104);
        });

        it('should filter VVEs until a specific end date', async () => {
            // Arrange - Only toDate (until Jan 15)
            const toDate = '2026-01-15T23:59:59Z';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ toDate })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            const vvnIds = response.body.map((vve: any) => vve.vvnId);
            expect(vvnIds).toContain(4101);
            expect(vvnIds).toContain(4102);
        });

        it('should return empty array when no VVEs match date range', async () => {
            // Arrange - Date range with no VVEs
            const fromDate = '2026-03-01';
            const toDate = '2026-03-31';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ fromDate, toDate })
                .expect(200);

            // Assert
            expect(response.body).toEqual([]);
        });
    });

    describe('GET /api/vessel-visit-executions - Filter by vessel', () => {
        it('should filter VVEs by vessel identifier (IMO number)', async () => {
            // Arrange
            const vesselIdentifier = 'IMO-VESSEL-ALPHA';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ vesselIdentifier })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((vve: any) => {
                expect(vve.vesselIdentifier).toBe('IMO-VESSEL-ALPHA');
            });
        });

        it('should support partial vessel identifier search (case-insensitive)', async () => {
            // Arrange - Partial match
            const vesselIdentifier = 'alpha';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ vesselIdentifier })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((vve: any) => {
                expect(vve.vesselIdentifier.toLowerCase()).toContain('alpha');
            });
        });

        it('should return empty array when vessel not found', async () => {
            // Arrange
            const vesselIdentifier = 'IMO-NONEXISTENT';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ vesselIdentifier })
                .expect(200);

            // Assert
            expect(response.body).toEqual([]);
        });
    });

    describe('GET /api/vessel-visit-executions - Filter by execution status', () => {
        it('should filter VVEs by InProgress status', async () => {
            // Arrange
            const status = 'InProgress';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(1);
            expect(response.body[0].vesselIdentifier).toBe('IMO-VESSEL-BETA');
            expect(response.body[0].status).toBe('InProgress');
        });

        it('should filter VVEs by Completed status', async () => {
            // Arrange
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((vve: any) => {
                expect(vve.status).toBe('Completed');
            });
        });

        it('should filter VVEs by Cancelled status', async () => {
            // Arrange
            const status = 'Cancelled';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(1);
            expect(response.body[0].vesselIdentifier).toBe('IMO-VESSEL-GAMMA');
            expect(response.body[0].status).toBe('Cancelled');
        });
    });

    describe('GET /api/vessel-visit-executions - Combined filters', () => {
        it('should combine date range and vessel filters', async () => {
            // Arrange - ALPHA vessel in January 2026
            const fromDate = '2026-01-01';
            const toDate = '2026-01-31';
            const vesselIdentifier = 'ALPHA';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ fromDate, toDate, vesselIdentifier })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((vve: any) => {
                expect(vve.vesselIdentifier).toContain('ALPHA');
            });
        });

        it('should combine date range and status filters', async () => {
            // Arrange - Date range that includes VVE 1 (Jan 10) and VVE 3 (Jan 20), both Completed
            const fromDate = '2026-01-10';
            const toDate = '2026-01-25';
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ fromDate, toDate, status })
                .expect(200);

            // Assert - Should return 2 Completed VVEs in the date range
            expect(response.body.length).toBe(2);
            response.body.forEach((vve: any) => {
                expect(vve.status).toBe('Completed');
            });
            const vvnIds = response.body.map((vve: any) => vve.vvnId);
            expect(vvnIds).toContain(4101);
            expect(vvnIds).toContain(4103);
        });

        it('should combine all filters: date range, vessel, and status', async () => {
            // Arrange
            const fromDate = '2026-01-01';
            const toDate = '2026-01-31';
            const vesselIdentifier = 'ALPHA';
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ fromDate, toDate, vesselIdentifier, status })
                .expect(200);

            // Assert
            expect(response.body.length).toBe(2);
            response.body.forEach((vve: any) => {
                expect(vve.vesselIdentifier).toContain('ALPHA');
                expect(vve.status).toBe('Completed');
            });
        });
    });

    describe('GET /api/vessel-visit-executions - Execution metrics (US 4.1.10)', () => {
        it('should return turnaround time metric for completed visits', async () => {
            // Arrange
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert - Find VVE 1 (9h turnaround = 540 minutes)
            const vve1 = response.body.find((v: any) => v.vvnId === 4101);
            expect(vve1.metrics).toBeDefined();
            expect(vve1.metrics.turnaroundTimeMinutes).toBe(540);
        });

        it('should return berth occupancy time metric', async () => {
            // Arrange
            const vesselIdentifier = 'IMO-VESSEL-ALPHA';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ vesselIdentifier, status: 'Completed' })
                .expect(200);

            // Assert - VVE 1 has 7.5h berth time = 450 minutes
            const vve1 = response.body.find((v: any) => v.vvnId === 4101);
            expect(vve1.metrics.berthOccupancyMinutes).toBe(450);

            // VVE 3 has 5.75h berth time = 345 minutes
            const vve3 = response.body.find((v: any) => v.vvnId === 4103);
            expect(vve3.metrics.berthOccupancyMinutes).toBe(345);
        });

        it('should return waiting time for berthing metric', async () => {
            // Arrange
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert - VVE 1 waited 30 minutes for berthing
            const vve1 = response.body.find((v: any) => v.vvnId === 4101);
            expect(vve1.metrics.waitingForBerthingMinutes).toBe(30);

            // VVE 3 waited 15 minutes for berthing
            const vve3 = response.body.find((v: any) => v.vvnId === 4103);
            expect(vve3.metrics.waitingForBerthingMinutes).toBe(15);
        });

        it('should return arrival delay metric (positive for late arrivals)', async () => {
            // Arrange
            const vesselIdentifier = 'IMO-VESSEL-ALPHA';
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ vesselIdentifier, status })
                .expect(200);

            // Assert - VVE 1 arrived 30 minutes late (positive delay)
            const vve1 = response.body.find((v: any) => v.vvnId === 4101);
            expect(vve1.metrics.arrivalDelayMinutes).toBe(30);

            // VVE 3 arrived 120 minutes early (negative delay)
            const vve3 = response.body.find((v: any) => v.vvnId === 4103);
            expect(vve3.metrics.arrivalDelayMinutes).toBe(-120);
        });

        it('should return departure delay metric', async () => {
            // Arrange
            const status = 'Completed';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert - VVE 1 departed 30 minutes late
            const vve1 = response.body.find((v: any) => v.vvnId === 4101);
            expect(vve1.metrics.departureDelayMinutes).toBe(30);

            // VVE 3 departed 90 minutes early
            const vve3 = response.body.find((v: any) => v.vvnId === 4103);
            expect(vve3.metrics.departureDelayMinutes).toBe(-90);
        });

        it('should return null metrics for incomplete VVEs', async () => {
            // Arrange
            const status = 'InProgress';

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .query({ status })
                .expect(200);

            // Assert - VVE 2 is in progress, so some metrics are null
            const vve2 = response.body[0];
            expect(vve2.metrics).toBeDefined();
            expect(vve2.metrics.turnaroundTimeMinutes).toBeNull();
            expect(vve2.metrics.departureDelayMinutes).toBeNull();
            expect(vve2.metrics.berthOccupancyMinutes).toBeNull();
            // But waiting time for berthing should be calculated
            expect(vve2.metrics.waitingForBerthingMinutes).toBe(45);
            // And arrival delay should be 0 (on time)
            expect(vve2.metrics.arrivalDelayMinutes).toBe(0);
        });
    });

    describe('GET /api/vessel-visit-executions - List all without filters', () => {
        it('should return all VVEs when no filters applied', async () => {
            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .expect(200);

            // Assert
            expect(response.body.length).toBe(4);
        });

        it('should return VVEs sorted by actual arrival time (descending)', async () => {
            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions')
                .expect(200);

            // Assert - Should be sorted newest to oldest
            expect(response.body[0].vvnId).toBe(4104); // Jan 25
            expect(response.body[1].vvnId).toBe(4103); // Jan 20
            expect(response.body[2].vvnId).toBe(4102); // Jan 15
            expect(response.body[3].vvnId).toBe(4101); // Jan 10
        });
    });

    describe('GET /api/vessel-visit-executions/:id - Get single VVE with metrics', () => {
        it('should return VVE by ID with complete metrics', async () => {
            // Act
            const response = await request(app)
                .get(`/api/vessel-visit-executions/${vve1Id}`)
                .expect(200);

            // Assert
            expect(response.body.id).toBe(vve1Id);
            expect(response.body.vesselIdentifier).toBe('IMO-VESSEL-ALPHA');
            expect(response.body.metrics).toBeDefined();
            expect(response.body.metrics.turnaroundTimeMinutes).toBe(540);
            expect(response.body.metrics.berthOccupancyMinutes).toBe(450);
            expect(response.body.metrics.waitingForBerthingMinutes).toBe(30);
            expect(response.body.metrics.arrivalDelayMinutes).toBe(30);
            expect(response.body.metrics.departureDelayMinutes).toBe(30);
        });

        it('should return 404 for non-existent VVE', async () => {
            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions/non-existent-id')
                .expect(404);

            // Assert
            expect(response.body.message || response.body.error).toBeDefined();
        });
    });
});

