import express from 'express';
import * as controller from '../controllers/complementaryTaskCategoryController.js';

const router = express.Router();

router.get('/', controller.getCategories);
router.get('/next-code', controller.getNextCode);
router.get('/code/:code', controller.getCategoryByCode);
router.get('/:id', controller.getCategoryById);
router.post('/', controller.createCategory);
router.put('/:id', controller.updateCategory);
router.delete('/:id', controller.deleteCategory);

export default router;
