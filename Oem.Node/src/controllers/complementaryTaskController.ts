import { Request, Response } from 'express';
import {
    createTask,
    updateTask,
    deleteTask,
    getTaskById,
    queryTasks,
    getOngoingImpactingTasks,
    type CreateComplementaryTaskRequest,
    type UpdateComplementaryTaskRequest,
    type ComplementaryTaskQuery
} from '../services/complementaryTaskService.js';
import { logger } from '../config/logger.js';

/**
 * POST /api/complementary-tasks
 * Create a new complementary task
 */
export async function handleCreateTask(req: Request, res: Response) {
    try {
        const payload = req.body as CreateComplementaryTaskRequest;

        // Basic validation
        if (!payload.categoryId || !payload.vveId || !payload.responsibleTeam || !payload.startTime) {
            return res.status(400).json({
                error: 'Missing required fields: categoryId, vveId, responsibleTeam, startTime'
            });
        }

        if (!payload.createdByUserId || !payload.createdByName) {
            return res.status(400).json({
                error: 'Missing required fields: createdByUserId, createdByName'
            });
        }

        if (payload.impactsOperations === undefined) {
            return res.status(400).json({
                error: 'Missing required field: impactsOperations'
            });
        }

        const task = await createTask(payload);
        logger.info(`Complementary task created: ${task.id}`);
        res.status(201).json(task);
    } catch (error: any) {
        logger.error('Error creating complementary task:', error);
        res.status(400).json({ error: error.message });
    }
}

/**
 * GET /api/complementary-tasks/:id
 * Get a single task by ID
 */
export async function handleGetTaskById(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const task = await getTaskById(id);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json(task);
    } catch (error: any) {
        logger.error('Error fetching task:', error);
        res.status(500).json({ error: error.message });
    }
}

/**
 * GET /api/complementary-tasks
 * Query tasks with filters
 */
export async function handleQueryTasks(req: Request, res: Response) {
    try {
        const query: ComplementaryTaskQuery = {
            vveId: req.query.vveId as string,
            completionStatus: req.query.completionStatus as any,
            fromDate: req.query.fromDate as string,
            toDate: req.query.toDate as string,
            vesselIdentifier: req.query.vesselIdentifier as string,
            impactsOperations: req.query.impactsOperations === 'true' ? true : 
                             req.query.impactsOperations === 'false' ? false : undefined
        };

        const tasks = await queryTasks(query);
        res.json(tasks);
    } catch (error: any) {
        logger.error('Error querying tasks:', error);
        res.status(500).json({ error: error.message });
    }
}

/**
 * GET /api/complementary-tasks/impacting/ongoing
 * Get all ongoing tasks that impact operations
 */
export async function handleGetOngoingImpactingTasks(req: Request, res: Response) {
    try {
        const tasks = await getOngoingImpactingTasks();
        res.json(tasks);
    } catch (error: any) {
        logger.error('Error fetching ongoing impacting tasks:', error);
        res.status(500).json({ error: error.message });
    }
}

/**
 * PUT /api/complementary-tasks/:id
 * Update an existing task
 */
export async function handleUpdateTask(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const payload = req.body as UpdateComplementaryTaskRequest;

        const task = await updateTask(id, payload);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        logger.info(`Complementary task updated: ${id}`);
        res.json(task);
    } catch (error: any) {
        logger.error('Error updating task:', error);
        res.status(400).json({ error: error.message });
    }
}

/**
 * DELETE /api/complementary-tasks/:id
 * Delete a task
 */
export async function handleDeleteTask(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const deleted = await deleteTask(id);

        if (!deleted) {
            return res.status(404).json({ error: 'Task not found' });
        }

        logger.info(`Complementary task deleted: ${id}`);
        res.status(204).send();
    } catch (error: any) {
        logger.error('Error deleting task:', error);
        res.status(500).json({ error: error.message });
    }
}

