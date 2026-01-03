import { Router } from 'express';
import * as controller from '../controllers/operationPlansController.js';

const router = Router();

router.post('/generate', controller.generate);
router.post('/', controller.create);
router.get('/', controller.query);
router.get('/:id', controller.getById);
router.put('/:id', controller.update);
router.put('/:id/tasks/:taskId', controller.updateTask);
router.delete('/:id', controller.remove);

export default router;
