import { Request, Response } from 'express';
import * as service from '../services/complementaryTaskCategoryService.js';

export async function createCategory(req: Request, res: Response) {
    try {
        const category = await service.createCategory(req.body);
        res.status(201).json(category);
    } catch (error: any) {
        console.error('Create category error:', error);
        if (error.message.includes('already exists') || error.message.includes('required') || error.message.includes('must')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Failed to create complementary task category' });
    }
}

export async function updateCategory(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const category = await service.updateCategory(id, req.body);
        if (!category) {
            return res.status(404).json({ error: 'Complementary task category not found' });
        }
        res.json(category);
    } catch (error: any) {
        console.error('Update category error:', error);
        if (error.message.includes('already exists') || error.message.includes('required') || error.message.includes('must')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Failed to update complementary task category' });
    }
}

export async function getCategories(req: Request, res: Response) {
    try {
        const query = {
            categoryType: req.query.categoryType as any,
            isActive: req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined,
            search: req.query.search as string
        };
        const categories = await service.queryCategories(query);
        res.json(categories);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: 'Failed to fetch complementary task categories' });
    }
}

export async function getCategoryById(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const category = await service.getCategory(id);
        if (!category) {
            return res.status(404).json({ error: 'Complementary task category not found' });
        }
        res.json(category);
    } catch (error) {
        console.error('Get category error:', error);
        res.status(500).json({ error: 'Failed to fetch complementary task category' });
    }
}

export async function getCategoryByCode(req: Request, res: Response) {
    try {
        const { code } = req.params;
        const category = await service.getCategoryByCode(code);
        if (!category) {
            return res.status(404).json({ error: 'Complementary task category not found' });
        }
        res.json(category);
    } catch (error) {
        console.error('Get category by code error:', error);
        res.status(500).json({ error: 'Failed to fetch complementary task category' });
    }
}

export async function deleteCategory(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const success = await service.deleteCategory(id);
        if (!success) {
            return res.status(404).json({ error: 'Complementary task category not found' });
        }
        res.status(204).send();
    } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({ error: 'Failed to delete complementary task category' });
    }
}

export async function getNextCode(req: Request, res: Response) {
    try {
        const code = await service.getNextCode();
        res.json({ code });
    } catch (error) {
        console.error('Get next code error:', error);
        res.status(500).json({ error: 'Failed to generate next code' });
    }
}
