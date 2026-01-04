/**
 * Testes Funcionais de Caixa Opaca - Nível 1: SUT = Classe (incidentService)
 * 
 * Testes para US4.1.13: Record and manage incidents that affect port operations
 * 
 * Critérios de Aceitação:
 * - CRUD operations via REST API
 * - Filtering by vessel, date range, severity, status
 * - Associate/detach VVEs
 * - Auto-generate incident ID
 * - Auto-calculate duration when resolved
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
    createIncident,
    updateIncident,
    getIncident,
    queryIncidents,
    deleteIncident,
    type CreateIncidentRequest,
    type UpdateIncidentRequest,
} from '@/services/incidentService';

describe('Incident Service - Black Box Tests (SUT = Class)', () => {
    describe('createIncident - US4.1.13', () => {
        it('should create incident with required fields and generate unique ID', async () => {
            const request: CreateIncidentRequest = {
                incidentTypeId: 'type-001',
                title: 'Crane Malfunction',
                description: 'Crane stopped working during loading',
                severity: 'Major',
                startTime: '2026-01-15T09:00:00Z',
                createdByUserId: 'user-001',
                createdByName: 'Test Operator',
            };

            const result = await createIncident(request);

            expect(result).toBeDefined();
            expect(result.id).toBeDefined();
            expect(result.id).toHaveLength(36); // UUID format
            expect(result.title).toBe('Crane Malfunction');
            expect(result.severity).toBe('Major');
            expect(result.status).toBe('Active'); // Must be Active when created
        });

        it('should set status to Active on creation (active incident)', async () => {
            const request: CreateIncidentRequest = {
                incidentTypeId: 'type-002',
                title: 'Weather Delay',
                description: 'High winds delaying operations',
                severity: 'Minor',
                startTime: '2026-01-15T10:00:00Z',
                createdByUserId: 'user-002',
                createdByName: 'Weather Observer',
            };

            const result = await createIncident(request);

            expect(result.status).toBe('Active');
            expect(result.endTime).toBeUndefined();
        });

        it('should accept affected VVEs when creating incident', async () => {
            const request: CreateIncidentRequest = {
                incidentTypeId: 'type-003',
                title: 'Dock Congestion',
                description: 'Multiple vessels waiting',
                severity: 'Minor',
                startTime: '2026-01-15T11:00:00Z',
                createdByUserId: 'user-003',
                createdByName: 'Dock Manager',
                affectedVVEs: ['VVE-0001', 'VVE-0002'],
                scope: 'Specific',
            };

            const result = await createIncident(request);

            expect(result.affectedVVEs).toEqual(['VVE-0001', 'VVE-0002']);
            expect(result.scope).toBe('Specific');
        });

        it('should support different severity levels', async () => {
            const severities = ['Minor', 'Major', 'Critical'] as const;

            for (const severity of severities) {
                const request: CreateIncidentRequest = {
                    incidentTypeId: 'type-004',
                    title: `Severity ${severity} Incident`,
                    description: 'Testing severity',
                    severity,
                    startTime: '2026-01-15T12:00:00Z',
                    createdByUserId: 'user-004',
                    createdByName: 'Tester',
                };

                const result = await createIncident(request);
                expect(result.severity).toBe(severity);
            }
        });
    });

    describe('updateIncident - US4.1.13', () => {
        let incidentId: string;

        beforeEach(async () => {
            const created = await createIncident({
                incidentTypeId: 'type-update',
                title: 'Update Test Incident',
                description: 'Will be updated',
                severity: 'Minor',
                startTime: '2026-01-16T08:00:00Z',
                createdByUserId: 'user-update',
                createdByName: 'Update User',
            });
            incidentId = created.id;
        });

        it('should update incident description', async () => {
            const updatePayload: UpdateIncidentRequest = {
                description: 'Updated description with more details',
            };

            const result = await updateIncident(incidentId, updatePayload);

            expect(result).toBeDefined();
            expect(result?.description).toBe('Updated description with more details');
        });

        it('should update severity level', async () => {
            const updatePayload: UpdateIncidentRequest = {
                severity: 'Critical',
            };

            const result = await updateIncident(incidentId, updatePayload);

            expect(result?.severity).toBe('Critical');
        });

        it('should update affected VVEs (associate/detach)', async () => {
            // Associate VVEs
            let result = await updateIncident(incidentId, {
                affectedVVEs: ['VVE-0010', 'VVE-0011', 'VVE-0012'],
            });

            expect(result?.affectedVVEs).toEqual(['VVE-0010', 'VVE-0011', 'VVE-0012']);

            // Detach one VVE
            result = await updateIncident(incidentId, {
                affectedVVEs: ['VVE-0010', 'VVE-0012'],
            });

            expect(result?.affectedVVEs).toEqual(['VVE-0010', 'VVE-0012']);
        });

        it('should resolve incident and auto-calculate duration', async () => {
            const updatePayload: UpdateIncidentRequest = {
                endTime: '2026-01-16T10:30:00Z', // 2.5 hours after start (08:00)
            };

            const result = await updateIncident(incidentId, updatePayload);

            expect(result?.status).toBe('Resolved');
            expect(result?.endTime).toBeDefined();
            expect(result?.durationMinutes).toBe(150); // 2.5 hours = 150 minutes
        });

        it('should allow reactivating a resolved incident', async () => {
            // First resolve
            await updateIncident(incidentId, { endTime: '2026-01-16T10:00:00Z' });

            // Then reactivate
            const result = await updateIncident(incidentId, {
                status: 'Active',
            });

            expect(result?.status).toBe('Active');
            expect(result?.endTime).toBeUndefined();
        });

        it('should return null for non-existent incident', async () => {
            const result = await updateIncident('non-existent-id', {
                description: 'Should fail',
            });

            expect(result).toBeNull();
        });
    });

    describe('getIncident - US4.1.13', () => {
        it('should retrieve incident by ID', async () => {
            const created = await createIncident({
                incidentTypeId: 'type-get',
                title: 'Get Test Incident',
                description: 'Retrievable incident',
                severity: 'Major',
                startTime: '2026-01-17T09:00:00Z',
                createdByUserId: 'user-get',
                createdByName: 'Get User',
            });

            const result = await getIncident(created.id);

            expect(result).toBeDefined();
            expect(result?.id).toBe(created.id);
            expect(result?.title).toBe('Get Test Incident');
        });

        it('should return null for non-existent ID', async () => {
            const result = await getIncident('non-existent-id');

            expect(result).toBeNull();
        });
    });

    describe('queryIncidents - US4.1.13 Filtering', () => {
        beforeEach(async () => {
            // Setup test data with various attributes
            await createIncident({
                incidentTypeId: 'type-query',
                title: 'Active Minor Incident',
                description: 'For query test',
                severity: 'Minor',
                startTime: '2026-01-18T08:00:00Z',
                createdByUserId: 'user-q1',
                createdByName: 'Query User 1',
            });

            await createIncident({
                incidentTypeId: 'type-query',
                title: 'Active Critical Incident',
                description: 'Critical for query test',
                severity: 'Critical',
                startTime: '2026-01-18T09:00:00Z',
                createdByUserId: 'user-q2',
                createdByName: 'Query User 2',
            });

            // Resolved incident
            const resolved = await createIncident({
                incidentTypeId: 'type-query',
                title: 'Resolved Incident',
                description: 'Resolved for query test',
                severity: 'Major',
                startTime: '2026-01-18T10:00:00Z',
                createdByUserId: 'user-q3',
                createdByName: 'Query User 3',
            });
            await updateIncident(resolved.id, { endTime: '2026-01-18T12:00:00Z' });
        });

        it('should filter by status (active/resolved)', async () => {
            const activeIncidents = await queryIncidents({ status: 'Active' });

            expect(activeIncidents.length).toBeGreaterThan(0);
            expect(activeIncidents.every((i) => i.status === 'Active')).toBe(true);
        });

        it('should filter by severity', async () => {
            const criticalIncidents = await queryIncidents({ severity: 'Critical' });

            expect(criticalIncidents.length).toBeGreaterThan(0);
            expect(criticalIncidents.every((i) => i.severity === 'Critical')).toBe(true);
        });

        it('should filter by date range', async () => {
            const incidents = await queryIncidents({
                fromDate: '2026-01-18T00:00:00Z',
                toDate: '2026-01-18T23:59:59Z',
            });

            expect(incidents.length).toBeGreaterThanOrEqual(3);
        });

        it('should combine multiple filters', async () => {
            const incidents = await queryIncidents({
                status: 'Active',
                severity: 'Minor',
            });

            expect(incidents.length).toBeGreaterThan(0);
            expect(incidents.every((i) => i.status === 'Active' && i.severity === 'Minor')).toBe(true);
        });
    });

    describe('deleteIncident - US4.1.13', () => {
        it('should delete incident and return true', async () => {
            const created = await createIncident({
                incidentTypeId: 'type-delete',
                title: 'Delete Test Incident',
                description: 'Will be deleted',
                severity: 'Minor',
                startTime: '2026-01-19T08:00:00Z',
                createdByUserId: 'user-delete',
                createdByName: 'Delete User',
            });

            const result = await deleteIncident(created.id);

            expect(result).toBe(true);

            // Verify deletion
            const fetched = await getIncident(created.id);
            expect(fetched).toBeNull();
        });

        it('should return false for non-existent incident', async () => {
            const result = await deleteIncident('non-existent-id');

            expect(result).toBe(false);
        });
    });
});
