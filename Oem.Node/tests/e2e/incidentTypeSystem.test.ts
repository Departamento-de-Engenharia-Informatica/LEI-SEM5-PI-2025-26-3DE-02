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

import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '@/app';
import { IncidentTypeModel } from '@/models/IncidentType';
import { createIncidentType } from '@/services/incidentTypeService';
import type { Express } from 'express';

describe('IncidentType System - Black Box E2E Tests (SUT = System via HTTP)', () => {
    let app: Express;

    beforeEach(async () => {
        // Create Express application
        app = createApp();
        
        // Clear database
        await IncidentTypeModel.deleteMany({});
    });

    describe('POST /api/incident-types - Create Incident Type', () => {
        it('should create valid incident type and return 201 Created', async () => {
            // Arrange
            const payload = {
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Equipment malfunctions and breakdowns',
                severity: 'Critical'
            };

            // Act
            const response = await request(app)
                .post('/api/incident-types')
                .send(payload);

            // Assert
            expect(response.status).toBe(201);
            expect(response.body).toBeDefined();
            expect(response.body.id).toBeDefined();
            expect(response.body.code).toBe('T-INC001');
            expect(response.body.name).toBe('Equipment Failure');
            expect(response.body.severity).toBe('Critical');
            expect(response.body.isActive).toBe(true);
        });

        it('should create hierarchical incident type with parent', async () => {
            // Arrange
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Environmental Conditions',
                description: 'Weather and environmental factors',
                severity: 'Minor'
            });

            const childPayload = {
                code: 'T-INC002',
                name: 'Fog',
                description: 'Heavy fog affecting visibility',
                severity: 'Major',
                parentId: parent.id
            };

            // Act
            const response = await request(app)
                .post('/api/incident-types')
                .send(childPayload);

            // Assert
            expect(response.status).toBe(201);
            expect(response.body.parentId).toBe(parent.id);
            expect(response.body.name).toBe('Fog');
        });

        it('should return 400 for invalid code format', async () => {
            // Arrange
            const payload = {
                code: 'INVALID-FORMAT',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            };

            // Act
            const response = await request(app)
                .post('/api/incident-types')
                .send(payload);

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('must follow the pattern');
        });

        it('should return 400 for duplicate code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Type 1',
                description: 'Description 1',
                severity: 'Minor'
            });

            const payload = {
                code: 'T-INC001',
                name: 'Type 2',
                description: 'Description 2',
                severity: 'Major'
            };

            // Act
            const response = await request(app)
                .post('/api/incident-types')
                .send(payload);

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('already exists');
        });

        it('should return 400 for duplicate name', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Description 1',
                severity: 'Minor'
            });

            const payload = {
                code: 'T-INC002',
                name: 'Equipment Failure',
                description: 'Description 2',
                severity: 'Major'
            };

            // Act
            const response = await request(app)
                .post('/api/incident-types')
                .send(payload);

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('already exists');
        });

        it('should return 400 for non-existent parent', async () => {
            // Arrange
            const payload = {
                code: 'T-INC001',
                name: 'Child Type',
                description: 'Child type',
                severity: 'Major',
                parentId: 'non-existent-parent-id'
            };

            // Act
            const response = await request(app)
                .post('/api/incident-types')
                .send(payload);

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('not found');
        });
    });

    describe('PUT /api/incident-types/:id - Update Incident Type', () => {
        it('should update incident type and return updated object', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Original Name',
                description: 'Original Description',
                severity: 'Minor'
            });

            const updatePayload = {
                name: 'Updated Name',
                severity: 'Critical'
            };

            // Act
            const response = await request(app)
                .put(`/api/incident-types/${created.id}`)
                .send(updatePayload);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.name).toBe('Updated Name');
            expect(response.body.severity).toBe('Critical');
            expect(response.body.code).toBe('T-INC001'); // Unchanged
        });

        it('should update parent (reparenting)', async () => {
            // Arrange
            const parent1 = await createIncidentType({
                code: 'T-INC001',
                name: 'Parent 1',
                description: 'First parent',
                severity: 'Minor'
            });

            const parent2 = await createIncidentType({
                code: 'T-INC002',
                name: 'Parent 2',
                description: 'Second parent',
                severity: 'Minor'
            });

            const child = await createIncidentType({
                code: 'T-INC003',
                name: 'Child',
                description: 'Child type',
                severity: 'Minor',
                parentId: parent1.id
            });

            // Act
            const response = await request(app)
                .put(`/api/incident-types/${child.id}`)
                .send({ parentId: parent2.id });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.parentId).toBe(parent2.id);
        });

        it('should remove parent (move to root)', async () => {
            // Arrange
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Parent',
                description: 'Parent type',
                severity: 'Minor'
            });

            const child = await createIncidentType({
                code: 'T-INC002',
                name: 'Child',
                description: 'Child type',
                severity: 'Minor',
                parentId: parent.id
            });

            // Act
            const response = await request(app)
                .put(`/api/incident-types/${child.id}`)
                .send({ parentId: null });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.parentId).toBeUndefined();
        });

        it('should return 404 for non-existent incident type', async () => {
            // Act
            const response = await request(app)
                .put('/api/incident-types/non-existent-id')
                .send({ name: 'Updated Name' });

            // Assert
            expect(response.status).toBe(404);
            expect(response.body.error).toBe('Incident type not found');
        });

        it('should return 400 for circular reference', async () => {
            // Arrange - Create A -> B
            const typeA = await createIncidentType({
                code: 'T-INC001',
                name: 'Type A',
                description: 'Type A',
                severity: 'Minor'
            });

            const typeB = await createIncidentType({
                code: 'T-INC002',
                name: 'Type B',
                description: 'Type B',
                severity: 'Minor',
                parentId: typeA.id
            });

            // Act - Try to make A a child of B (creates circle)
            const response = await request(app)
                .put(`/api/incident-types/${typeA.id}`)
                .send({ parentId: typeB.id });

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Circular reference');
        });

        it('should deactivate incident type', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            // Act
            const response = await request(app)
                .put(`/api/incident-types/${created.id}`)
                .send({ isActive: false });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
        });
    });

    describe('GET /api/incident-types - Query Incident Types', () => {
        beforeEach(async () => {
            // Create test hierarchy
            const env = await createIncidentType({
                code: 'T-INC001',
                name: 'Environmental Conditions',
                description: 'Weather related incidents',
                severity: 'Minor'
            });

            await createIncidentType({
                code: 'T-INC002',
                name: 'Fog',
                description: 'Heavy fog',
                severity: 'Major',
                parentId: env.id
            });

            await createIncidentType({
                code: 'T-INC003',
                name: 'Strong Winds',
                description: 'High wind speeds',
                severity: 'Major',
                parentId: env.id
            });

            const operational = await createIncidentType({
                code: 'T-INC004',
                name: 'Operational Failures',
                description: 'Equipment malfunctions',
                severity: 'Critical'
            });

            await createIncidentType({
                code: 'T-INC005',
                name: 'Crane Malfunction',
                description: 'Crane failures',
                severity: 'Critical',
                parentId: operational.id
            });

            await createIncidentType({
                code: 'T-INC006',
                name: 'Power Outage',
                description: 'Electrical power failures',
                severity: 'Critical',
                parentId: operational.id
            });
        });

        it('should return all root types (no parent)', async () => {
            // Act
            const response = await request(app)
                .get('/api/incident-types?parentId=null');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            expect(response.body.map((r: any) => r.code).sort()).toEqual(['T-INC001', 'T-INC004']);
        });

        it('should filter by parent ID', async () => {
            // Arrange
            const parent = await IncidentTypeModel.findOne({ code: 'T-INC001' });

            // Act
            const response = await request(app)
                .get(`/api/incident-types?parentId=${parent!.id}`);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            expect(response.body.map((r: any) => r.name).sort()).toEqual(['Fog', 'Strong Winds']);
        });

        it('should filter by severity', async () => {
            // Act
            const response = await request(app)
                .get('/api/incident-types?severity=Critical');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(3);
            expect(response.body.every((r: any) => r.severity === 'Critical')).toBe(true);
        });

        it('should search by text (name, description, code)', async () => {
            // Act
            const response = await request(app)
                .get('/api/incident-types?search=Crane');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(1);
            expect(response.body[0].name).toBe('Crane Malfunction');
        });

        it('should filter by isActive', async () => {
            // Arrange - Deactivate one type
            const fog = await IncidentTypeModel.findOne({ code: 'T-INC002' });
            fog!.isActive = false;
            await fog!.save();

            // Act
            const response = await request(app)
                .get('/api/incident-types?isActive=true');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(5);
            expect(response.body.every((r: any) => r.isActive)).toBe(true);
        });

        it('should combine multiple filters', async () => {
            // Arrange
            const parent = await IncidentTypeModel.findOne({ code: 'T-INC001' });

            // Act
            const response = await request(app)
                .get(`/api/incident-types?parentId=${parent!.id}&severity=Major`);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            expect(response.body.every((r: any) => r.severity === 'Major')).toBe(true);
        });
    });

    describe('GET /api/incident-types/:id - Get by ID', () => {
        it('should return incident type by ID', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Equipment malfunctions',
                severity: 'Critical'
            });

            // Act
            const response = await request(app)
                .get(`/api/incident-types/${created.id}`);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.id).toBe(created.id);
            expect(response.body.name).toBe('Equipment Failure');
        });

        it('should return 404 for non-existent ID', async () => {
            // Act
            const response = await request(app)
                .get('/api/incident-types/non-existent-id');

            // Assert
            expect(response.status).toBe(404);
            expect(response.body.error).toBe('Incident type not found');
        });
    });

    describe('GET /api/incident-types/code/:code - Get by Code', () => {
        it('should return incident type by code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Fog',
                description: 'Heavy fog',
                severity: 'Major'
            });

            // Act
            const response = await request(app)
                .get('/api/incident-types/code/T-INC001');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.code).toBe('T-INC001');
            expect(response.body.name).toBe('Fog');
        });

        it('should return 404 for non-existent code', async () => {
            // Act
            const response = await request(app)
                .get('/api/incident-types/code/T-INC999');

            // Assert
            expect(response.status).toBe(404);
        });
    });

    describe('DELETE /api/incident-types/:id - Delete Incident Type', () => {
        it('should delete incident type and return 204', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            // Act
            const response = await request(app)
                .delete(`/api/incident-types/${created.id}`);

            // Assert
            expect(response.status).toBe(204);

            // Verify deletion
            const getResponse = await request(app)
                .get(`/api/incident-types/${created.id}`);
            expect(getResponse.status).toBe(404);
        });

        it('should return 404 for non-existent ID', async () => {
            // Act
            const response = await request(app)
                .delete('/api/incident-types/non-existent-id');

            // Assert
            expect(response.status).toBe(404);
        });

        it('should return 400 when deleting type with children', async () => {
            // Arrange
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Parent',
                description: 'Parent type',
                severity: 'Minor'
            });

            await createIncidentType({
                code: 'T-INC002',
                name: 'Child',
                description: 'Child type',
                severity: 'Minor',
                parentId: parent.id
            });

            // Act
            const response = await request(app)
                .delete(`/api/incident-types/${parent.id}`);

            // Assert
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Cannot delete');
        });
    });

    describe('GET /api/incident-types/next-code - Get Next Available Code', () => {
        it('should return T-INC001 when no types exist', async () => {
            // Act
            const response = await request(app)
                .get('/api/incident-types/next-code');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.code).toBe('T-INC001');
        });

        it('should return next sequential code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC003',
                name: 'Type 3',
                description: 'Description',
                severity: 'Minor'
            });

            // Act
            const response = await request(app)
                .get('/api/incident-types/next-code');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.code).toBe('T-INC004');
        });
    });

    describe('GET /api/incident-types/:id/children - Get Children', () => {
        it('should return all children of a parent', async () => {
            // Arrange
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Parent',
                description: 'Parent type',
                severity: 'Minor'
            });

            await createIncidentType({
                code: 'T-INC002',
                name: 'Child 1',
                description: 'First child',
                severity: 'Minor',
                parentId: parent.id
            });

            await createIncidentType({
                code: 'T-INC003',
                name: 'Child 2',
                description: 'Second child',
                severity: 'Minor',
                parentId: parent.id
            });

            // Act
            const response = await request(app)
                .get(`/api/incident-types/${parent.id}/children`);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            expect(response.body.map((r: any) => r.name).sort()).toEqual(['Child 1', 'Child 2']);
        });

        it('should return empty array for type without children', async () => {
            // Arrange
            const type = await createIncidentType({
                code: 'T-INC001',
                name: 'Type',
                description: 'Type without children',
                severity: 'Minor'
            });

            // Act
            const response = await request(app)
                .get(`/api/incident-types/${type.id}/children`);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        });
    });

    describe('GET /api/incident-types/hierarchy - Get Complete Hierarchy', () => {
        it('should return complete hierarchy structure', async () => {
            // Arrange
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Parent',
                description: 'Parent type',
                severity: 'Minor'
            });

            await createIncidentType({
                code: 'T-INC002',
                name: 'Child',
                description: 'Child type',
                severity: 'Minor',
                parentId: parent.id
            });

            // Act
            const response = await request(app)
                .get('/api/incident-types/hierarchy');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            
            const parentInResponse = response.body.find((r: any) => r.code === 'T-INC001');
            const childInResponse = response.body.find((r: any) => r.code === 'T-INC002');
            
            expect(parentInResponse).toBeDefined();
            expect(childInResponse).toBeDefined();
            expect(childInResponse.parentId).toBe(parentInResponse.id);
        });
    });

    describe('Complex E2E Scenarios', () => {
        it('should handle complete CRUD lifecycle via HTTP', async () => {
            // Create
            const createResponse = await request(app)
                .post('/api/incident-types')
                .send({
                    code: 'T-INC001',
                    name: 'Security Alert',
                    description: 'Security incidents',
                    severity: 'Critical'
                });
            expect(createResponse.status).toBe(201);
            const id = createResponse.body.id;

            // Read
            const getResponse = await request(app)
                .get(`/api/incident-types/${id}`);
            expect(getResponse.status).toBe(200);
            expect(getResponse.body.name).toBe('Security Alert');

            // Update
            const updateResponse = await request(app)
                .put(`/api/incident-types/${id}`)
                .send({ severity: 'Minor' });
            expect(updateResponse.status).toBe(200);
            expect(updateResponse.body.severity).toBe('Minor');

            // Delete
            const deleteResponse = await request(app)
                .delete(`/api/incident-types/${id}`);
            expect(deleteResponse.status).toBe(204);

            // Verify deletion
            const notFoundResponse = await request(app)
                .get(`/api/incident-types/${id}`);
            expect(notFoundResponse.status).toBe(404);
        });

        it('should manage multi-level hierarchy via HTTP', async () => {
            // Create level 1
            const level1Response = await request(app)
                .post('/api/incident-types')
                .send({
                    code: 'T-INC001',
                    name: 'Root Category',
                    description: 'Top level',
                    severity: 'Minor'
                });
            const level1Id = level1Response.body.id;

            // Create level 2
            const level2Response = await request(app)
                .post('/api/incident-types')
                .send({
                    code: 'T-INC002',
                    name: 'Sub Category',
                    description: 'Second level',
                    severity: 'Minor',
                    parentId: level1Id
                });
            const level2Id = level2Response.body.id;

            // Create level 3
            const level3Response = await request(app)
                .post('/api/incident-types')
                .send({
                    code: 'T-INC003',
                    name: 'Specific Type',
                    description: 'Third level',
                    severity: 'Major',
                    parentId: level2Id
                });

            expect(level3Response.status).toBe(201);
            expect(level3Response.body.parentId).toBe(level2Id);

            // Verify hierarchy
            const childrenResponse = await request(app)
                .get(`/api/incident-types/${level2Id}/children`);
            expect(childrenResponse.body).toHaveLength(1);
            expect(childrenResponse.body[0].name).toBe('Specific Type');
        });
    });
});

