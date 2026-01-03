import { Router } from 'express';
import * as controller from '../controllers/operationPlansController.js';

const router = Router();

// US 4.1.5 - Missing Plans endpoints (must be before /:id to avoid conflicts)
router.get('/missing-plans', controller.getMissingPlans);
router.get('/plan-count', controller.getPlanCount);
router.post('/regenerate', controller.regenerate);

router.post('/generate', controller.generate);
router.post('/', controller.create);
router.get('/', controller.query);
router.get('/:id', controller.getById);
router.put('/:id', controller.update);
router.put('/:id/tasks/:taskId', controller.updateTask);
router.delete('/:id', controller.remove);

export default router;
