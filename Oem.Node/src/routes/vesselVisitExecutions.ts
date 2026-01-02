import { Router } from 'express';
import * as controller from '../controllers/vesselVisitExecutionController.js';

const router = Router();

// Get approved VVNs available for VVE creation (must be before /:id route)
router.get('/available-vvns', controller.getAvailableVvns);

// CRUD operations
router.post('/', controller.create);
router.get('/', controller.query);
router.get('/:id', controller.getById);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

export default router;
