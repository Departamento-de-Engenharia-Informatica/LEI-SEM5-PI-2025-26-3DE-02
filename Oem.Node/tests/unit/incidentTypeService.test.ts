/**
 * Testes Funcionais de Caixa Opaca - Nível 1: SUT = Classe (Service)
 * 
 * Estes testes tratam o IncidentTypeService como uma caixa preta,
 * testando apenas suas interfaces públicas sem conhecimento da implementação interna.
 * 
 * SUT: incidentTypeService
 * Foco: Lógica de negócio, validações, criação/atualização de tipos de incidente
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
    createIncidentType,
    updateIncidentType,
    getIncidentType,
    getIncidentTypeByCode,
    queryIncidentTypes,
    deleteIncidentType,
    getNextCode,
    getChildren,
    type CreateIncidentTypeRequest,
    type UpdateIncidentTypeRequest
} from '@/services/incidentTypeService';
import { IncidentTypeModel } from '@/models/IncidentType';

describe('IncidentTypeService - Black Box Unit Tests (SUT = Service Class)', () => {
    beforeEach(async () => {
        // Clear database before each test
        await IncidentTypeModel.deleteMany({});
    });

    describe('createIncidentType', () => {

        it('should create incident type with parent (hierarchical structure)', async () => {
            // Arrange - Create parent first
            const parent = await createIncidentType({
                code: 'T-INC001',
                name: 'Environmental Conditions',
                description: 'Weather and environmental factors',
                severity: 'Minor'
            });

            const childPayload: CreateIncidentTypeRequest = {
                code: 'T-INC002',
                name: 'Fog',
                description: 'Heavy fog affecting visibility',
                severity: 'Major',
                parentId: parent.id
            };

            // Act
            const result = await createIncidentType(childPayload);

            // Assert
            expect(result.parentId).toBe(parent.id);
            expect(result.name).toBe('Fog');
        });

        it('should reject duplicate code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Type 1',
                description: 'Description 1',
                severity: 'Minor'
            });

            const duplicatePayload: CreateIncidentTypeRequest = {
                code: 'T-INC001',
                name: 'Type 2',
                description: 'Description 2',
                severity: 'Major'
            };

            // Act & Assert
            await expect(createIncidentType(duplicatePayload))
                .rejects.toThrow("already exists");
        });

        it('should reject duplicate name', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Description 1',
                severity: 'Minor'
            });

            const duplicatePayload: CreateIncidentTypeRequest = {
                code: 'T-INC002',
                name: 'Equipment Failure',
                description: 'Description 2',
                severity: 'Major'
            };

            // Act & Assert
            await expect(createIncidentType(duplicatePayload))
                .rejects.toThrow("already exists");
        });

        it('should reject invalid code format', async () => {
            // Arrange
            const invalidPayload: CreateIncidentTypeRequest = {
                code: 'INVALID-CODE',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            };

            // Act & Assert
            await expect(createIncidentType(invalidPayload))
                .rejects.toThrow('must follow the pattern');
        });

        it('should reject empty description', async () => {
            // Arrange
            const payload: CreateIncidentTypeRequest = {
                code: 'T-INC001',
                name: 'Type Name',
                description: '   ',
                severity: 'Minor'
            };

            // Act & Assert
            await expect(createIncidentType(payload))
                .rejects.toThrow('Description is required');
        });

        it('should reject non-existent parent', async () => {
            // Arrange
            const payload: CreateIncidentTypeRequest = {
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor',
                parentId: 'non-existent-id'
            };

            // Act & Assert
            await expect(createIncidentType(payload))
                .rejects.toThrow('Parent incident type not found');
        });


        it('should trim whitespace from name and description', async () => {
            // Arrange
            const payload: CreateIncidentTypeRequest = {
                code: 'T-INC001',
                name: '  Equipment Failure  ',
                description: '  Detailed description  ',
                severity: 'Minor'
            };

            // Act
            const result = await createIncidentType(payload);

            // Assert
            expect(result.name).toBe('Equipment Failure');
            expect(result.description).toBe('Detailed description');
        });
    });

    describe('updateIncidentType', () => {
        it('should update name and description', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Original Name',
                description: 'Original Description',
                severity: 'Minor'
            });

            const updatePayload: UpdateIncidentTypeRequest = {
                name: 'Updated Name',
                description: 'Updated Description'
            };

            // Act
            const result = await updateIncidentType(created.id, updatePayload);

            // Assert
            expect(result).toBeDefined();
            expect(result!.name).toBe('Updated Name');
            expect(result!.description).toBe('Updated Description');
            expect(result!.code).toBe('T-INC001'); // Code should not change
        });

        it('should update severity level', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            // Act
            const result = await updateIncidentType(created.id, { severity: 'Critical' });

            // Assert
            expect(result!.severity).toBe('Critical');
        });

        it('should update parent (reparenting in hierarchy)', async () => {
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
            const result = await updateIncidentType(child.id, { parentId: parent2.id });

            // Assert
            expect(result!.parentId).toBe(parent2.id);
        });

        it('should remove parent (move to root level)', async () => {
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
            const result = await updateIncidentType(child.id, { parentId: null });

            // Assert
            expect(result!.parentId).toBeUndefined();
        });

        it('should prevent circular reference in hierarchy', async () => {
            // Arrange - Create A -> B -> C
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

            const typeC = await createIncidentType({
                code: 'T-INC003',
                name: 'Type C',
                description: 'Type C',
                severity: 'Minor',
                parentId: typeB.id
            });

            // Act & Assert - Try to make A a child of C (would create circle)
            await expect(updateIncidentType(typeA.id, { parentId: typeC.id }))
                .rejects.toThrow('Circular reference');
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
            const result = await updateIncidentType(created.id, { isActive: false });

            // Assert
            expect(result!.isActive).toBe(false);
        });

        it('should return null for non-existent incident type', async () => {
            // Act
            const result = await updateIncidentType('non-existent-id', { name: 'New Name' });

            // Assert
            expect(result).toBeNull();
        });

        it('should reject duplicate name when updating', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Name 1',
                description: 'Description 1',
                severity: 'Minor'
            });

            const type2 = await createIncidentType({
                code: 'T-INC002',
                name: 'Name 2',
                description: 'Description 2',
                severity: 'Minor'
            });

            // Act & Assert
            await expect(updateIncidentType(type2.id, { name: 'Name 1' }))
                .rejects.toThrow('already exists');
        });
    });

    describe('queryIncidentTypes', () => {
        beforeEach(async () => {
            // Create test hierarchy:
            // Environmental Conditions (T-INC001)
            //   ├── Fog (T-INC002)
            //   └── Strong Winds (T-INC003)
            // Equipment Failure (T-INC004)
            //   └── Crane Malfunction (T-INC005)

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

            const equipment = await createIncidentType({
                code: 'T-INC004',
                name: 'Equipment Failure',
                description: 'Equipment malfunctions',
                severity: 'Critical'
            });

            await createIncidentType({
                code: 'T-INC005',
                name: 'Crane Malfunction',
                description: 'Crane failures',
                severity: 'Critical',
                parentId: equipment.id
            });
        });

        it('should return all root types (no parent)', async () => {
            // Act
            const results = await queryIncidentTypes({ parentId: null });

            // Assert
            expect(results).toHaveLength(2);
            expect(results.map(r => r.code).sort()).toEqual(['T-INC001', 'T-INC004']);
        });

        it('should filter by parent ID (get children)', async () => {
            // Arrange
            const parent = await getIncidentTypeByCode('T-INC001');

            // Act
            const results = await queryIncidentTypes({ parentId: parent!.id });

            // Assert
            expect(results).toHaveLength(2);
            expect(results.map(r => r.code).sort()).toEqual(['T-INC002', 'T-INC003']);
        });

        it('should filter by severity', async () => {
            // Act
            const results = await queryIncidentTypes({ severity: 'Critical' });

            // Assert
            expect(results).toHaveLength(2);
            expect(results.every(r => r.severity === 'Critical')).toBe(true);
        });

        it('should search by name', async () => {
            // Act
            const results = await queryIncidentTypes({ search: 'Fog' });

            // Assert
            expect(results).toHaveLength(1);
            expect(results[0].code).toBe('T-INC002');
        });

        it('should search by description', async () => {
            // Act
            const results = await queryIncidentTypes({ search: 'crane' });

            // Assert
            expect(results).toHaveLength(1);
            expect(results[0].code).toBe('T-INC005');
        });

        it('should search case-insensitively', async () => {
            // Act
            const results = await queryIncidentTypes({ search: 'EQUIPMENT' });

            // Assert
            expect(results.length).toBeGreaterThanOrEqual(1);
            expect(results.some(r => r.name.includes('Equipment'))).toBe(true);
        });

        it('should combine multiple filters', async () => {
            // Arrange
            const parent = await getIncidentTypeByCode('T-INC001');

            // Act
            const results = await queryIncidentTypes({
                parentId: parent!.id,
                severity: 'Major'
            });

            // Assert
            expect(results).toHaveLength(2);
            expect(results.every(r => r.severity === 'Major')).toBe(true);
            expect(results.every(r => r.parentId === parent!.id)).toBe(true);
        });
    });

    describe('deleteIncidentType', () => {
        it('should delete incident type without children', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            // Act
            const result = await deleteIncidentType(created.id);

            // Assert
            expect(result).toBe(true);

            const deleted = await getIncidentType(created.id);
            expect(deleted).toBeNull();
        });

        it('should prevent deletion of type with children', async () => {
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

            // Act & Assert
            await expect(deleteIncidentType(parent.id))
                .rejects.toThrow('Cannot delete incident type with children');
        });

        it('should return false for non-existent incident type', async () => {
            // Act
            const result = await deleteIncidentType('non-existent-id');

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getNextCode', () => {
        it('should return T-INC001 when no types exist', async () => {
            // Act
            const code = await getNextCode();

            // Assert
            expect(code).toBe('T-INC001');
        });

        it('should increment from last code', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Type 1',
                description: 'Description 1',
                severity: 'Minor'
            });

            await createIncidentType({
                code: 'T-INC002',
                name: 'Type 2',
                description: 'Description 2',
                severity: 'Minor'
            });

            // Act
            const code = await getNextCode();

            // Assert
            expect(code).toBe('T-INC003');
        });

        it('should pad numbers with zeros', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC099',
                name: 'Type 99',
                description: 'Description 99',
                severity: 'Minor'
            });

            // Act
            const code = await getNextCode();

            // Assert
            expect(code).toBe('T-INC100');
        });
    });

    describe('getChildren', () => {
        it('should return all direct children of a parent', async () => {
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
            const children = await getChildren(parent.id);

            // Assert
            expect(children).toHaveLength(2);
            expect(children.map(c => c.code).sort()).toEqual(['T-INC002', 'T-INC003']);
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
            const children = await getChildren(type.id);

            // Assert
            expect(children).toHaveLength(0);
        });
    });
});

