import { v4 as uuid } from 'uuid';
import {
    IncidentTypeModel,
    type IncidentTypeDoc,
    type IncidentSeverity
} from '../models/IncidentType.js';

export type CreateIncidentTypeRequest = {
    code: string;
    name: string;
    description: string;
    severity: IncidentSeverity;
    parentId?: string;
};

export type UpdateIncidentTypeRequest = {
    name?: string;
    description?: string;
    severity?: IncidentSeverity;
    parentId?: string | null;
    isActive?: boolean;
};

export type IncidentTypeQuery = {
    parentId?: string | null;
    isActive?: boolean;
    search?: string;
    severity?: IncidentSeverity;
};

async function validateCode(code: string, excludeId?: string): Promise<void> {
    const codeRegex = /^T-INC\d{3}$/;
    if (!codeRegex.test(code)) {
        throw new Error('Code must follow the pattern T-INC followed by 3 digits (e.g., T-INC001)');
    }

    const query: any = { code };
    if (excludeId) {
        query.id = { $ne: excludeId };
    }

    const existing = await IncidentTypeModel.findOne(query);
    if (existing) {
        throw new Error(`An incident type with code '${code}' already exists`);
    }
}

async function validateName(name: string, excludeId?: string): Promise<void> {
    if (!name || name.trim().length === 0) {
        throw new Error('Name is required');
    }

    const query: any = { name: name.trim() };
    if (excludeId) {
        query.id = { $ne: excludeId };
    }

    const existing = await IncidentTypeModel.findOne(query);
    if (existing) {
        throw new Error(`An incident type with name '${name}' already exists`);
    }
}

async function validateParent(parentId?: string): Promise<void> {
    if (!parentId) return;

    const parent = await IncidentTypeModel.findOne({ id: parentId });
    if (!parent) {
        throw new Error('Parent incident type not found');
    }
}

async function checkCircularReference(typeId: string, parentId?: string): Promise<void> {
    if (!parentId) return;

    // Check if setting this parent would create a circular reference
    let currentParentId: string | undefined = parentId;
    const visited = new Set<string>([typeId]);

    while (currentParentId) {
        if (visited.has(currentParentId)) {
            throw new Error('Circular reference detected in incident type hierarchy');
        }
        visited.add(currentParentId);

        const parent: IncidentTypeDoc | null = await IncidentTypeModel.findOne({ id: currentParentId });
        if (!parent) break;
        currentParentId = parent.parentId;
    }
}

export async function createIncidentType(payload: CreateIncidentTypeRequest): Promise<IncidentTypeDoc> {
    await validateCode(payload.code);
    await validateName(payload.name);

    if (!payload.description || payload.description.trim().length === 0) {
        throw new Error('Description is required');
    }

    if (payload.parentId) {
        await validateParent(payload.parentId);
    }

    const id = uuid();
    const now = new Date();

    const incidentType = await IncidentTypeModel.create({
        id,
        code: payload.code.toUpperCase(),
        name: payload.name.trim(),
        description: payload.description.trim(),
        severity: payload.severity,
        parentId: payload.parentId || null,
        isActive: true,
        createdAt: now,
        updatedAt: now
    });

    return incidentType.toObject();
}

export async function updateIncidentType(
    id: string,
    payload: UpdateIncidentTypeRequest
): Promise<IncidentTypeDoc | null> {
    const incidentType = await IncidentTypeModel.findOne({ id });
    if (!incidentType) return null;

    if (payload.name !== undefined) {
        await validateName(payload.name, id);
        incidentType.name = payload.name.trim();
    }

    if (payload.description !== undefined) {
        if (!payload.description || payload.description.trim().length === 0) {
            throw new Error('Description is required');
        }
        incidentType.description = payload.description.trim();
    }

    if (payload.severity !== undefined) {
        incidentType.severity = payload.severity;
    }

    if (payload.parentId !== undefined) {
        if (payload.parentId === null) {
            incidentType.parentId = undefined;
        } else {
            await validateParent(payload.parentId);
            await checkCircularReference(id, payload.parentId);
            incidentType.parentId = payload.parentId;
        }
    }

    if (payload.isActive !== undefined) {
        incidentType.isActive = payload.isActive;
    }

    incidentType.updatedAt = new Date();
    await incidentType.save();

    return incidentType.toObject();
}

export async function getIncidentType(id: string): Promise<IncidentTypeDoc | null> {
    const incidentType = await IncidentTypeModel.findOne({ id });
    return incidentType ? incidentType.toObject() : null;
}

export async function getIncidentTypeByCode(code: string): Promise<IncidentTypeDoc | null> {
    const incidentType = await IncidentTypeModel.findOne({ code: code.toUpperCase() });
    return incidentType ? incidentType.toObject() : null;
}

export async function queryIncidentTypes(query: IncidentTypeQuery): Promise<IncidentTypeDoc[]> {
    const filter: any = {};

    if (query.parentId !== undefined) {
        filter.parentId = query.parentId;
    }

    if (query.isActive !== undefined) {
        filter.isActive = query.isActive;
    }

    if (query.severity) {
        filter.severity = query.severity;
    }

    if (query.search) {
        filter.$or = [
            { name: { $regex: query.search, $options: 'i' } },
            { description: { $regex: query.search, $options: 'i' } },
            { code: { $regex: query.search, $options: 'i' } }
        ];
    }

    const incidentTypes = await IncidentTypeModel.find(filter).sort({ code: 1 });
    return incidentTypes.map(t => t.toObject());
}

export async function getAllIncidentTypes(): Promise<IncidentTypeDoc[]> {
    const incidentTypes = await IncidentTypeModel.find().sort({ code: 1 });
    return incidentTypes.map(t => t.toObject());
}

export async function deleteIncidentType(id: string): Promise<boolean> {
    // Check if there are children
    const children = await IncidentTypeModel.findOne({ parentId: id });
    if (children) {
        throw new Error('Cannot delete incident type with children. Please remove or reassign children first.');
    }

    const result = await IncidentTypeModel.deleteOne({ id });
    return result.deletedCount > 0;
}

export async function getNextCode(): Promise<string> {
    const lastIncidentType = await IncidentTypeModel.findOne()
        .sort({ code: -1 })
        .select('code');

    if (!lastIncidentType) {
        return 'T-INC001';
    }

    const currentNumber = parseInt(lastIncidentType.code.replace('T-INC', ''), 10);
    const nextNumber = currentNumber + 1;
    return `T-INC${nextNumber.toString().padStart(3, '0')}`;
}

export async function getChildren(parentId: string): Promise<IncidentTypeDoc[]> {
    const children = await IncidentTypeModel.find({ parentId }).sort({ code: 1 });
    return children.map(c => c.toObject());
}

export async function getHierarchy(): Promise<IncidentTypeDoc[]> {
    // Get all incident types
    const allTypes = await IncidentTypeModel.find().sort({ code: 1 });
    return allTypes.map(t => t.toObject());
}

