import { Router } from 'express';
import {
    handleCreateTask,
    handleGetTaskById,
    handleQueryTasks,
    handleGetOngoingImpactingTasks,
    handleUpdateTask,
    handleDeleteTask
} from '../controllers/complementaryTaskController.js';

const router = Router();

// GET /api/complementary-tasks/impacting/ongoing - must be before /:id route
router.get('/impacting/ongoing', handleGetOngoingImpactingTasks);

// GET /api/complementary-tasks
router.get('/', handleQueryTasks);

// POST /api/complementary-tasks
router.post('/', handleCreateTask);

// GET /api/complementary-tasks/:id
router.get('/:id', handleGetTaskById);

// PUT /api/complementary-tasks/:id
router.put('/:id', handleUpdateTask);

// DELETE /api/complementary-tasks/:id
router.delete('/:id', handleDeleteTask);

export default router;

