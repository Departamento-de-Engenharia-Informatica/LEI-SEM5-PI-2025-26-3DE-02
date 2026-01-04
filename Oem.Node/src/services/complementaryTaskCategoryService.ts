import { v4 as uuid } from 'uuid';
import {
    ComplementaryTaskCategoryModel,
    type ComplementaryTaskCategoryDoc,
    type CategoryType
} from '../models/ComplementaryTaskCategory.js';

export type CreateComplementaryTaskCategoryRequest = {
    code: string;
    name: string;
    description: string;
    categoryType: CategoryType;
    defaultDurationMinutes?: number;
    expectedImpact?: string;
};

export type UpdateComplementaryTaskCategoryRequest = {
    name?: string;
    description?: string;
    categoryType?: CategoryType;
    defaultDurationMinutes?: number | null;
    expectedImpact?: string | null;
    isActive?: boolean;
};

export type ComplementaryTaskCategoryQuery = {
    categoryType?: CategoryType;
    isActive?: boolean;
    search?: string;
};

async function validateCode(code: string, excludeId?: string): Promise<void> {
    const codeRegex = /^CTC\d{3}$/;
    if (!codeRegex.test(code)) {
        throw new Error('Code must follow the pattern CTC followed by 3 digits (e.g., CTC001)');
    }

    const query: any = { code };
    if (excludeId) {
        query.id = { $ne: excludeId };
    }

    const existing = await ComplementaryTaskCategoryModel.findOne(query);
    if (existing) {
        throw new Error(`A category with code '${code}' already exists`);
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

    const existing = await ComplementaryTaskCategoryModel.findOne(query);
    if (existing) {
        throw new Error(`A category with name '${name}' already exists`);
    }
}

export async function createCategory(payload: CreateComplementaryTaskCategoryRequest): Promise<ComplementaryTaskCategoryDoc> {
    await validateCode(payload.code);
    await validateName(payload.name);

    if (!payload.description || payload.description.trim().length === 0) {
        throw new Error('Description is required');
    }

    if (payload.defaultDurationMinutes !== undefined && payload.defaultDurationMinutes < 0) {
        throw new Error('Default duration must be a positive number');
    }

    const id = uuid();
    const now = new Date();

    const category = await ComplementaryTaskCategoryModel.create({
        id,
        code: payload.code.toUpperCase(),
        name: payload.name.trim(),
        description: payload.description.trim(),
        categoryType: payload.categoryType,
        defaultDurationMinutes: payload.defaultDurationMinutes || null,
        expectedImpact: payload.expectedImpact?.trim() || null,
        isActive: true,
        createdAt: now,
        updatedAt: now
    });

    return category.toObject();
}

export async function updateCategory(
    id: string,
    payload: UpdateComplementaryTaskCategoryRequest
): Promise<ComplementaryTaskCategoryDoc | null> {
    const category = await ComplementaryTaskCategoryModel.findOne({ id });
    if (!category) return null;

    if (payload.name !== undefined) {
        await validateName(payload.name, id);
        category.name = payload.name.trim();
    }

    if (payload.description !== undefined) {
        if (!payload.description || payload.description.trim().length === 0) {
            throw new Error('Description is required');
        }
        category.description = payload.description.trim();
    }

    if (payload.categoryType !== undefined) {
        category.categoryType = payload.categoryType;
    }

    if (payload.defaultDurationMinutes !== undefined) {
        if (payload.defaultDurationMinutes !== null && payload.defaultDurationMinutes < 0) {
            throw new Error('Default duration must be a positive number');
        }
        category.defaultDurationMinutes = payload.defaultDurationMinutes ?? undefined;
    }

    if (payload.expectedImpact !== undefined) {
        category.expectedImpact = payload.expectedImpact?.trim() || undefined;
    }

    if (payload.isActive !== undefined) {
        category.isActive = payload.isActive;
    }

    category.updatedAt = new Date();
    await category.save();

    return category.toObject();
}

export async function getCategory(id: string): Promise<ComplementaryTaskCategoryDoc | null> {
    const category = await ComplementaryTaskCategoryModel.findOne({ id });
    return category ? category.toObject() : null;
}

export async function getCategoryByCode(code: string): Promise<ComplementaryTaskCategoryDoc | null> {
    const category = await ComplementaryTaskCategoryModel.findOne({ code: code.toUpperCase() });
    return category ? category.toObject() : null;
}

export async function queryCategories(query: ComplementaryTaskCategoryQuery): Promise<ComplementaryTaskCategoryDoc[]> {
    const filter: any = {};

    if (query.categoryType) {
        filter.categoryType = query.categoryType;
    }

    if (query.isActive !== undefined) {
        filter.isActive = query.isActive;
    }

    if (query.search) {
        filter.$or = [
            { name: { $regex: query.search, $options: 'i' } },
            { description: { $regex: query.search, $options: 'i' } },
            { code: { $regex: query.search, $options: 'i' } }
        ];
    }

    const categories = await ComplementaryTaskCategoryModel.find(filter).sort({ code: 1 });
    return categories.map(c => c.toObject());
}

export async function getAllCategories(): Promise<ComplementaryTaskCategoryDoc[]> {
    const categories = await ComplementaryTaskCategoryModel.find().sort({ code: 1 });
    return categories.map(c => c.toObject());
}

export async function deleteCategory(id: string): Promise<boolean> {
    const result = await ComplementaryTaskCategoryModel.deleteOne({ id });
    return result.deletedCount > 0;
}

export async function getNextCode(): Promise<string> {
    const lastCategory = await ComplementaryTaskCategoryModel.findOne()
        .sort({ code: -1 })
        .select('code');

    if (!lastCategory) {
        return 'CTC001';
    }

    const currentNumber = parseInt(lastCategory.code.replace('CTC', ''), 10);
    const nextNumber = currentNumber + 1;
    return `CTC${nextNumber.toString().padStart(3, '0')}`;
}

