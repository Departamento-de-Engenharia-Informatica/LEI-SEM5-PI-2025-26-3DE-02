/**
 * Testes Funcionais de Caixa Opaca - Nível 3: SUT = Aplicação (Controller + Service + Model)
 * 
 * Estes testes verificam o fluxo completo através das camadas da aplicação,
 * desde a entrada no controller até a persistência, mas sem HTTP (chamadas diretas).
 * 
 * SUT: incidentTypeController + incidentTypeService + IncidentTypeModel
 * Foco: Fluxo de dados através das camadas, validações de entrada, tratamento de erros
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import * as controller from '@/controllers/incidentTypeController';
import { IncidentTypeModel } from '@/models/IncidentType';
import { createIncidentType } from '@/services/incidentTypeService';

// Helper to create mock Express req/res
function createMockRequest(body: any = {}, params: any = {}, query: any = {}): Request {
    return {
        body,
        params,
        query
    } as Request;
}

function createMockResponse(): Response {
    const res: any = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis()
    };
    return res as Response;
}

describe('IncidentType Application - Black Box Tests (SUT = Controller + Service + Model)', () => {
    beforeEach(async () => {
        // Clear database
        await IncidentTypeModel.deleteMany({});
    });

    describe('createIncidentType endpoint', () => {
        it('should create incident type and return 201 with created object', async () => {
            // Arrange
            const req = createMockRequest({
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Equipment malfunctions',
                severity: 'Critical'
            });
            const res = createMockResponse();

            // Act
            await controller.createIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.id).toBeDefined();
            expect(response.code).toBe('T-INC001');
            expect(response.name).toBe('Equipment Failure');
        });

        it('should return 400 for invalid code format', async () => {
            // Arrange
            const req = createMockRequest({
                code: 'INVALID',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });
            const res = createMockResponse();

            // Act
            await controller.createIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('must follow the pattern')
                })
            );
        });

        it('should return 400 for duplicate code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Type 1',
                description: 'Description 1',
                severity: 'Minor'
            });

            const req = createMockRequest({
                code: 'T-INC001',
                name: 'Type 2',
                description: 'Description 2',
                severity: 'Major'
            });
            const res = createMockResponse();

            // Act
            await controller.createIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('already exists')
                })
            );
        });

        it('should return 400 for missing required fields', async () => {
            // Arrange
            const req = createMockRequest({
                code: 'T-INC001',
                name: 'Type Name',
                description: '',
                severity: 'Minor'
            });
            const res = createMockResponse();

            // Act
            await controller.createIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('required')
                })
            );
        });

        it('should create child incident type with parent reference', async () => {
            // Arrange
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Parent',
                description: 'Parent type',
                severity: 'Minor'
            });

            const req = createMockRequest({
                code: 'T-INC002',
                name: 'Child',
                description: 'Child type',
                severity: 'Major',
                parentId: parent.id
            });
            const res = createMockResponse();

            // Act
            await controller.createIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(201);
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.parentId).toBe(parent.id);
        });

        it('should return 400 for non-existent parent', async () => {
            // Arrange
            const req = createMockRequest({
                code: 'T-INC001',
                name: 'Child',
                description: 'Child type',
                severity: 'Major',
                parentId: 'non-existent-id'
            });
            const res = createMockResponse();

            // Act
            await controller.createIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('not found')
                })
            );
        });
    });

    describe('updateIncidentType endpoint', () => {
        it('should update incident type and return updated object', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Original Name',
                description: 'Original Description',
                severity: 'Minor'
            });

            const req = createMockRequest(
                { name: 'Updated Name', severity: 'Critical' },
                { id: created.id }
            );
            const res = createMockResponse();

            // Act
            await controller.updateIncidentType(req, res);

            // Assert
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.name).toBe('Updated Name');
            expect(response.severity).toBe('Critical');
            expect(response.code).toBe('T-INC001'); // Code unchanged
        });

        it('should return 404 for non-existent incident type', async () => {
            // Arrange
            const req = createMockRequest(
                { name: 'Updated Name' },
                { id: 'non-existent-id' }
            );
            const res = createMockResponse();

            // Act
            await controller.updateIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: 'Incident type not found'
                })
            );
        });

        it('should return 400 for circular reference', async () => {
            // Arrange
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

            const req = createMockRequest(
                { parentId: typeB.id },
                { id: typeA.id }
            );
            const res = createMockResponse();

            // Act
            await controller.updateIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('Circular reference')
                })
            );
        });

        it('should deactivate incident type', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            const req = createMockRequest(
                { isActive: false },
                { id: created.id }
            );
            const res = createMockResponse();

            // Act
            await controller.updateIncidentType(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response.isActive).toBe(false);
        });
    });

    describe('getIncidentTypes endpoint (query)', () => {
        beforeEach(async () => {
            // Create test data
            const env = await createIncidentType({
                code: 'T-INC001',
                name: 'Environmental Conditions',
                description: 'Weather related',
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
                description: 'High winds',
                severity: 'Major',
                parentId: env.id
            });

            const operational = await createIncidentType({
                code: 'T-INC004',
                name: 'Operational Failures',
                description: 'Equipment issues',
                severity: 'Critical'
            });

            await createIncidentType({
                code: 'T-INC005',
                name: 'Crane Malfunction',
                description: 'Crane failures',
                severity: 'Critical',
                parentId: operational.id
            });
        });

        it('should return all root types when querying with parentId=null', async () => {
            // Arrange
            const req = createMockRequest({}, {}, { parentId: 'null' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypes(req, res);

            // Assert
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(2);
            expect(response.every((r: any) => !r.parentId)).toBe(true);
        });

        it('should filter by parentId', async () => {
            // Arrange
            const env = await IncidentTypeModel.findOne({ code: 'T-INC001' });
            
            const req = createMockRequest({}, {}, { parentId: env!.id });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypes(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(2);
            expect(response.map((r: any) => r.name).sort()).toEqual(['Fog', 'Strong Winds']);
        });

        it('should filter by severity', async () => {
            // Arrange
            const req = createMockRequest({}, {}, { severity: 'Critical' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypes(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(2);
            expect(response.every((r: any) => r.severity === 'Critical')).toBe(true);
        });

        it('should search by text', async () => {
            // Arrange
            const req = createMockRequest({}, {}, { search: 'Crane' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypes(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(1);
            expect(response[0].name).toBe('Crane Malfunction');
        });

        it('should filter by isActive flag', async () => {
            // Arrange - Deactivate one type
            const fog = await IncidentTypeModel.findOne({ code: 'T-INC002' });
            fog!.isActive = false;
            await fog!.save();

            const req = createMockRequest({}, {}, { isActive: 'true' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypes(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(4);
            expect(response.every((r: any) => r.isActive)).toBe(true);
        });

        it('should combine multiple filters', async () => {
            // Arrange
            const operational = await IncidentTypeModel.findOne({ code: 'T-INC004' });
            
            const req = createMockRequest({}, {}, {
                parentId: operational!.id,
                severity: 'Critical',
                isActive: 'true'
            });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypes(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(1);
            expect(response[0].name).toBe('Crane Malfunction');
        });
    });

    describe('getIncidentTypeById endpoint', () => {
        it('should return incident type by ID', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Major'
            });

            const req = createMockRequest({}, { id: created.id });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypeById(req, res);

            // Assert
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.id).toBe(created.id);
            expect(response.name).toBe('Type Name');
        });

        it('should return 404 for non-existent ID', async () => {
            // Arrange
            const req = createMockRequest({}, { id: 'non-existent-id' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypeById(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: 'Incident type not found'
                })
            );
        });
    });

    describe('getIncidentTypeByCode endpoint', () => {
        it('should return incident type by code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Major'
            });

            const req = createMockRequest({}, { code: 'T-INC001' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypeByCode(req, res);

            // Assert
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.code).toBe('T-INC001');
            expect(response.name).toBe('Type Name');
        });

        it('should return 404 for non-existent code', async () => {
            // Arrange
            const req = createMockRequest({}, { code: 'T-INC999' });
            const res = createMockResponse();

            // Act
            await controller.getIncidentTypeByCode(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(404);
        });
    });

    describe('deleteIncidentType endpoint', () => {
        it('should delete incident type and return 204', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            const req = createMockRequest({}, { id: created.id });
            const res = createMockResponse();

            // Act
            await controller.deleteIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(204);
            expect(res.send).toHaveBeenCalled();
        });

        it('should return 404 for non-existent ID', async () => {
            // Arrange
            const req = createMockRequest({}, { id: 'non-existent-id' });
            const res = createMockResponse();

            // Act
            await controller.deleteIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return 400 when trying to delete type with children', async () => {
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

            const req = createMockRequest({}, { id: parent.id });
            const res = createMockResponse();

            // Act
            await controller.deleteIncidentType(req, res);

            // Assert
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('Cannot delete')
                })
            );
        });
    });

    describe('getNextCode endpoint', () => {
        it('should return T-INC001 when no types exist', async () => {
            // Arrange
            const req = createMockRequest();
            const res = createMockResponse();

            // Act
            await controller.getNextCode(req, res);

            // Assert
            expect(res.json).toHaveBeenCalledWith({ code: 'T-INC001' });
        });

        it('should return next sequential code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC005',
                name: 'Type 5',
                description: 'Description',
                severity: 'Minor'
            });

            const req = createMockRequest();
            const res = createMockResponse();

            // Act
            await controller.getNextCode(req, res);

            // Assert
            expect(res.json).toHaveBeenCalledWith({ code: 'T-INC006' });
        });
    });

    describe('getChildren endpoint', () => {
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

            const req = createMockRequest({}, { id: parent.id });
            const res = createMockResponse();

            // Act
            await controller.getChildren(req, res);

            // Assert
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(2);
            expect(response.map((r: any) => r.name).sort()).toEqual(['Child 1', 'Child 2']);
        });

        it('should return empty array for type without children', async () => {
            // Arrange
            const type = await createIncidentType({
                code: 'T-INC001',
                name: 'Type',
                description: 'Type without children',
                severity: 'Minor'
            });

            const req = createMockRequest({}, { id: type.id });
            const res = createMockResponse();

            // Act
            await controller.getChildren(req, res);

            // Assert
            const response = (res.json as any).mock.calls[0][0];
            expect(response).toEqual([]);
        });
    });

    describe('getHierarchy endpoint', () => {
        it('should return complete hierarchy of all types', async () => {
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

            const req = createMockRequest();
            const res = createMockResponse();

            // Act
            await controller.getHierarchy(req, res);

            // Assert
            expect(res.json).toHaveBeenCalled();
            
            const response = (res.json as any).mock.calls[0][0];
            expect(response.length).toBe(2);
            expect(response.some((r: any) => r.code === 'T-INC001')).toBe(true);
            expect(response.some((r: any) => r.code === 'T-INC002')).toBe(true);
        });
    });
});

