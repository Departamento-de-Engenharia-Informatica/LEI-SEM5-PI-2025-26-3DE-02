/**
 * Testes Funcionais de Caixa Opaca - Nível 2: SUT = Agregado (Service + Model)
 * 
 * Estes testes verificam a integração entre o Service e o Model (persistência),
 * garantindo que os dados sejam corretamente armazenados e recuperados do banco de dados.
 * 
 * SUT: incidentTypeService + IncidentTypeModel + MongoDB
 * Foco: Integração entre camadas de serviço e persistência, validações de banco
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
    createIncidentType,
    updateIncidentType,
    getIncidentType,
    getIncidentTypeByCode,
    queryIncidentTypes,
    deleteIncidentType,
    getAllIncidentTypes,
    getHierarchy,
    type CreateIncidentTypeRequest
} from '@/services/incidentTypeService';
import { IncidentTypeModel } from '@/models/IncidentType';

describe('IncidentType Aggregate - Black Box Integration Tests (SUT = Service + Model)', () => {
    beforeEach(async () => {
        // Clear database
        await IncidentTypeModel.deleteMany({});
    });

    describe('Data Persistence and Retrieval', () => {
        it('should persist incident type to database and retrieve by ID', async () => {
            // Arrange
            const payload: CreateIncidentTypeRequest = {
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Equipment malfunctions and breakdowns',
                severity: 'Critical'
            };

            // Act
            const created = await createIncidentType(payload);
            const retrieved = await getIncidentType(created.id);

            // Assert
            expect(retrieved).toBeDefined();
            expect(retrieved!.id).toBe(created.id);
            expect(retrieved!.code).toBe('T-INC001');
            expect(retrieved!.name).toBe('Equipment Failure');
            expect(retrieved!.severity).toBe('Critical');
        });

        it('should persist and retrieve by code', async () => {
            // Arrange
            const payload: CreateIncidentTypeRequest = {
                code: 'T-INC001',
                name: 'Fog',
                description: 'Heavy fog conditions',
                severity: 'Major'
            };

            // Act
            await createIncidentType(payload);
            const retrieved = await getIncidentTypeByCode('T-INC001');

            // Assert
            expect(retrieved).toBeDefined();
            expect(retrieved!.name).toBe('Fog');
            expect(retrieved!.severity).toBe('Major');
        });


        it('should persist timestamps correctly', async () => {
            // Arrange
            const beforeCreate = new Date();
            
            // Act
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Type Name',
                description: 'Description',
                severity: 'Minor'
            });

            const afterCreate = new Date();

            // Assert
            expect(created.createdAt).toBeInstanceOf(Date);
            expect(created.updatedAt).toBeInstanceOf(Date);
            expect(created.createdAt.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime());
            expect(created.createdAt.getTime()).toBeLessThanOrEqual(afterCreate.getTime());
        });

        it('should update timestamps on modification', async () => {
            // Arrange
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Original Name',
                description: 'Original Description',
                severity: 'Minor'
            });

            // Wait a bit to ensure different timestamp
            await new Promise(resolve => setTimeout(resolve, 10));

            // Act
            const updated = await updateIncidentType(created.id, {
                name: 'Updated Name'
            });

            // Assert
            expect(updated!.updatedAt.getTime()).toBeGreaterThan(created.updatedAt.getTime());
            expect(updated!.createdAt.getTime()).toBe(created.createdAt.getTime());
        });
    });

    describe('Hierarchical Structure Persistence', () => {


        it('should persist hierarchy changes when reparenting', async () => {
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

            // Act - Reparent
            await updateIncidentType(child.id, { parentId: parent2.id });

            // Assert
            const retrievedChild = await getIncidentType(child.id);
            expect(retrievedChild!.parentId).toBe(parent2.id);
        });
    });

    describe('Query and Filtering with Persistence', () => {
        beforeEach(async () => {
            // Create comprehensive test data
            const env = await createIncidentType({
                code: 'T-INC001',
                name: 'Environmental Conditions',
                description: 'Weather and environmental factors',
                severity: 'Minor'
            });

            await createIncidentType({
                code: 'T-INC002',
                name: 'Fog',
                description: 'Heavy fog affecting visibility',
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
                description: 'Equipment and operational issues',
                severity: 'Critical'
            });

            await createIncidentType({
                code: 'T-INC005',
                name: 'Crane Malfunction',
                description: 'Crane equipment failures',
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

            // Deactivated type
            await createIncidentType({
                code: 'T-INC007',
                name: 'Deprecated Type',
                description: 'No longer used',
                severity: 'Minor'
            });
            const deprecated = await getIncidentTypeByCode('T-INC007');
            await updateIncidentType(deprecated!.id, { isActive: false });
        });

        it('should query all active types by default', async () => {
            // Act
            const results = await queryIncidentTypes({ isActive: true });

            // Assert
            expect(results.length).toBe(6);
            expect(results.every(r => r.isActive)).toBe(true);
        });

        it('should filter by root types (no parent)', async () => {
            // Act
            const results = await queryIncidentTypes({ parentId: null });

            // Assert
            expect(results.length).toBe(3); // Environmental, Operational, Deprecated
            expect(results.every(r => !r.parentId)).toBe(true);
        });

        it('should filter by specific parent', async () => {
            // Arrange
            const parent = await getIncidentTypeByCode('T-INC001');

            // Act
            const results = await queryIncidentTypes({ parentId: parent!.id });

            // Assert
            expect(results.length).toBe(2);
            expect(results.map(r => r.name).sort()).toEqual(['Fog', 'Strong Winds']);
        });

        it('should filter by severity across hierarchy', async () => {
            // Act
            const results = await queryIncidentTypes({ severity: 'Critical' });

            // Assert
            expect(results.length).toBe(3); // Operational Failures, Crane, Power Outage
            expect(results.every(r => r.severity === 'Critical')).toBe(true);
        });

        it('should perform text search across multiple fields', async () => {
            // Act
            const byName = await queryIncidentTypes({ search: 'Crane' });
            const byDescription = await queryIncidentTypes({ search: 'visibility' });
            const byCode = await queryIncidentTypes({ search: 'T-INC005' });

            // Assert
            expect(byName.length).toBe(1);
            expect(byName[0].name).toBe('Crane Malfunction');

            expect(byDescription.length).toBe(1);
            expect(byDescription[0].name).toBe('Fog');

            expect(byCode.length).toBe(1);
            expect(byCode[0].code).toBe('T-INC005');
        });

        it('should combine multiple filters', async () => {
            // Arrange
            const parent = await getIncidentTypeByCode('T-INC004');

            // Act
            const results = await queryIncidentTypes({
                parentId: parent!.id,
                severity: 'Critical',
                isActive: true
            });

            // Assert
            expect(results.length).toBe(2);
            expect(results.every(r => r.severity === 'Critical')).toBe(true);
            expect(results.every(r => r.parentId === parent!.id)).toBe(true);
            expect(results.every(r => r.isActive)).toBe(true);
        });

        it('should return complete hierarchy with getHierarchy', async () => {
            // Act
            const hierarchy = await getHierarchy();

            // Assert
            expect(hierarchy.length).toBeGreaterThanOrEqual(6);
            
            // Verify parent-child relationships are present
            const envType = hierarchy.find(h => h.code === 'T-INC001');
            const fogType = hierarchy.find(h => h.code === 'T-INC002');
            
            expect(envType).toBeDefined();
            expect(fogType).toBeDefined();
            expect(fogType!.parentId).toBe(envType!.id);
        });
    });

    describe('Data Integrity and Constraints', () => {
        it('should enforce unique code constraint at database level', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Type 1',
                description: 'Description 1',
                severity: 'Minor'
            });

            // Act & Assert
            await expect(createIncidentType({
                code: 'T-INC001',
                name: 'Type 2',
                description: 'Description 2',
                severity: 'Major'
            })).rejects.toThrow();
        });

        it('should enforce unique name constraint', async () => {
            // Arrange
            await createIncidentType({
                code: 'T-INC001',
                name: 'Equipment Failure',
                description: 'Description 1',
                severity: 'Minor'
            });

            // Act & Assert
            await expect(createIncidentType({
                code: 'T-INC002',
                name: 'Equipment Failure',
                description: 'Description 2',
                severity: 'Major'
            })).rejects.toThrow();
        });

        it('should maintain referential integrity when deleting', async () => {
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

            // Act & Assert - Should not delete parent with children
            await expect(deleteIncidentType(parent.id))
                .rejects.toThrow('Cannot delete incident type with children');

            // Verify parent still exists
            const stillExists = await getIncidentType(parent.id);
            expect(stillExists).toBeDefined();
        });

        it('should handle deletion cascade-like behavior manually', async () => {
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

            // Act - Delete child first, then parent
            await deleteIncidentType(child.id);
            await deleteIncidentType(parent.id);

            // Assert
            const parentExists = await getIncidentType(parent.id);
            const childExists = await getIncidentType(child.id);

            expect(parentExists).toBeNull();
            expect(childExists).toBeNull();
        });
    });

    describe('Complex Scenarios', () => {
        it('should handle complete CRUD lifecycle', async () => {
            // Create
            const created = await createIncidentType({
                code: 'T-INC001',
                name: 'Security Alert',
                description: 'Security incidents',
                severity: 'Critical'
            });

            expect(created.id).toBeDefined();

            // Read
            const read = await getIncidentType(created.id);
            expect(read).toBeDefined();
            expect(read!.name).toBe('Security Alert');

            // Update
            const updated = await updateIncidentType(created.id, {
                severity: 'Minor',
                description: 'Updated description'
            });
            expect(updated!.severity).toBe('Minor');
            expect(updated!.description).toBe('Updated description');

            // Delete
            const deleted = await deleteIncidentType(created.id);
            expect(deleted).toBe(true);

            // Verify deletion
            const notFound = await getIncidentType(created.id);
            expect(notFound).toBeNull();
        });

        it('should manage complex hierarchy with multiple branches', async () => {
            // Create hierarchy:
            // Root
            //   ├── Branch A
            //   │   ├── Leaf A1
            //   │   └── Leaf A2
            //   └── Branch B
            //       └── Leaf B1

            const root = await createIncidentType({
                code: 'T-INC001',
                name: 'Root',
                description: 'Root category',
                severity: 'Minor'
            });

            const branchA = await createIncidentType({
                code: 'T-INC002',
                name: 'Branch A',
                description: 'Branch A',
                severity: 'Minor',
                parentId: root.id
            });

            const leafA1 = await createIncidentType({
                code: 'T-INC003',
                name: 'Leaf A1',
                description: 'Leaf A1',
                severity: 'Major',
                parentId: branchA.id
            });

            const leafA2 = await createIncidentType({
                code: 'T-INC004',
                name: 'Leaf A2',
                description: 'Leaf A2',
                severity: 'Major',
                parentId: branchA.id
            });

            const branchB = await createIncidentType({
                code: 'T-INC005',
                name: 'Branch B',
                description: 'Branch B',
                severity: 'Minor',
                parentId: root.id
            });

            const leafB1 = await createIncidentType({
                code: 'T-INC006',
                name: 'Leaf B1',
                description: 'Leaf B1',
                severity: 'Critical',
                parentId: branchB.id
            });

            // Verify structure
            const rootChildren = await queryIncidentTypes({ parentId: root.id });
            expect(rootChildren.length).toBe(2);

            const branchAChildren = await queryIncidentTypes({ parentId: branchA.id });
            expect(branchAChildren.length).toBe(2);

            const branchBChildren = await queryIncidentTypes({ parentId: branchB.id });
            expect(branchBChildren.length).toBe(1);

            const allTypes = await getAllIncidentTypes();
            expect(allTypes.length).toBe(6);
        });
    });
});

